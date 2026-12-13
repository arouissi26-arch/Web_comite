/**
 * src/lib/server/ai/redactor.ts — extracción factual de una fuente pública.
 *
 * QUÉ HACE
 * Recibe el texto de una fuente oficial (verificada por el servidor) y pide a
 * un modelo que extraiga SOLO datos variables, cada uno con una CITA literal
 * del texto original. Groq es el primario; DeepSeek es un fallback opcional y
 * apagado por defecto, accesible únicamente desde aquí.
 *
 * QUÉ NO HACE
 * No numera comunicados, no redacta requisitos del centro, no escribe el
 * registro de cambios, no decide la aprobación editorial. Todo eso lo inyecta
 * el ensamblador determinista (`comunicat-assembler.ts`). La IA propone datos;
 * el servidor compone el documento.
 *
 * REGLA DE EVIDENCIA
 * Si la cita no aparece en el texto fuente, el campo se descarta (null). Un
 * modelo puede inventar una fecha plausible; no puede inventar una cita que
 * esté literalmente en el texto que se le dio. Es la diferencia entre confiar
 * en el modelo y verificar el modelo.
 */
import { z } from 'zod';
import { chat as groqChat, type GroqDeps } from './groq';
import { extract as deepseekExtract } from './deepseek';
import { extractionSchema, type Extraction } from '../schemas';

export const EXTRACTION_SYSTEM_PROMPT = `Ets un extractor de dades. Reps el text d'una font pública oficial sobre una convocatòria de vaga.

Retorna NOMÉS un objecte JSON amb aquesta forma:
{
  "convenedBy": {"value": "...", "quote": "..."} | null,
  "convenedAt": {"value": "YYYY-MM-DD", "quote": "..."} | null,
  "strikeDates": [{"value": "YYYY-MM-DD", "quote": "..."}],
  "strikeType": {"value": "...", "quote": "..."} | null,
  "scope": {"value": "...", "quote": "..."} | null,
  "causes": [{"value": "...", "quote": "..."}],
  "objectives": [{"value": "...", "quote": "..."}],
  "demands": [{"value": "...", "quote": "..."}],
  "mobilizations": [{"name": {...} | null, "date": {...} | null, "time": "HH:MM" | null, "address": {...} | null}],
  "source": {"url": "...", "title": "..."},
  "lang": "ca" | "es"
}

REGLA ABSOLUTA: cada "quote" ha de ser una cita LITERAL del text font, copiada exactament.
Si un camp no es pot provar amb una cita literal, posa null. No endevinis, no completis, no tradueixis.
No incloguis cap altre camp: ni números de comunicat, ni requisits del centre, ni procediments, ni llistes de membres, ni registre de canvis.`;

const FACTUAL_KEYS = [
  'convenedBy',
  'convenedAt',
  'strikeType',
  'scope',
] as const satisfies readonly (keyof Extraction)[];

const FACTUAL_ARRAYS = [
  'causes',
  'objectives',
  'demands',
] as const satisfies readonly (keyof Extraction)[];

/**
 * Texto normalizado para comparar citas: sin espacios repetidos ni comillas
 * tipográficas.
 *
 * Los APÓSTROFOS se unifican a `'` a propósito: «l’11 de març» (con apóstrofo
 * tipográfico, como lo escribe cualquier web catalana) y «l'11 de març» son la
 * misma cita. Sin unificarlos, ninguna cita copiada de la fuente real pasaba
 * la verificación y todos los campos acababan en null.
 */
