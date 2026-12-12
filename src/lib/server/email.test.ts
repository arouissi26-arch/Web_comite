/**
 * email.test.ts — cuota atómica y el caso que rompe sistemas reales:
 * el timeout DESPUÉS de transmitir.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryDb, type MemoryDb } from './testing/memory-db';
import {
  BREVO_ENDPOINT,
  confirmEmail,
  dailyCap,
  escapeHtml,
  quotaUsedToday,
  reserveQuota,
  sendEmail,
  unsubscribeHeaders,
  utcDay,
} from './email';

let db: MemoryDb;

const okResponse = (body: unknown = { messageId: '<abc@brevo>' }): Response =>
  ({ ok: true, status: 201, json: async () => body }) as unknown as Response;

beforeEach(() => {
  db = createMemoryDb();
  process.env['BREVO_API_KEY'] = 'clave-de-prueba';
  process.env['BREVO_SENDER_EMAIL'] = 'avisos@example.org';
  process.env['BREVO_SENDER_NAME'] = 'CEFA';
  process.env['BREVO_DAILY_CAP'] = '3';
});

describe('cuota diaria', () => {
  it('respeta BREVO_DAILY_CAP', async () => {
    expect(dailyCap()).toBe(3);
    const now = Date.parse('2026-12-11T09:00:00Z');

    expect(await reserveQuota(db, 3, now)).toBe(true);
    expect(await reserveQuota(db, 3, now)).toBe(true);
    expect(await reserveQuota(db, 3, now)).toBe(true);
    /* La cuarta no entra. */
    expect(await reserveQuota(db, 3, now)).toBe(false);
    expect(await quotaUsedToday(db, now)).toBe(3);
  });

  it('CONCURRENCIA: dos reservas simultáneas no se pasan del límite', async () => {
    const now = Date.parse('2026-12-11T09:00:00Z');
    /* Con 1 hueco libre, dos reservas en paralelo: solo una puede ganar. */
    const results = await Promise.all([reserveQuota(db, 1, now), reserveQuota(db, 1, now)]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it('la cuota se reinicia cada día UTC', async () => {
    const day1 = Date.parse('2026-12-11T23:00:00Z');
    const day2 = Date.parse('2026-12-12T01:00:00Z');
    await reserveQuota(db, 1, day1);
    expect(await reserveQuota(db, 1, day1)).toBe(false);
    expect(await reserveQuota(db, 1, day2)).toBe(true);
    expect(utcDay(day1)).toBe('2026-12-11');
    expect(utcDay(day2)).toBe('2026-12-12');
  });

  it('un fallo de envío NO devuelve la cuota (mejor corto que con cargos)', async () => {
    const now = Date.parse('2026-12-11T09:00:00Z');
    await reserveQuota(db, 3, now);
    const fetchImpl = vi.fn(async () => {
      throw new Error('sin red');
    });
    await sendEmail(
      { to: { email: 'a@b.com' }, subject: 'x', html: '<p>x</p>', text: 'x' },
      { fetchImpl: fetchImpl as unknown as typeof fetch },
    );
    expect(await quotaUsedToday(db, now)).toBe(1);
  });
});

describe('envío', () => {
  it('llama al endpoint v3 con api-key y devuelve el messageId', async () => {
    const fetchImpl = vi.fn(async () => okResponse());
    const res = await sendEmail(
      { to: { email: 'a@b.com' }, subject: 'Hola', html: '<p>Hola</p>', text: 'Hola' },
      { fetchImpl: fetchImpl as unknown as typeof fetch },
    );

    expect(res).toEqual({ ok: true, messageId: '<abc@brevo>' });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(BREVO_ENDPOINT);
    expect((init.headers as Record<string, string>)['api-key']).toBe('clave-de-prueba');
  });

  it('incluye el enlace de baja individual en las cabeceras', async () => {
    const fetchImpl = vi.fn(async () => okResponse());
    await sendEmail(
      {
        to: { email: 'a@b.com' },
        subject: 'x',
        html: '<p>x</p>',
        text: 'x',
        unsubscribeUrl: 'https://ccv.example.org/api/unsubscribe?token=AAA',
      },
      { fetchImpl: fetchImpl as unknown as typeof fetch },
    );

    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as { headers: Record<string, string> };
    expect(body.headers['List-Unsubscribe']).toContain('token=AAA');
    expect(body.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
  });

  it('429 y 402 se tratan como cuota agotada', async () => {
    for (const status of [429, 402]) {
      const fetchImpl = vi.fn(
        async () => ({ ok: false, status, json: async () => ({}) }) as unknown as Response,
      );
      const res = await sendEmail(
        { to: { email: 'a@b.com' }, subject: 'x', html: 'x', text: 'x' },
        { fetchImpl: fetchImpl as unknown as typeof fetch },
      );
      expect(res).toEqual({ ok: false, reason: 'quota_exhausted' });
    }
  });

  it('un 400 de Brevo es rejected, no ambiguo', async () => {
    const fetchImpl = vi.fn(
      async () => ({ ok: false, status: 400, json: async () => ({}) }) as unknown as Response,
    );
    const res = await sendEmail(
      { to: { email: 'a@b.com' }, subject: 'x', html: 'x', text: 'x' },
      { fetchImpl: fetchImpl as unknown as typeof fetch },
    );
    expect(res).toEqual({ ok: false, reason: 'rejected' });
  });

  it('TIMEOUT tras transmitir → ambiguous (no se reintenta a ciegas)', async () => {
    const fetchImpl = vi.fn(async () => {
      const e = new Error('abortado');
      e.name = 'AbortError';
      throw e;
    });
    const res = await sendEmail(
      { to: { email: 'a@b.com' }, subject: 'x', html: 'x', text: 'x' },
      { fetchImpl: fetchImpl as unknown as typeof fetch, timeoutMs: 10 },
    );
    /* El correo PUDO salir: reintentar duplicaría. */
    expect(res).toEqual({ ok: false, reason: 'ambiguous' });
  });

  it('lanza si falta BREVO_API_KEY (error de configuración, no de red)', async () => {
    delete process.env['BREVO_API_KEY'];
    await expect(
      sendEmail({ to: { email: 'a@b.com' }, subject: 'x', html: 'x', text: 'x' }),
    ).rejects.toThrow(/BREVO_API_KEY/);
  });
});

describe('correo de confirmación', () => {
  it('cambia de idioma y escapa el enlace', () => {
    const ca = confirmEmail({
      email: 'a@b.com',
      lang: 'ca',
      confirmUrl: 'https://x/a?token=AAA&b=1',
      unsubUrl: 'https://x/u?token=BBB',
    });
    expect(ca.subject).toContain('Confirma');
    expect(ca.html).toContain('token=AAA&amp;b=1');
    expect(ca.html).toContain('Confirmar la subscripció');

    const es = confirmEmail({
      email: 'a@b.com',
      lang: 'es',
      confirmUrl: 'https://x/a',
      unsubUrl: 'https://x/u',
    });
    expect(es.html).toContain('Confirmar la suscripción');
  });

  it('escapeHtml neutraliza lo peligroso', () => {
    expect(escapeHtml('<script>"x"&</script>')).toBe(
      '&lt;script&gt;&quot;x&quot;&amp;&lt;/script&gt;',
    );
  });

  it('las cabeceras de baja son las de RFC 8058', () => {
    const h = unsubscribeHeaders('https://x/api/unsubscribe?token=T');
    expect(h['List-Unsubscribe']).toBe('<https://x/api/unsubscribe?token=T>');
    expect(h['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
  });
});
