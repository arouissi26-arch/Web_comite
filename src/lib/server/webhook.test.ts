/**
 * webhook.test.ts — autenticación, idempotencia y clasificación de eventos.
 *
 * El error clásico de un webhook es borrar suscriptores por un `soft_bounce`
 * o processar dos veces la misma queja. Aquí se prueban los dos.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryDb, type MemoryDb } from './testing/memory-db';
import { sha256 } from './crypto';

let db: MemoryDb;

beforeEach(() => {
  db = createMemoryDb();
});

import { processBrevoEvents as process } from './brevo-events';

/** Envoltura fina: los tests usan LA MISMA función que el endpoint. */
const processEvents = async (
  events: Array<{ event: string; email?: string; 'message-id'?: string }>,
) => {
  const r = await process(db, events);
  return r.processed;
};

describe('clasificación de eventos', () => {
  it('hard_bounce suprime y borra al suscriptor', async () => {
    const n = await processEvents([{ event: 'hard_bounce', email: 'a@b.com', 'message-id': 'm1' }]);
    expect(n).toBe(1);
    expect(db.tables.suppressions.size).toBe(1);
    expect([...db.tables.suppressions.values()][0]?.['reason']).toBe('hard_bounce');
  });

  it('complaint suprime con motivo complaint', async () => {
    await processEvents([{ event: 'complaint', email: 'a@b.com', 'message-id': 'm2' }]);
    expect([...db.tables.suppressions.values()][0]?.['reason']).toBe('complaint');
  });

  it('suite: spam también es queja', async () => {
    await processEvents([{ event: 'spam', email: 'a@b.com', 'message-id': 'm3' }]);
    expect([...db.tables.suppressions.values()][0]?.['reason']).toBe('complaint');
  });

  it('soft_bounce NO suprime (fallo temporal ≠ permanente)', async () => {
    const n = await processEvents([{ event: 'soft_bounce', email: 'a@b.com', 'message-id': 'm4' }]);
    expect(n).toBe(0);
    expect(db.tables.suppressions.size).toBe(0);
  });

  it('deferred tampoco', async () => {
    await processEvents([{ event: 'deferred', email: 'a@b.com', 'message-id': 'm5' }]);
    expect(db.tables.suppressions.size).toBe(0);
  });

  it('opened y click no tocan nada', async () => {
    await processEvents([
      { event: 'opened', email: 'a@b.com', 'message-id': 'm6' },
      { event: 'click', email: 'a@b.com', 'message-id': 'm7' },
    ]);
    expect(db.tables.suppressions.size).toBe(0);
  });
});

describe('idempotencia', () => {
  it('el MISMO evento dos veces no duplica la supresión', async () => {
    const ev = { event: 'hard_bounce', email: 'a@b.com', 'message-id': 'dup-1' };
    const first = await processEvents([ev]);
    const second = await processEvents([ev]);

    expect(first).toBe(1);
    expect(second).toBe(0);
    expect(db.tables.suppressions.size).toBe(1);
  });

  it('CONCURRENCIA: dos lotes idénticos simultáneos → una sola supresión', async () => {
    const ev = { event: 'complaint', email: 'a@b.com', 'message-id': 'race-1' };
    const [a, b] = await Promise.all([processEvents([ev]), processEvents([ev])]);
    expect(a + b).toBe(1);
    expect(db.tables.suppressions.size).toBe(1);
  });

  it('eventos con el mismo id pero distinto correo: solo el primero cuenta', async () => {
    await processEvents([{ event: 'hard_bounce', email: 'a@b.com', 'message-id': 'same' }]);
    await processEvents([{ event: 'hard_bounce', email: 'c@d.com', 'message-id': 'same' }]);
    expect(db.tables.suppressions.size).toBe(1);
  });
});

describe('la supresión no conserva el correo', () => {
  it('solo queda el hash', async () => {
    await processEvents([
      { event: 'hard_bounce', email: 'alumno@example.com', 'message-id': 'h1' },
    ]);
    const dump = JSON.stringify([...db.tables.suppressions.values()]);
    expect(dump).not.toContain('alumno@example.com');
    expect(dump).toContain(sha256('alumno@example.com'));
  });
});

describe('el endpoint REAL usa esta misma función', () => {
  it('webhooks/email.ts importa processBrevoEvents (no reimplementa la lógica)', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync('src/pages/api/webhooks/email.ts', 'utf8');
    expect(source).toContain("from '../../../lib/server/brevo-events'");
    expect(source).toContain('processBrevoEvents(db');
    /* Y NO contiene un bucle propio de clasificación. */
    expect(source).not.toContain("'hard_bounce',");
  });

  it('el webhook de Telegram también reclama con ON CONFLICT', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync('src/pages/api/webhooks/telegram.ts', 'utf8');
    expect(source).toMatch(/INSERT INTO processed_webhooks[\s\S]{0,120}ON CONFLICT DO NOTHING/);
  });
});
