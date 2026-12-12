/**
 * chat-context.ts — elige qué trozos del índice ve el modelo.
 *
 * POR QUÉ NO EMBEDDINGS
 * Traer un modelo de embeddings para buscar en 5 documentos es desproporcionado:
 * añade una dependencia, una llamada de red por pregunta y una superficie de
 * datos personales que hoy no existe. Con este volumen, una puntuación léxica
 * sobre palabras normalizadas encuentra lo mismo y es auditable línea a línea.
 *
 * POR QUÉ NO SE MANDA EL ÍNDICE ENTERO
 * Cuesta tokens, diluye la instrucción y aumenta la probabilidad de que el
 * modelo mezcle comunicados. Se envían los fragmentos con más solape y, si
 * ninguno supera el umbral, el contexto va vacío — que es una respuesta
 * legítima: «no consta».
 */

export interface IndexEntry {
  readonly sourceId: string;
  readonly kind: string;
  readonly lang: string;
  readonly title: string;
  readonly text: string;
}

/** Sin acentos, sin mayúsculas, sin signos. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Palabras vacías de los dos idiomas. Sin ellas, todo se parece a todo.
 *
 * LO QUE ANTES ESTABA AQUÍ Y NO DEBÍA ESTAR
 * `vaga`, `vagues`, `huelga`, `aturada`, `paro`, `comunicat`, `web`… figuraban
 * en esta lista. El efecto era el contrario del buscado: «¿cuál es la vaga más
 * cercana?» se quedaba en «cual, mas, cercana» —ninguna de las cuales aparece
 * en un comunicado— y el asistente contestaba «no consta» aunque la
 * convocatoria estuviera en el índice. Son palabras que se repiten en todos
 * los documentos, sí, pero también son EL TEMA. Con pocos documentos, un poco
 * de ruido es mucho mejor que un «no consta» falso.
 */
const STOPWORDS = new Set(
  `de la el els les los las un una uns unes que què en a al amb con per por i y o u es és
   del dels als pel pels com como quan cuando on donde quin quina
   hi ho em et es sa seu seva meu meva nostre vostre aquest aquesta aquests aquestes
   este esta estos estas ese esa eso allò això aixó tot tota tots totes molt molta
   fer fet fa ser són son estar està esta tenir tinc té te ha he han hem
   ccv`
    .split(/\s+/)
    .filter((w) => w.length > 1),
);

/*
 * ── SALUDOS Y «CERCANÍA» ──────────────────────────────────────────────────
 *
 * «Hola, ¿cuál es la vaga más cercana?» no pide dos cosas: pide la vaga.
 * Si «hola» entra en la búsqueda, arrastra documentos que saludan y no aporta
 * nada. Y «cercana», «propera», «pròxima», «próxima»… NO aparecen escritas en
 * ningún comunicado, aunque la pregunta sea exactamente esa: se refieren a una
 * FECHA. Se traducen a la idea `proximidad`, que sí puntúa sobre las fechas.
 */
const SALUDOS = new Set(
  `hola holi bon dia bona tarda bona nit bones hey ei hola bons dies bonDia
   buenas buenos saludos salut adeu adios`
    .split(/\s+/)
    .filter((w) => w.length > 1),
);

/** Palabras que significan «la que viene ahora», en los dos idiomas. */
const CERCANIA = new Set([
  'cercana',
  'cercanas',
  'cercano',
  'cercanos',
  'proxima',
  'proximas',
  'proximo',
  'proximos',
  'propera',
  'properes',
  'proper',
  'propers',
  'vinent',
  'seguent',
  'siguiente',
  'siguientes',
  'aviat',
  'pronto',
  'inminente',
]);

/** Idea abstracta: vale para cualquier pregunta sobre la próxima fecha. */
export const IDEA_PROXIMIDAD = 'proximidad';

export function tokenize(text: string): string[] {
  const palabras = normalize(text)
    .split(' ')
    .filter((w) => w.length > 2 && !STOPWORDS.has(w) && !SALUDOS.has(w))
    .map(canonica);

  /* Una sola vez: si no, «próxima vaga» pesaría el doble que «vaga». */
  if (palabras.some((w) => CERCANIA.has(w))) palabras.push(IDEA_PROXIMIDAD);
  /* «¿Quién sois?» → el tema es la comisión que se presenta en la web. */
  if (PREGUNTA_QUIEN.test(normalize(text))) palabras.push('comissio');
  return palabras;
}

function tokenizeSinCercania(text: string): string[] {
  return normalize(text)
    .split(' ')
    .filter((w) => w.length > 2 && !STOPWORDS.has(w))
    .map(canonica);
}

