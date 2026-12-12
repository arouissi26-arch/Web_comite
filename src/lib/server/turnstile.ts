/**
 * src/lib/server/turnstile.ts — validación de Cloudflare Turnstile en servidor.
 *
 * POR QUÉ NO SE VALIDA EN EL NAVEGADOR
 * El token de Turnstile que llega del formulario es una prueba de que una
 * persona resolvió el reto: solo vale si lo comprueba el servidor contra
 * siteverify. Si la validación se hiciera en el cliente, cualquiera podría
 * saltársela con un `fetch`.
 *
 * REGLA DURA: en producción NO hay bypass silencioso. Si falta el secreto o
 * la verificación falla, la petición se rechaza. En desarrollo local existe un
 * bypass explícito (`TURNSTILE_DEV_BYPASS=1`) que NO puede activarse con
 * NODE_ENV=production; se comprueba y se lanza si coinciden.
 */
import { z } from 'zod';

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const DEFAULT_TIMEOUT_MS = 5_000;

export class TurnstileConfigError extends Error {
  override readonly name = 'TurnstileConfigError';
}

export interface TurnstileResult {
  readonly ok: boolean;
  /** Motivos que devuelve Cloudflare (`invalid-input-response`, `timeout-or-duplicate`…). */
  readonly codes: readonly string[];
}

const responseSchema = z.object({
  success: z.boolean(),
  'error-codes': z.array(z.string()).optional(),
  challenge_ts: z.string().optional(),
  hostname: z.string().optional(),
  action: z.string().optional(),
  cdata: z.string().optional(),
});

export interface VerifyOptions {
  /** IP ya resuelta de forma segura por el transporte (opcional). */
  readonly remoteIp?: string;
  readonly timeoutMs?: number;
  /** Inyectable para tests: nunca se llama a la red real en la suite. */
  readonly fetchImpl?: typeof fetch;
  readonly now?: number;
}

/** Indica si el bypass de desarrollo está permitido y activo. */
export function devBypassEnabled(): boolean {
  if (process.env.NODE_ENV === 'production') return false;
  return process.env.TURNSTILE_DEV_BYPASS === '1';
}

/**
 * Valida un token de Turnstile.
 *
 * - Timeout propio: si Cloudflare tarda, se falla cerrado en vez de colgar la
 *   función de Vercel (que tiene un límite de tiempo duro).
 * - Errores de red → `ok: false` con código `network-error`, no una excepción
 *   que acabe en un 500 sin mensaje para la persona.
 */
export async function verifyTurnstile(
  token: string | undefined | null,
  opts: VerifyOptions = {},
): Promise<TurnstileResult> {
  if (devBypassEnabled()) return { ok: true, codes: ['dev-bypass'] };

  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new TurnstileConfigError('Falta TURNSTILE_SECRET_KEY: no se puede verificar el captcha.');
  }
  if (!token || token.length < 10) return { ok: false, codes: ['missing-input-response'] };

  const body = new URLSearchParams({ secret: secretKey, response: token });
  if (opts.remoteIp) body.set('remoteip', opts.remoteIp);

  const doFetch = opts.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  try {
    const res = await doFetch(SITEVERIFY, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false, codes: [`http-${res.status}`] };

    const parsed = responseSchema.safeParse(await res.json());
    if (!parsed.success) return { ok: false, codes: ['invalid-response-body'] };

    return { ok: parsed.data.success, codes: parsed.data['error-codes'] ?? [] };
  } catch (error) {
    const code =
      error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'network-error';
    return { ok: false, codes: [code] };
  } finally {
    clearTimeout(timeout);
  }
}

/** Tipos de error que el endpoint debe mapear a 4xx/5xx sin filtrar detalles. */
export type TurnstileFailure = 'missing-input-response' | 'rejected' | 'timeout' | 'network-error';

export function classifyFailure(result: TurnstileResult): TurnstileFailure {
  if (result.ok) return 'rejected';
  const codes = result.codes;
  if (codes.includes('missing-input-response')) return 'missing-input-response';
  if (codes.includes('timeout')) return 'timeout';
  if (codes.includes('network-error')) return 'network-error';
  return 'rejected';
}