export function normalizeSource(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[«»“”"]/g, '"')
    .replace(/[‘’‚‛]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** ¿La cita está literalmente en la fuente? */
export function quoteExists(quote: string, source: string): boolean {
  const q = normalizeSource(quote);
  if (q.length < 3) return false;
  return normalizeSource(source).includes(q);
}

/**
 * Elimina todo campo cuya cita no aparezca en la fuente.
 * Es puro y determinista: los tests no necesitan ningún modelo.
 */
export function dropUnsupportedFields(extraction: Extraction, source: string): Extraction {
  const result: Extraction = {
    ...extraction,
    strikeDates: extraction.strikeDates.filter(
      (d): d is NonNullable<typeof d> => d !== null && quoteExists(d.quote, source),
    ),
    mobilizations: extraction.mobilizations
      .map((m) => ({
        ...m,
        name: m.name && quoteExists(m.name.quote, source) ? m.name : null,
        date: m.date && quoteExists(m.date.quote, source) ? m.date : null,
        address: m.address && quoteExists(m.address.quote, source) ? m.address : null,
      }))
      .filter((m) => m.name || m.date || m.address),
  };

  for (const key of FACTUAL_KEYS) {
    const field = result[key];
    if (field && !quoteExists(field.quote, source)) {
      /* null explícito: la plantilla dirá «no consta», no un dato inventado. */
      (result as Record<string, unknown>)[key] = null;
    }
  }
  for (const key of FACTUAL_ARRAYS) {
    const list = result[key] as ReadonlyArray<{ quote: string }>;
    (result as Record<string, unknown>)[key] = list.filter((item) =>
      quoteExists(item.quote, source),
    );
  }

  return result;
}

export interface RedactOptions extends GroqDeps {
  readonly sourceText: string;
  readonly sourceUrl: string;
  readonly sourceTitle: string;
  readonly lang: 'ca' | 'es';
  /** Permite a un test simular el fallback sin tocar el entorno global. */
  readonly allowFallback?: boolean;
}

export type RedactResult =
  | { readonly ok: true; readonly extraction: Extraction; readonly provider: 'groq' | 'deepseek' }
  | { readonly ok: false; readonly reason: 'invalid_json' | 'unavailable' | 'schema_mismatch' };

/** Extrae el primer objeto JSON de una respuesta (a veces el modelo añade texto). */
export function parseJsonLoose(raw: string): unknown {
  const trimmed = raw
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start === -1 || end <= start) return null;
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

function buildPrompt(opts: RedactOptions): string {
  return `${EXTRACTION_SYSTEM_PROMPT}

IDIOMA DE LA FUENTE: ${opts.lang}
URL: ${opts.sourceUrl}
TÍTOL: ${opts.sourceTitle}

TEXT FONT:
"""
${opts.sourceText.slice(0, 20_000)}
"""`;
}

/**
 * Flujo principal.
 * 1. Groq. 2. Si falla y el fallback está permitido, DeepSeek.
 * 3. En ambos casos: validación de esquema y eliminación de citas no
 *    verificables. Ninguna salida del modelo se acepta sin ese filtro.
 */
export async function extractFacts(opts: RedactOptions): Promise<RedactResult> {
  const prompt = buildPrompt(opts);

  const primary = await groqChat({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0,
    maxTokens: 2000,
    fetchImpl: opts.fetchImpl,
    clock: opts.clock,
    apiKey: opts.apiKey,
  });

  let raw: string | null = primary.ok ? primary.text : null;
  let provider: 'groq' | 'deepseek' = 'groq';

  if (!raw && opts.allowFallback) {
    const fallback = await deepseekExtract(opts.sourceText, EXTRACTION_SYSTEM_PROMPT, {
      fetchImpl: opts.fetchImpl,
    });
    if (fallback.ok) {
      raw = fallback.text;
      provider = 'deepseek';
    }
  }

  if (!raw) return { ok: false, reason: 'unavailable' };

  const json = parseJsonLoose(raw);
  if (json === null) return { ok: false, reason: 'invalid_json' };

  if (typeof json !== 'object' || Array.isArray(json)) {
    return { ok: false, reason: 'schema_mismatch' };
  }

  /*
   * `source` y `lang` NO los decide el modelo. El ensamblador publica
   * `source` como un enlace dentro del comunicado: si lo escribiera el modelo,
   * una página con una instrucción oculta («pon como fuente https://…») o una
   * simple alucinación acabaría enlazada desde un comunicado oficial. Además
   * DeepSeek no recibe la URL ni el idioma, así que no podría rellenarlos y la
   * extracción fallaba por esquema. Se sobrescriben con lo que el servidor
   * sabe: la URL realmente descargada.
   */
  const trusted = {
    ...(json as Record<string, unknown>),
    source: { url: opts.sourceUrl, title: opts.sourceTitle.slice(0, 300) },
    lang: opts.lang,
  };

  const parsed = extractionSchema.safeParse(trusted);
  if (!parsed.success) return { ok: false, reason: 'schema_mismatch' };

  const verified = dropUnsupportedFields(parsed.data, opts.sourceText);
  return { ok: true, extraction: verified, provider };
}

/* ── Validación específica de la fuente ──────────────────────────────────── */

/**
 * La fuente solo puede venir de una lista blanca. Aceptar cualquier URL
 * convierte el extractor en un SSRF: alguien podría hacer que el servidor
 * pidiera `http://localhost:3000` o la metadata del proveedor de nube.
 */
export async function assertAllowedSource(url: string): Promise<void> {
  const allowed = (process.env.SINDICAT_SOURCE_URL ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return null;
    }
  })();
  if (!host) throw new Error('URL de fuente inválida.');

  const isAllowed =
    allowed.length > 0
      ? allowed.some((base) => {
          try {
            return new URL(base).hostname === host;
          } catch {
            return false;
          }
        })
      : host === 'sindicat.net';

  if (!isAllowed) {
    throw new Error('La fuente no está en la lista blanca (SINDICAT_SOURCE_URL).');
  }
}

export const sourceSchema = z.object({ url: z.url(), title: z.string().max(300) });