/*
 * ── EL MISMO TEMA CON OTRA PALABRA ────────────────────────────────────────
 *
 * Los documentos están en catalán y en castellano, pero la pregunta puede
 * llegar en cualquiera de los dos y usar la palabra del otro. Sin esto,
 * «¿huelga?» —castellano— no encuentra nada en un comunicado catalán que dice
 * «vaga», y «aturada» no encuentra «huelga». No es traducción: es un puñado de
 * sinónimos del mismo tema, escritos a mano y a la vista.
 */
const SINONIMOS: Readonly<Record<string, string>> = {
  huelga: 'vaga',
  huelgas: 'vaga',
  vaga: 'vaga',
  vagues: 'vaga',
  aturada: 'vaga',
  aturades: 'vaga',
  paro: 'vaga',
  convocatoria: 'convocatoria',
  convocatories: 'convocatoria',
  convocatòria: 'convocatoria',
  comunicado: 'comunicat',
  comunicados: 'comunicat',
  comunicat: 'comunicat',
  comunicats: 'comunicat',
  /*
   * «¿Quién sois?» y «¿qui som?» son las preguntas más normales del mundo a una
   * web que se presenta. Sin esto se quedaban en «sou» / «sois», palabras
   * vacías, y el asistente contestaba que no constaba lo que la propia portada
   * explica. Se llevan a la palabra que sí aparece: «comissio».
   */
  comissio: 'comissio',
  comision: 'comissio',
  manifestacion: 'manifestacio',
  manifestació: 'manifestacio',
  concentracion: 'concentracio',
  concentració: 'concentracio',
};

/*
 * «¿QUIÉN SOIS?» ES UNA PREGUNTA ENTERA, NO CUATRO PALABRAS.
 *
 * Convertir «sois» o «qui» por separado en «comissio» ensuciaba cualquier
 * pregunta que usara esas palabras de otra forma. Se reconoce la FRASE y se
 * añade el tema una sola vez.
 */
const PREGUNTA_QUIEN =
  /\b(qui sou|qui son|qui som|qui es|quienes sois|quien sois|quienes somos|quienes son|who are you)\b/;

/** Lleva cada palabra a su forma común. No alarga: sustituye. */
function canonica(palabra: string): string {
  return SINONIMOS[palabra] ?? palabra;
}

export interface ScoredEntry extends IndexEntry {
  readonly score: number;
}

/**
 * Puntúa cada entrada por solape de palabras.
 *
 * El título vale el doble que el cuerpo: «comunicat 3» debe ganar a un
 * comunicado que menciona «tres» de pasada.
 */
export function scoreEntries(
  question: string,
  entries: readonly IndexEntry[],
  lang: 'ca' | 'es',
): ScoredEntry[] {
  const words = [...new Set(tokenize(question))];
  if (words.length === 0) return [];

  /*
   * LA MÁS CERCANA, PARA LA PREGUNTA «¿CUÁL ES LA MÁS CERCANA?».
   *
   * La fecha está en el `sourceId` (`vagues/2027-03-11-exemple`) y muchas veces
   * también en el título. Si la pregunta lleva una palabra de cercanía, la
   * entrada con la fecha MÁS LEJANA en el futuro es la que viene ahora; se le
   * suma un punto extra para que desempate por delante de las demás.
   */
  /*
   * Preguntar por «la vaga» A SECAS ya es preguntar por la que viene.
   *
   * Antes solo se aplicaba el extra si la pregunta llevaba «cercana» o
   * «propera». «¿huelga?» devolvía la convocatoria de 2026 —la que YA PASÓ—
   * en vez de la de 2027. Nadie pregunta por una huelga pasada sin decir la
   * fecha; si no la dice, quiere la próxima.
   */
  const preguntaPorVaga = words.includes('vaga') || words.includes(IDEA_PROXIMIDAD);
  const pideProximidad = preguntaPorVaga;
  const fechaDe = (entry: IndexEntry): number => {
    const m = `${entry.sourceId} ${entry.title}`.match(/(\d{4})-(\d{2})-(\d{2})/);
    return m ? Date.parse(`${m[1]}-${m[2]}-${m[3]}T00:00:00Z`) : 0;
  };
  const futuras = entries
    .filter((e) => e.lang === lang && e.kind === 'vaga' && fechaDe(e) > Date.now())
    .map(fechaDe)
    .sort((a, b) => a - b);
  const laSiguiente = futuras[0] ?? 0;

  return entries
    .filter((e) => e.lang === lang)
    .map((entry) => {
      const titleTokens = new Set(tokenizeSinCercania(entry.title));
      const bodyTokens = new Set(tokenizeSinCercania(entry.text));
      let score = 0;
      for (const word of words) {
        if (word === IDEA_PROXIMIDAD) continue;
        if (titleTokens.has(word)) score += 2;
        else if (bodyTokens.has(word)) score += 1;
      }
      if (pideProximidad && laSiguiente > 0 && fechaDe(entry) === laSiguiente) score += 3;
      return { ...entry, score };
    })
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score || a.sourceId.localeCompare(b.sourceId));
}

