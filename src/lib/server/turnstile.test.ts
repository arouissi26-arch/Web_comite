/**
 * turnstile.test.ts — el captcha se falla CERRADO.
 *
 * Ninguna prueba toca la red: `fetchImpl` es siempre un doble.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { classifyFailure, devBypassEnabled, verifyTurnstile } from './turnstile';

const ok = (body: unknown, status = 200): Response =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as unknown as Response;

beforeEach(() => {
  vi.stubEnv('TURNSTILE_SECRET_KEY', 'secreto-de-prueba-0123456789');
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('TURNSTILE_DEV_BYPASS', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('verificación', () => {
  it('acepta un token que Cloudflare valida', async () => {
    const fetchImpl = vi.fn(async () => ok({ success: true }));
    const r = await verifyTurnstile('token-largo-de-prueba', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r.ok).toBe(true);
  });

  it('rechaza un token que Cloudflare rechaza', async () => {
    const fetchImpl = vi.fn(async () =>
      ok({ success: false, 'error-codes': ['invalid-input-response'] }),
    );
    const r = await verifyTurnstile('token-largo-de-prueba', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r.ok).toBe(false);
    expect(r.codes).toContain('invalid-input-response');
  });

  it('rechaza un token ausente sin llamar a Cloudflare', async () => {
    const fetchImpl = vi.fn();
    const r = await verifyTurnstile(undefined, { fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ ok: false, codes: ['missing-input-response'] });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('rechaza un token ridículamente corto', async () => {
    const r = await verifyTurnstile('abc');
    expect(r.ok).toBe(false);
  });

  it('falla cerrado si Cloudflare devuelve 500', async () => {
    const fetchImpl = vi.fn(async () => ok({}, 500));
    const r = await verifyTurnstile('token-largo-de-prueba', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r).toEqual({ ok: false, codes: ['http-500'] });
  });

  it('falla cerrado con error de red', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('sin red');
    });
    const r = await verifyTurnstile('token-largo-de-prueba', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r).toEqual({ ok: false, codes: ['network-error'] });
  });

  it('falla cerrado con timeout', async () => {
    const fetchImpl = vi.fn(async () => {
      const e = new Error('abortado');
      e.name = 'AbortError';
      throw e;
    });
    const r = await verifyTurnstile('token-largo-de-prueba', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r).toEqual({ ok: false, codes: ['timeout'] });
  });

  it('falla cerrado si la respuesta no tiene la forma esperada', async () => {
    const fetchImpl = vi.fn(async () => ok({ nada: true }));
    const r = await verifyTurnstile('token-largo-de-prueba', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r).toEqual({ ok: false, codes: ['invalid-response-body'] });
  });

  it('lanza si falta el secreto (no hay bypass silencioso)', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', '');
    await expect(verifyTurnstile('token-largo-de-prueba')).rejects.toThrow(/TURNSTILE_SECRET_KEY/);
  });
});

describe('bypass de desarrollo', () => {
  it('está desactivado por defecto', () => {
    expect(devBypassEnabled()).toBe(false);
  });

  it('se activa solo fuera de producción', () => {
    vi.stubEnv('TURNSTILE_DEV_BYPASS', '1');
    expect(devBypassEnabled()).toBe(true);
  });

  it('NUNCA se activa en producción, aunque la variable esté puesta', async () => {
    vi.stubEnv('TURNSTILE_DEV_BYPASS', '1');
    vi.stubEnv('NODE_ENV', 'production');
    expect(devBypassEnabled()).toBe(false);

    /* Y sin token, en producción, se rechaza igualmente. */
    const r = await verifyTurnstile(undefined);
    expect(r.ok).toBe(false);
  });
});

describe('classifyFailure', () => {
  it('clasifica los motivos para el endpoint', () => {
    expect(classifyFailure({ ok: false, codes: ['missing-input-response'] })).toBe(
      'missing-input-response',
    );
    expect(classifyFailure({ ok: false, codes: ['timeout'] })).toBe('timeout');
    expect(classifyFailure({ ok: false, codes: ['network-error'] })).toBe('network-error');
    expect(classifyFailure({ ok: false, codes: ['invalid-input-response'] })).toBe('rejected');
  });
});
