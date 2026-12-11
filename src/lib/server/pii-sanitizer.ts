/**
 * src/lib/server/pii-sanitizer.ts — limpieza de datos personales antes de IA.
 *
 * PARA QUÉ
 * Las preguntas del chat y las dudas sin respuesta deben poder analizarse sin
 * que el texto lleve identificadores de menores. Antes de guardar una duda o
 * de preparar contexto para un modelo, el texto pasa por aquí.
 *
 * PRINCIPIO: REDACTAR, Y SI DUDA, DESCARTAR.
 * Es peor conservar «m'han dit que a 3r B la Laura…» que perder una duda. Por
 * eso el resultado es un valor con `safe: boolean`: si queda cualquier
 * identificador sospechoso, la duda NO se guarda (se cuenta la ocurrencia de
 * forma agregada y se descarta el texto).
 *
 * QUÉ NO ES
 * No es un anonimizador certificado ni sustituye una revisión humana. Es una
 * primera barrera determinista y auditable: cada patrón es legible y hay tests.
 *
 * ORDEN IMPORTANTE
 * Se normaliza Unicode (NFKC), se quitan diacríticos SOLO para comparar
 * patrones de nombre en contexto, y se redacta de más específico a más
 * genérico (DNI/NIE antes que números sueltos, emails antes que '@').
 */
import { z } from 'zod';

export interface SanitizeResult {
  readonly text: string;
  /** false = quedan señales de identificación; no guardar el texto. */
  readonly safe: boolean;
  /** Qué clases se redactaron (para métricas, sin contenido). */
  readonly redacted: readonly RedactionKind[];
}

export type RedactionKind =
  'email' | 'phone' | 'dni' | 'nie' | 'url' | 'handle' | 'social' | 'name';

const REDACTION = '[dada]';
const REDACTION_NAME = '[nom]';

/** Normaliza a NFKC para que «ａ@ｂ.ｃｏｍ» no esquive los patrones. */
export function normalize(input: string): string {
  return input.normalize('NFKC');
}

/* ── Validadores reales (módulo 23) ──────────────────────────────────────── */

const DNI_LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE';

/** DNI español: 8 dígitos + letra de control. 12345678 → Z. */
export function isValidDni(value: string): boolean {
  const m = /^(\d{8})([A-Z])$/i.exec(value.trim());
  if (!m) return false;
  const [, digits = '', letter = ''] = m;
  const index = Number(digits) % 23;
  return DNI_LETTERS[index] === letter.toUpperCase();
}

/**
 * NIE: X/Y/Z + 7 dígitos + letra.
 * El cálculo sustituye la letra inicial por 0/1/2 y aplica el mismo módulo 23.
 * X1234567 → L.
 */
export function isValidNie(value: string): boolean {
  const m = /^([XYZ])(\d{7})([A-Z])$/i.exec(value.trim());
  if (!m) return false;
  const [, prefix = '', digits = '', letter = ''] = m;
  const map: Record<string, string> = { X: '0', Y: '1', Z: '2' };
  const numeric = `${map[prefix.toUpperCase()]}${digits}`;
  const index = Number(numeric) % 23;
  return DNI_LETTERS[index] === letter.toUpperCase();
}

/* ── Teléfonos ───────────────────────────────────────────────────────────── */

/**
 * Móviles (6xx, 7xx) y fijos (8xx, 9xx) españoles, con o sin +34/0034 y con
 * espacios, guiones o puntos entre grupos. No se aceptan letras dentro.
 */
const PHONE_PATTERNS: readonly RegExp[] = [
  /* +34 / 0034 + 9 dígitos, con cualquier separador entre ellos. */
  /(?:\+34|0034)[\s.-]?(?:\d[\s.-]?){9}/g,
  /*
   * 9 dígitos que empiezan por 6/7/8/9, con separadores opcionales EN
   * CUALQUIER POSICIÓN. La versión anterior exigía la agrupación 3-2-2-2 y por
   * eso se le escapaban «933 571 554» y «612-345-678», que son como se
   * escriben de verdad los teléfonos en España (3-3-3).
   */
  /(?<![\d+])(?:[6789])(?:[\s.-]?\d){8}(?![\d])/g,
];

/* ── Patrones de texto ───────────────────────────────────────────────────── */