export const MAX_ENTRIES = 3;
/** Por debajo de esto el solape es ruido, no relevancia. */
export const MIN_SCORE = 2;

/**
 * El umbral, según cuántas palabras de la pregunta aparecen de verdad en algún
 * documento.
 *
 * El 2 existía para que UNA palabra suelta no arrastrara un documento entero.
 * Pero se contaban las palabras QUE SE BUSCAN, no las que SE ENCUENTRAN: en
 * «¿qui sou?» las palabras útiles son «qui» y «sou» —que no aparecen en ningún
 * comunicado— y el tema «comissio», que sí. Salían tres palabras buscadas,
 * puntuaba una, y se descartaba. Ese era el «no consta» otra vez, por la
 * puerta de atrás.
 *
 * Regla: si de la pregunta solo aparece UNA cosa en los documentos, se acepta
 * (no hay nada más con lo que comparar, y el modelo recibe el `sourceId`). Si
 * aparecen dos o más, se exige 2 para no arrastrar coincidencias casuales.
 */
export function umbralDe(palabrasQueAparecen: number): number {
  return palabrasQueAparecen <= 1 ? 1 : MIN_SCORE;
}

/** Devuelve el contexto listo para el prompt, con los `sourceId` delante. */
export function selectContext(
  question: string,
  entries: readonly IndexEntry[],
  lang: 'ca' | 'es',
): string {
  const puntuadas = scoreEntries(question, entries, lang);
  /* Cuántas cosas distintas de la pregunta ha encontrado AL MENOS un documento. */
  const encontradas = new Set<string>();
  for (const e of puntuadas) {
    const titulo = new Set(tokenizeSinCercania(e.title));
    const cuerpo = new Set(tokenizeSinCercania(e.text));
    for (const w of tokenize(question)) {
      if (w !== IDEA_PROXIMIDAD && (titulo.has(w) || cuerpo.has(w))) encontradas.add(w);
    }
  }
  const min = umbralDe(encontradas.size);
  const best = puntuadas.filter((e) => e.score >= min).slice(0, MAX_ENTRIES);

  if (best.length === 0) return '';

  return best.map((e) => `[${e.sourceId}] ${e.title}\n${e.text}`).join('\n\n');
}

/**
 * La pregunta, con la anterior pegada si hace falta.
 *
 * ── EL «I QUAN ÉS?» ───────────────────────────────────────────────────────
 * En una conversación, la segunda pregunta casi nunca se entiende sola:
 * «¿y cuándo es?», «¿i on?», «¿y los requisitos?». Buscando solo esas palabras
 * no aparece nada y el asistente contesta «no consta» aunque la respuesta
 * estuviera en la frase anterior. Se reportó exactamente así.
 *
 * Se pega la pregunta anterior SOLO cuando la actual es corta y no aporta tema
 * propio (menos de cuatro palabras útiles). Si alguien escribe «¿y el
 * comunicado 3?», tiene tema propio y no se mezcla: mezclar ahí arrastraría el
 * tema anterior y podría responder de lo que no toca.
 *
 * La última entrada del historial es la pregunta del usuario; la penúltima, la
 * respuesta del asistente. Se usa la del usuario, que es la que tiene el tema.
 */
/*
 * Palabras que, por sí solas, ya dicen DE QUÉ va la pregunta. Con una de ellas
 * no hace falta la anterior: «¿de qué va el comunicado 3?» se entiende, aunque
 * tenga una sola palabra útil. Contarlas todas fue el primer intento y fallaba
 * justo en ese caso.
 */
const CON_TEMA_PROPIO = new Set([
  'comunicat',
  'convocatoria',
  'vaga',
  'requisit',
  'requisits',
  'horari',
  'menjador',
  'examen',
  'avaluacio',
  'vaga',
  'concentracio',
  'manifestacio',
]);

export function preguntaConContexto(
  message: string,
  history: ReadonlyArray<{ readonly role: string; readonly text: string }>,
): string {
  const propias = tokenize(message).filter((w) => w !== IDEA_PROXIMIDAD);
  /* Con tema propio, o larga de por sí, no se toca. */
  if (propias.length >= 4 || propias.some((w) => CON_TEMA_PROPIO.has(w))) return message;

  const anterior = [...history].reverse().find((m) => m.role === 'user');
  if (!anterior) return message;

  /* Acotado: las dos no pueden sumar más de lo que ya se acepta de una. */
  return `${anterior.text.slice(0, 300)} ${message}`.trim();
}
