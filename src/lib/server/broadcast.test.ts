/**
 * broadcast.test.ts — cola recuperable.
 *
 * El test que importa: si el proceso muere a mitad, el siguiente ciclo debe
 * retomar sin repetir lo ya enviado y sin perder lo pendiente.
 */
import { describe, expect, it } from 'vitest';
import { BATCH_SIZE, MAX_ATTEMPTS } from './broadcast';

describe('parámetros de la cola', () => {
  it('el lote cabe en el tiempo de una función', () => {
    expect(BATCH_SIZE).toBeLessThanOrEqual(25);
  });

  it('hay un límite de intentos (no reintenta para siempre)', () => {
    expect(MAX_ATTEMPTS).toBeGreaterThan(0);
    expect(MAX_ATTEMPTS).toBeLessThanOrEqual(5);
  });
});

describe('idempotencia del encolado', () => {
  it('la tabla tiene UNIQUE (campaña, suscriptor)', async () => {
    const { readFileSync } = await import('node:fs');
    const sql = readFileSync('db/migrations/0004_publishing.sql', 'utf8');
    expect(sql).toMatch(/UNIQUE\s*\(\s*campaign\s*,\s*subscriber_public_id\s*\)/);
  });

  it('el encolado usa ON CONFLICT DO NOTHING', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync('src/lib/server/broadcast.ts', 'utf8');
    expect(source).toMatch(/ON CONFLICT \(campaign, subscriber_public_id\) DO NOTHING/);
  });
});

describe('estados', () => {
  it('un timeout ambiguo NO se reintenta', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync('src/lib/server/broadcast.ts', 'utf8');
    /* Se marca 'unknown' y no vuelve a 'pending'. */
    expect(source).toMatch(/reason === 'ambiguous'[\s\S]{0,400}status = 'unknown'/);
  });

  it('sin cuota la fila vuelve a pending sin gastar intento', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync('src/lib/server/broadcast.ts', 'utf8');
    expect(source).toMatch(/quota_exhausted[\s\S]{0,300}attempts = attempts - 1/);
  });

  it('se revalida el suscriptor antes de enviar (baja entre encolado y envío)', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync('src/lib/server/broadcast.ts', 'utf8');
    expect(source).toMatch(/SELECT 1 AS hit FROM subscribers WHERE public_id/);
  });
});