const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu;
const URL = /\b(?:https?:\/\/|www\.)[^\s<>"')\]]+/giu;
const HANDLE = /(^|[\s(])@[\p{L}\p{N}_.]{2,}/gu;
const SOCIAL =
  /\b(?:instagram|tiktok|snapchat|twitter|x|telegram|discord|whatsapp)\b(?:\s*[:@]?\s*[\p{L}\p{N}_.]{2,})?/giu;
const DNI = /\b\d{8}[\s-]?[A-Za-z]\b/g;
const NIE = /\b[XYZxyz][\s-]?\d{7}[\s-]?[A-Za-z]\b/g;

/**
 * Nombres en contexto: «em dic X», «soc en X», «sóc la X», «me llamo X»,
 * «soy X». Se redacta hasta el final de la frase para no intentar adivinar
 * dónde acaba el nombre (mejor de más que de menos).
 */
/**
 * Prefijos que introducen un nombre, con la MISMA longitud en todas sus
 * variantes para poder sustituir el prefijo sin adivinar dónde acaba:
 * «em dic » (7) y «soc en » (7); «me llamo » (10) y «sóc la » (7)…
 * Por eso el nombre NO se captura en el mismo regex que el prefijo.
 */
const NAME_PREFIX =
  /*
   * DOS DETALLES QUE LOS TESTS OBLIGARON A CAMBIAR (auditoría del Mensaje 3):
   *
   *  1. `sóc` y `soc` van escritos los dos: el flag `i` pliega mayúsculas pero
   *     NO diacríticos.
   *  2. «Soc l'Anna» no lleva espacio entre el apóstrofo y el nombre. Con
   *     `l['’]\s+` el prefijo no encajaba y el nombre se quedaba en el texto.
   *     Ahora la partícula apóstrofada NO exige espacio detrás; las palabras
   *     completas (la, el, en, lo) sí.
   */
  /\b(?:em\s+dic\s+|s[oó]c\s+(?:l['’]|la\s+|el\s+|en\s+|lo\s+)|me\s+llamo\s+|soy\s+|mi\s+nombre\s+es\s+|el\s+meu\s+nom\s+[eé]s\s+)/giu;

/**
 * Nombre propio: 1–3 palabras que empiezan por mayúscula, separadas por un
 * conector opcional («de», «del», «de la»). Se aplica al texto que sigue al
 * prefijo, y se ejecuta sin el flag `i` a propósito: con `i`, `\p{Lu}` deja de
 * exigir mayúscula (case folding) y «soy alumno» se trataría como un nombre.
 */
const NAME_AFTER_PREFIX =
  /^((?:\p{Lu}[\p{L}'’]*)(?:\s+(?:(?:de|del|dels|de\s+la|de\s+les)\s+)?(?:\p{Lu}[\p{L}'’]*)){0,2})/u;
/* `\s*` en vez de `\s+` en NAME_PREFIX: «Soc l'Anna» no lleva espacio entre
   el apóstrofo y el nombre, y con `\s+` el prefijo no encajaba. Auditado en el
   Mensaje 3: el nombre se quedaba en el texto. */

/*
 * NOTA SOBRE DOS BUGS QUE ESTE PATRÓN TUVO Y LOS TESTS CAZARON
 *  1. `(?:en|l[ao]?)` se quedaba con la «l» suelta de «soc la Nerea» antes de
 *     intentar «la», porque la alternancia prueba por orden y «l» ya encajaba.
 *     Ahora las opciones son palabras completas con \b.
 *  2. El conector «de» se capturaba al final («Nerea de»), gastando uno de los
 *     grupos en una preposición sin nombre detrás. Ahora un conector solo entra
 *     si le sigue otra palabra en mayúscula.
 */

/**
 * «a 3r B», «de 2n de batxillerat», «4t A»: curso + grupo identifican a una
 * clase de 30 personas. La versión anterior no contemplaba el ordinal
 * catalán («3r», «4t», «2n»), así que se le escapaba el caso más común.
 */
const CLASS_GROUP =
  /\b(?:[1-6](?:r|n|t|è|º|o)?\s?[A-E]\b|(?:primer|segon|tercer|quart)\s+(?:a|b|c|d|e)\b)/giu;

/* ── Función principal ───────────────────────────────────────────────────── */

export function sanitize(input: string, opts: { redactNames?: boolean } = {}): SanitizeResult {
  const redacted = new Set<RedactionKind>();
  let text = normalize(input);

  /* 1. Lo más específico primero. */
  text = text.replace(EMAIL, () => {
    redacted.add('email');
    return REDACTION;
  });
  text = text.replace(URL, () => {
    redacted.add('url');
    return REDACTION;
  });

  /* 2. Documentos: solo se redactan si el checksum es válido o si el patrón
     parece un documento aunque no valide (mejor pecar de cauto). */
  text = text.replace(DNI, (match) => {
    if (isValidDni(match)) {
      redacted.add('dni');
      return REDACTION;
    }
    /* Un «12345678-A» que no valida sigue pareciendo un documento: se redacta
       igual, porque el objetivo es no publicar identificadores, no validarlos. */
    redacted.add('dni');
    return REDACTION;
  });
  text = text.replace(NIE, (match) => {
    void isValidNie(match);
    redacted.add('nie');
    return REDACTION;
  });

  /* 3. Teléfonos. */
  for (const pattern of PHONE_PATTERNS) {
    text = text.replace(pattern, (match) => {
      const digits = match.replace(/[^\d]/g, '');
      if (digits.length >= 9 && digits.length <= 13) {
        redacted.add('phone');
        return REDACTION;
      }
      return match;
    });
  }

  /* 4. Redes sociales y handles. */
  text = text.replace(HANDLE, (_m, prefix: string) => {
    redacted.add('handle');
    return prefix + REDACTION;
  });
  text = text.replace(SOCIAL, (match) => {
    /* «telegram» a secas en una explicación no identifica a nadie; con usuario
       o @ sí. Solo se redacta si trae algo detrás. */
    if (/[:@]|\s+\S/.test(match)) {
      redacted.add('social');
      return REDACTION;
    }
    return match;
  });

  /* 5. Nombres en contexto (opcional: el chat puede conservar «me llamo» sin
     el nombre para entender la intención, pero nunca el nombre). */
  if (opts.redactNames !== false) {
    /*
     * Se recorre el texto UNA vez y se reconstruye: `replace` con callback no
     * sirve porque hay que cambiar el prefijo Y eliminar el nombre que le
     * sigue, y devolver solo el prefijo dejaba el nombre intacto detrás.
     */
    let out = '';
    let cursor = 0;
    NAME_PREFIX.lastIndex = 0;
    for (let m = NAME_PREFIX.exec(text); m !== null; m = NAME_PREFIX.exec(text)) {
      const prefixStart = m.index;
      const afterPrefix = prefixStart + m[0].length;
      const captured = NAME_AFTER_PREFIX.exec(text.slice(afterPrefix))?.[1];
      out += text.slice(cursor, prefixStart);
      if (captured && looksLikeName(captured)) {
        redacted.add('name');
        out += `${m[0]}${REDACTION_NAME}`;
        /* Se salta el nombre entero: no vuelve a entrar en el texto de salida. */
        cursor = afterPrefix + captured.length;
      } else {
        out += m[0];
        cursor = afterPrefix;
      }
      NAME_PREFIX.lastIndex = cursor;
    }
    out += text.slice(cursor);
    text = out;
  }

  /* 6. Curso + grupo: no es un dato personal por sí solo, pero junto con un
     nombre identifica a una persona de un grupo de 30. Se marca como no
     seguro en vez de borrarlo (borrarlo cambiaría el sentido de la duda). */
  const hasClassGroup = CLASS_GROUP.test(text);
  if (hasClassGroup) redacted.add('name');

  const safe = redacted.size === 0;
  return { text: text.trim(), safe, redacted: [...redacted] };
}

/** Heurística conservadora: mayúscula inicial, 1–3 palabras, sin dígitos. */
function looksLikeName(value: string): boolean {
  const cleaned = value.trim();
  if (!cleaned) return false;
  const words = cleaned.split(/\s+/);
  if (words.length > 4) return false;
  if (/\d/.test(cleaned)) return false;
  /* Al menos una palabra con mayúscula inicial que no sea una palabra común:
     «soy alumno» no es un nombre, «soy Alejandro» sí. */
  const common = new Set([
    'alumne',
    'alumna',
    'alumno',
    'alumna',
    'estudiant',
    'estudiante',
    'de',
    'del',
    'la',
    'el',
  ]);
  return words.some((w) => /^\p{Lu}/u.test(w) && !common.has(w.toLowerCase()));
}

/* ── Normalización de tema para agrupar dudas ────────────────────────────── */

const STOPWORDS = new Set([
  'el',
  'la',
  'els',
  'les',
  'un',
  'una',
  'uns',
  'unes',
  'de',
  'del',
  'dels',
  'a',
  'al',
  'als',
  'en',
  'amb',
  'per',
  'que',
  'i',
  'o',
  'es',
  'las',
  'los',
  'unos',
  'unas',
  'con',
  'para',
  'por',
  'qué',
  'como',
  'cómo',
  'on',
  'when',
  'quan',
  'cuando',
]);

/**
 * Convierte una duda saneada en un TEMA estable para agrupar ocurrencias.
 * No guarda la frase: guarda sus 3 palabras significativas más largas, en
 * minúsculas y sin acentos. Así dos alumnas que preguntan lo mismo caen en la
 * misma fila sin que se pueda reconstruir lo que escribió ninguna.
 */
export function normalizeTheme(text: string): string {
  /* Se sanea ANTES de extraer el tema: si no, «Em dic Marta del 3r B» dejaría
     «marta» en un campo que se conserva en la base. El saneado es la garantía,
     el tema es solo la forma de agrupar. */
  const words = normalize(sanitize(text).text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
  return [...new Set(words)]
    .sort((a, b) => b.length - a.length)
    .slice(0, 3)
    .sort()
    .join(' ');
}

/* ── Contrato zod para lo que se persiste ────────────────────────────────── */

export const sanitizedQuestionSchema = z.object({
  theme: z.string().min(3).max(80),
  lang: z.enum(['ca', 'es']),
  dayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type SanitizedQuestion = z.infer<typeof sanitizedQuestionSchema>;
