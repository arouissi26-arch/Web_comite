/**
 * rate-limit.test.ts — la clave del cubo NUNCA contiene la IP.
 *
 * El test más importante no es el del contador: es comprobar que lo que se
 * persiste no permite identificar a nadie sin el pimiento.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import {
  bucketKey,
  bucketWindowStart,
  consume,
  normalizeIp,
  purgeOldWindows,
  utcDay,
  type RateLimitScope,
} from './rate-limit';
import type { Db } from './db';

beforeAll(() => {
  process.env['RATE_LIMIT_PEPPER'] = 'pimiento-de-prueba-0123456789';
});

/** Doble en memoria que simula el UPSERT … RETURNING hit_count. */
function fakeDb(): Db & { rows: Map<string, number>; queries: string[] } {
  const rows = new Map<string, number>();
  const queries: string[] = [];
  return {
    rows,
    queries,
    async execute(stmt) {
      const sql = stmt.sql.replace(/\s+/g, ' ').trim();
      queries.push(sql);
      const args = (stmt.args ?? []) as (string | number)[];

      if (sql.startsWith('INSERT INTO rate_limits')) {
        const key = `${String(args[0])}|${String(args[1])}|${String(args[2])}`;
        const next = (rows.get(key) ?? 0) + 1;
        rows.set(key, next);
        return { rows: [{ hit_count: next }], rowsAffected: 1 };
      }
      if (sql.startsWith('SELECT COALESCE(SUM')) {
        const total = [...rows.values()].reduce((a, b) => a + b, 0);
        return { rows: [{ total }], rowsAffected: 0 };
      }
      if (sql.startsWith('DELETE FROM rate_limits')) {
        const before = rows.size;
        rows.clear();
        return { rows: [], rowsAffected: before };
      }
      return { rows: [], rowsAffected: 0 };
    },
  };
}

const scope: RateLimitScope = 'chat';

describe('normalizeIp', () => {
  it('trata todas las formas de loopback igual', () => {
    expect(normalizeIp('::1')).toBe('loopback');
    expect(normalizeIp('0:0:0:0:0:0:0:1')).toBe('loopback');
  });

  it('quita corchetes de IPv6 y pasa a minúsculas', () => {
    expect(normalizeIp('[2001:DB8::1]')).toBe('2001:db8::1');
  });

  it('recorta espacios', () => {
    expect(normalizeIp('  203.0.113.5  ')).toBe('203.0.113.5');
  });
});

describe('bucketKey', () => {
  it('es determinista para la misma IP, día y scope', () => {
    expect(bucketKey('203.0.113.5', '2026-12-11', scope)).toBe(
      bucketKey('203.0.113.5', '2026-12-11', scope),
    );
  });

  it('cambia cada día (no se puede seguir a una IP entre días)', () => {
    expect(bucketKey('203.0.113.5', '2026-12-11', scope)).not.toBe(
      bucketKey('203.0.113.5', '2026-12-12', scope),
    );
  });

  it('cambia por scope', () => {
    expect(bucketKey('203.0.113.5', '2026-12-11', 'chat')).not.toBe(
      bucketKey('203.0.113.5', '2026-12-11', 'contact'),
    );
  });

  it('NO contiene la IP en claro', () => {
    const key = bucketKey('203.0.113.5', '2026-12-11', scope);
    expect(key).not.toContain('203.0.113.5');
    expect(key).not.toContain('203');
    expect(key).toMatch(/^[0-9a-f]{64}$/);
  });

  it('dos IPs distintas producen claves distintas', () => {
    expect(bucketKey('203.0.113.5', '2026-12-11', scope)).not.toBe(
      bucketKey('198.51.100.7', '2026-12-11', scope),
    );
  });
});

describe('consume', () => {
  it('permite hasta el límite y luego corta', async () => {
    const db = fakeDb();
    const opts = { scope, limit: 3, windowSeconds: 3600, nowMs: 1_000_000 };

    const a = await consume(db, '203.0.113.5', opts);
    expect(a).toMatchObject({ allowed: true, remaining: 2 });

    await consume(db, '203.0.113.5', opts);
    const c = await consume(db, '203.0.113.5', opts);
    expect(c).toMatchObject({ allowed: true, remaining: 0 });

    const d = await consume(db, '203.0.113.5', opts);
    expect(d.allowed).toBe(false);
    expect(d.remaining).toBe(0);
  });

  it('cuenta por cubo: dos IPs no se estorban', async () => {
    const db = fakeDb();
    const opts = { scope, limit: 1, windowSeconds: 3600, nowMs: 1_000_000 };
    await consume(db, '203.0.113.5', opts);
    const otra = await consume(db, '198.51.100.7', opts);
    expect(otra.allowed).toBe(true);
  });

  it('lo que se guarda no contiene la IP', async () => {
    const db = fakeDb();
    await consume(db, '203.0.113.5', { scope, limit: 5, windowSeconds: 60, nowMs: 1_000_000 });
    for (const key of db.rows.keys()) {
      expect(key).not.toContain('203.0.113.5');
    }
  });

  it('devuelve retryAfter razonable', async () => {
    const db = fakeDb();
    const now = Date.now();
    const r = await consume(db, '203.0.113.5', {
      scope,
      limit: 1,
      windowSeconds: 3600,
      nowMs: now,
    });
    expect(r.retryAfterSeconds).toBeGreaterThan(0);
    expect(r.retryAfterSeconds).toBeLessThanOrEqual(3600);
  });
});

describe('ventanas', () => {
  it('bucketWindowStart alinea al múltiplo', () => {
    const now = Date.parse('2026-12-11T10:37:12.000Z');
    expect(bucketWindowStart(now, 3600)).toBe('2026-12-11T10:00:00.000Z');
    expect(bucketWindowStart(now, 60)).toBe('2026-12-11T10:37:00.000Z');
  });

  it('utcDay usa la fecha UTC', () => {
    expect(utcDay(Date.parse('2026-12-11T23:59:59.000Z'))).toBe('2026-12-11');
  });

  it('purgeOldWindows borra lo antiguo', async () => {
    const db = fakeDb();
    await consume(db, '203.0.113.5', { scope, limit: 5, windowSeconds: 60, nowMs: 1_000_000 });
    const removed = await purgeOldWindows(db, 0);
    expect(removed).toBe(1);
    expect(db.rows.size).toBe(0);
  });
});
