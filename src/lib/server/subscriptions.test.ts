/**
 * subscriptions.test.ts — 2A: alta, confirmación y baja.
 *
 * Los casos que importan son los de seguridad, no el camino feliz:
 * enumeración, reutilización de tokens, degradar un confirmado a pending y
 * reactivar una dirección suprimida.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryDb, type MemoryDb } from './testing/memory-db';
import {
  confirmSubscription,
  startSubscription,
  suppressEmail,
  unsubscribeByToken,
  unsubscribeUrl,
} from './subscriptions';
import { deriveUnsubToken, sha256, unsubTokenHash } from './crypto';

let db: MemoryDb;

beforeEach(() => {
  db = createMemoryDb();
  process.env['TOKEN_HMAC_SECRET'] = 'secreto-de-prueba-para-tokens-0123456789';
});

describe('alta', () => {
  it('crea un pending con token y caducidad de 48 h', async () => {
    const now = Date.parse('2026-12-11T10:00:00Z');
    const r = await startSubscription({ email: 'A@B.com', lang: 'ca' }, { db, nowMs: now });

    expect(r.kind).toBe('pending');
    expect(r.confirmToken).toHaveLength(43);
    expect(r.publicId).toMatch(/^s_/);

    const row = db.tables.subscribers.get(String(r.publicId));
    expect(row?.['email']).toBe('a@b.com'); // normalizado
    expect(row?.['status']).toBe('pending');
    /* Se guarda el HASH, no el token. */
    expect(row?.['confirm_token_hash']).toBe(sha256(String(r.confirmToken)));
    expect(row?.['confirm_expires_at']).toBe('2026-12-13T10:00:00.000Z');
  });

  it('no guarda el token de baja en claro', async () => {
    const r = await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db });
    const row = db.tables.subscribers.get(String(r.publicId));
    const raw = deriveUnsubToken(String(r.publicId));
    expect(row?.['unsub_token_hash']).toBe(unsubTokenHash(raw));
    expect(JSON.stringify([...db.tables.subscribers.values()])).not.toContain(raw);
  });

  it('una segunda alta de un pending RENUEVA el token, no duplica', async () => {
    const first = await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db });
    const second = await startSubscription({ email: 'a@b.com', lang: 'es' }, { db });

    expect(db.tables.subscribers.size).toBe(1);
    expect(second.kind).toBe('pending');
    expect(second.confirmToken).not.toBe(first.confirmToken);
  });

  it('una suscripción CONFIRMADA no vuelve a pending', async () => {
    const r = await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db });
    await confirmSubscription(String(r.confirmToken), { db });

    const again = await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db });
    expect(again.kind).toBe('already_confirmed');
    expect(again.confirmToken).toBeUndefined();

    const row = db.tables.subscribers.get(String(r.publicId));
    expect(row?.['status']).toBe('confirmed');
  });

  it('una dirección suprimida no se reactiva', async () => {
    await suppressEmail(db, 'a@b.com', 'hard_bounce');
    const r = await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db });

    expect(r.kind).toBe('suppressed');
    expect(db.tables.subscribers.size).toBe(0);
  });

  it('normaliza el correo antes de buscar supresiones', async () => {
    await suppressEmail(db, 'A@B.COM', 'complaint');
    const r = await startSubscription({ email: '  a@b.com  ', lang: 'ca' }, { db });
    expect(r.kind).toBe('suppressed');
  });
});

