/**
 * src/lib/server/ai/groq.ts — cliente de Groq y validación del modelo.
 *
 * DOS REGLAS QUE ESTE ARCHIVO IMPONE
 *  1. El identificador del modelo NO se escribe en el código: se lee de
 *     `GROQ_MODEL`. Los modelos de Groq cambian y retiran sin avisar; un id
 *     fijo en el código es una caída programada.
 *  2. Antes de usar un modelo se comprueba contra `GET /openai/v1/models`.
 *     Si `GROQ_MODEL` no está en la lista, no se usa otro «parecido»: se falla
 *     de forma controlada y se avisa. Elegir un modelo arbitrario en silencio
 *     cambiaría el comportamiento del chat sin que nadie lo haya decidido.
 */
import { z } from 'zod';

export const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

/**
 * Dirección efectiva. En producción SIEMPRE la de Groq.
 *
 * POR QUÉ ESTO EXISTE
 * Para comprobar que el asistente recibe el contexto correcto hace falta ver
 * la petición tal como sale, y eso exige un destino que la apunte. Un doble de
 * red desde el navegador no la ve: sale del servidor. Sin esta puerta, la única
 * forma de probarlo sería llamar a Groq de verdad, que está prohibido.
 *
 * LA PUERTA TIENE CERRADURA: con `NODE_ENV=production` la variable se ignora y
 * se lanza si alguien intenta usarla. Se comprueba en `groq-base-url.test.ts`.
 */
export function groqBaseUrl(): string {
  const alternativa = process.env['GROQ_BASE_URL_DEV']?.trim();
  if (!alternativa) return GROQ_BASE_URL;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'GROQ_BASE_URL_DEV está puesta en producción. Solo vale para pruebas locales: quítala.',
    );
  }
  return alternativa.replace(/\/$/, '');
}
const DEFAULT_TIMEOUT_MS = 20_000;
/** La lista de modelos cambia poco: 10 minutos de caché evitan un GET por mensaje. */
const MODELS_CACHE_TTL_MS = 10 * 60 * 1000;

export class GroqConfigError extends Error {
  override readonly name = 'GroqConfigError';
}

const modelSchema = z.object({ id: z.string(), object: z.string().optional() });
const modelsResponse = z.object({
  object: z.string().optional(),
  data: z.array(modelSchema),
});

export interface GroqModelInfo {
  readonly id: string;
}

interface CacheEntry {
  readonly at: number;
  readonly models: readonly GroqModelInfo[];
}

let cache: CacheEntry | null = null;

export function resetModelsCacheForTests(): void {
  cache = null;
}

/** Fecha actual, inyectable para tests de caducidad. */
export type Clock = () => number;

export interface GroqDeps {
  readonly fetchImpl?: typeof fetch;
  readonly clock?: Clock;
  readonly apiKey?: string;
}

function apiKey(deps: GroqDeps): string {
  const key = deps.apiKey?.trim() ?? process.env.GROQ_API_KEY?.trim();
  if (!key) throw new GroqConfigError('Falta GROQ_API_KEY.');
  return key;
}

/** Modelo configurado. Cadena vacía = no configurado (el .env.example lo deja así). */
export function configuredModel(): string {
  const model = process.env.GROQ_MODEL?.trim();
  if (!model) {
    throw new GroqConfigError(
      'GROQ_MODEL está vacío: configura un identificador verificado en GET /openai/v1/models antes de usar la IA.',
    );
  }
  return model;
}

/**
 * Lista de modelos de la cuenta, con caché corta.
 * Un 401/403 se propaga como error de configuración: la clave no sirve.
 */
export async function listModels(deps: GroqDeps = {}): Promise<readonly GroqModelInfo[]> {
  const clock = deps.clock ?? Date.now;
  if (cache && clock() - cache.at < MODELS_CACHE_TTL_MS) return cache.models;

  const doFetch = deps.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const res = await doFetch(`${groqBaseUrl()}/models`, {
      headers: { authorization: `Bearer ${apiKey(deps)}` },
      signal: controller.signal,
    });
    if (res.status === 401 || res.status === 403) {
      throw new GroqConfigError(`Groq rechazó la clave (HTTP ${res.status}).`);
    }
    if (!res.ok) throw new Error(`Groq /models devolvió HTTP ${res.status}.`);

    const parsed = modelsResponse.safeParse(await res.json());
    if (!parsed.success) throw new Error('Respuesta de /models con forma inesperada.');

    const models = parsed.data.data.map((m) => ({ id: m.id }));
    cache = { at: clock(), models };
    return models;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Comprueba que el modelo configurado existe en la cuenta.
 * Devuelve `null` si es válido y un motivo legible si no.
 */
export async function validateConfiguredModel(deps: GroqDeps = {}): Promise<string | null> {
  const model = configuredModel();
  const models = await listModels(deps);
  const exists = models.some((m) => m.id === model);
  return exists ? null : `El modelo «${model}» no está disponible en esta cuenta de Groq.`;
}

export interface ChatMessageInput {
  readonly role: 'system' | 'user' | 'assistant';
  readonly content: string;
}

export interface GroqChatOptions extends GroqDeps {
  readonly messages: readonly ChatMessageInput[];
  readonly temperature?: number;
  readonly maxTokens?: number;
  readonly timeoutMs?: number;
}

export type GroqChatResult =
  | { readonly ok: true; readonly text: string; readonly model: string }
  | {
      readonly ok: false;
      readonly reason: 'rate_limited' | 'server_error' | 'timeout' | 'network' | 'bad_response';
      readonly status?: number;
    };

const chatResponse = z.object({
  choices: z.array(
    z.object({
      message: z.object({ role: z.string().optional(), content: z.string() }),
      finish_reason: z.string().optional(),
    }),
  ),
});

/**
 * Una llamada de chat. NUNCA lanza por fallos del proveedor: devuelve un
 * resultado tipado para que el llamante decida (el chat mostrará «servei no
 * disponible», el redactor lo tratará como fallo controlado).
 */
export async function chat(opts: GroqChatOptions): Promise<GroqChatResult> {
  const doFetch = opts.fetchImpl ?? fetch;
  const model = configuredModel();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  try {
    const res = await doFetch(`${groqBaseUrl()}/chat/completions`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey(opts)}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: opts.messages,
        temperature: opts.temperature ?? 0.2,
        max_tokens: opts.maxTokens ?? 600,
        /* No se piden logprobs ni streaming: menos bytes, respuesta completa. */
        stream: false,
      }),
      signal: controller.signal,
    });

    if (res.status === 429) return { ok: false, reason: 'rate_limited', status: 429 };
    if (res.status >= 500) return { ok: false, reason: 'server_error', status: res.status };
    if (!res.ok) return { ok: false, reason: 'bad_response', status: res.status };

    const parsed = chatResponse.safeParse(await res.json());
    const text = parsed.success ? parsed.data.choices[0]?.message.content?.trim() : undefined;
    if (!text) return { ok: false, reason: 'bad_response', status: res.status };

    return { ok: true, text, model };
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError';
    return { ok: false, reason: aborted ? 'timeout' : 'network' };
  } finally {
    clearTimeout(timeout);
  }
}
