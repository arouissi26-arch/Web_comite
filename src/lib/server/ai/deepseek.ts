/**
 * src/lib/server/ai/deepseek.ts — proveedor AISLADO, solo para el redactor.
 *
 * ALCANCE PERMITIDO (y nada más)
 * Recibe únicamente el texto de una fuente pública ya descargada por el
 * servidor (una web del Sindicat o un comunicado oficial). NUNCA recibe:
 * mensajes de estudiantes, dudas del chat, formularios de contacto, correos,
 * nombres ni ningún dato del alumnado. Por eso este módulo no se importa
 * desde `chat.ts`: hay un test que lo impide.
 *
 * ESTADO POR DEFECTO: DESACTIVADO.
 * Está apagado (`ALLOW_DEEPSEEK_REDACTOR=false`) hasta que se comprueben tres
 * cosas que hoy NO están comprobadas: identificador de modelo vigente,
 * condiciones de privacidad del proveedor y coste compatible con 0 €/mes.
 * No se activa por conveniencia.
 */
import { z } from 'zod';

export const DEEPSEEK_BASE_URL = 'https://api.deepseek.com';

export class DeepSeekDisabledError extends Error {
  override readonly name = 'DeepSeekDisabledError';
}

export interface DeepSeekConfig {
  readonly apiKey: string;
  readonly model: string;
}

/** Devuelve la configuración o `null` si el fallback está desactivado. */
export function readConfig(): DeepSeekConfig | null {
  if (process.env.ALLOW_DEEPSEEK_REDACTOR !== 'true') return null;
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  const model = process.env.DEEPSEEK_MODEL?.trim();
  if (!apiKey || !model) return null;
  return { apiKey, model };
}

export interface DeepSeekDeps {
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

const responseSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })),
});

export type DeepSeekResult =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly reason: 'disabled' | 'rate_limited' | 'error' };

/**
 * Una llamada de extracción. Solo se invoca desde el flujo administrativo de
 * generación de borradores, y solo si el administrador lo tiene activado.
 */
export async function extract(
  sourceText: string,
  systemPrompt: string,
  deps: DeepSeekDeps = {},
): Promise<DeepSeekResult> {
  const config = readConfig();
  if (!config) return { ok: false, reason: 'disabled' };

  const doFetch = deps.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), deps.timeoutMs ?? 30_000);

  try {
    const res = await doFetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${config.apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: sourceText.slice(0, 20_000) },
        ],
        temperature: 0,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    if (res.status === 429) return { ok: false, reason: 'rate_limited' };
    if (!res.ok) return { ok: false, reason: 'error' };

    const parsed = responseSchema.safeParse(await res.json());
    const text = parsed.success ? parsed.data.choices[0]?.message.content : undefined;
    return text ? { ok: true, text } : { ok: false, reason: 'error' };
  } catch {
    return { ok: false, reason: 'error' };
  } finally {
    clearTimeout(timeout);
  }
}