describe('confirmación', () => {
  it('confirma con un token válido y lo consume', async () => {
    const r = await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db });
    const outcome = await confirmSubscription(String(r.confirmToken), { db });

    expect(outcome).toBe('confirmed');
    const row = db.tables.subscribers.get(String(r.publicId));
    expect(row?.['status']).toBe('confirmed');
    expect(row?.['confirmed_at']).not.toBeNull();
    /* Un solo uso: hash y caducidad borrados. */
    expect(row?.['confirm_token_hash']).toBeNull();
    expect(row?.['confirm_expires_at']).toBeNull();
  });

  it('reutilizar el token no confirma dos veces', async () => {
    const r = await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db });
    await confirmSubscription(String(r.confirmToken), { db });
    const second = await confirmSubscription(String(r.confirmToken), { db });
    expect(second).toBe('invalid');
  });

  it('rechaza un token caducado aunque la purga no haya corrido', async () => {
    const now = Date.parse('2026-12-01T00:00:00Z');
    const r = await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db, nowMs: now });

    /* 49 horas después: fuera de ventana. */
    const later = now + 49 * 3600 * 1000;
    const outcome = await confirmSubscription(String(r.confirmToken), { db, nowMs: later });
    expect(outcome).toBe('expired');
    expect(db.tables.subscribers.get(String(r.publicId))?.['status']).toBe('pending');
  });

  it('un token inventado no hace nada', async () => {
    expect(await confirmSubscription('A'.repeat(43), { db })).toBe('invalid');
    expect(db.tables.subscribers.size).toBe(0);
  });

  it('CONCURRENCIA: dos confirmaciones del mismo token → solo una', async () => {
    const r = await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db });
    const [a, b] = await Promise.all([
      confirmSubscription(String(r.confirmToken), { db }),
      confirmSubscription(String(r.confirmToken), { db }),
    ]);
    const results = [a, b];
    expect(results.filter((x) => x === 'confirmed')).toHaveLength(1);
    expect(results.filter((x) => x === 'invalid' || x === 'already_confirmed')).toHaveLength(1);
  });
});

describe('baja', () => {
  it('da de baja, registra supresión y borra el correo', async () => {
    const r = await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db });
    const token = deriveUnsubToken(String(r.publicId));

    const outcome = await unsubscribeByToken(token, { db });
    expect(outcome).toBe('unsubscribed');

    expect(db.tables.subscribers.size).toBe(0);
    expect(db.tables.suppressions.size).toBe(1);
    /* La supresión NO contiene el correo. */
    const stored = JSON.stringify([...db.tables.suppressions.values()]);
    expect(stored).not.toContain('a@b.com');
    expect(stored).toContain(sha256('a@b.com'));
  });

  it('es idempotente: la segunda baja no rompe', async () => {
    const r = await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db });
    const token = deriveUnsubToken(String(r.publicId));
    await unsubscribeByToken(token, { db });
    expect(await unsubscribeByToken(token, { db })).toBe('already_absent');
  });

  it('un token que no corresponde a nadie no toca nada', async () => {
    expect(await unsubscribeByToken('token-inventado-de-40-caracteres', { db })).toBe(
      'already_absent',
    );
    expect(db.tables.suppressions.size).toBe(0);
  });

  it('el enlace de baja se reconstruye con el public_id', () => {
    const url = unsubscribeUrl('s_abc123', 'https://ccv.example.org/', 'es');
    expect(url).toContain('/api/unsubscribe?token=');
    expect(url).toContain('lang=es');
    expect(url).not.toContain('//api');
  });
});

describe('supresiones del webhook', () => {
  it('un rebote duro borra al suscriptor', async () => {
    const r = await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db });
    await confirmSubscription(String(r.confirmToken), { db });

    const res = await suppressEmail(db, 'a@b.com', 'hard_bounce');
    expect(res.removedSubscriber).toBe(true);
    expect(db.tables.subscribers.size).toBe(0);
    expect([...db.tables.suppressions.values()][0]?.['reason']).toBe('hard_bounce');
  });

  it('una queja también', async () => {
    await startSubscription({ email: 'a@b.com', lang: 'ca' }, { db });
    const res = await suppressEmail(db, 'a@b.com', 'complaint');
    expect(res.removedSubscriber).toBe(true);
  });

  it('suprimir dos veces no duplica la fila', async () => {
    await suppressEmail(db, 'a@b.com', 'hard_bounce');
    await suppressEmail(db, 'a@b.com', 'complaint');
    expect(db.tables.suppressions.size).toBe(1);
  });
});
