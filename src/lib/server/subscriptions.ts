/**
 * src/lib/server/subscriptions.ts — lógica de alta, confirmación y baja.
 *
 * Separado de los endpoints a propósito: la misma lógica se usa desde la API y
 * desde los tests con un `Db` en memoria, sin HTTP.
 *
 * DECISIONES QUE ESTE ARCHIVO HACE CUMPLIR
 *  · ANTI-ENUMERACIÓN: el alta responde SIEMPRE `pending`, exista o no la
 *    dirección. Si ya estaba confirmada, no se degrada a pending y no se
 *    reenvía nada. Nadie puede averiguar si un correo está suscrito.
 *  · SUPRIMIDO = NO SE REACTIVA: si el correo está en `suppressions` (rebote
 *    duro, queja o baja), un alta nueva no lo devuelve a la lista. Se responde
 *    `pending` igual, para no revelarlo.
 *  · UN SOLO USO: al confirmar se borran el hash y la caducidad del token.
 *  · CADUCIDAD REAL: se comprueba contra la hora, no contra si la purga ya
 *    pasó.
 */
import type { Db } from './db';
import {
  deriveUnsubToken,
  publicId as newPublicId,
  randomToken,
  sha256,
  unsubTokenHash,
} from './crypto';

export const CONFIRM_TTL_HOURS = 48;

export interface SubscribeOutcome {
  readonly kind: 'pending' | 'already_confirmed' | 'suppressed' | 'invalid';
  /** Solo se usa internamente para enviar el correo; nunca se devuelve al cliente. */
  readonly confirmToken?: string;
  readonly publicId?: string;
  readonly lang?: 'ca' | 'es';
}

export interface SubscribeDeps {
  readonly db: Db;
  readonly nowMs?: number;
}

export interface SubscribeParams {
  readonly email: string;
  readonly lang: 'ca' | 'es';
}

/**
 * Crea (o reutiliza) la suscripción pendiente.
 *
 * No envía el correo: eso lo hace el endpoint, que necesita conocer el token
 * una sola vez. Aquí solo se garantiza el estado consistente en la base.
 */
export async function startSubscription(
  params: SubscribeParams,
  deps: SubscribeDeps,
): Promise<SubscribeOutcome> {
  const db = deps.db;
  const nowMs = deps.nowMs ?? Date.now();
  const email = params.email.trim().toLowerCase();

  /* 1. ¿Suprimida? Se responde igual que un alta nueva (anti-enumeración). */
  const emailHash = sha256(email);
  const suppressed = await db.execute({
    sql: 'SELECT 1 AS hit FROM suppressions WHERE email_hash = ?',
    args: [emailHash],
  });
  if (suppressed.rows.length > 0) return { kind: 'suppressed' };

  /* 2. ¿Ya existe? */
  const existing = await db.execute({
    sql: 'SELECT public_id, status, lang FROM subscribers WHERE email = ?',
    args: [email],
  });
  const row = existing.rows[0];

  if (row) {
    const status = String(row['status']);
    /* Ya confirmada: NO se degrada a pending. */
    if (status === 'confirmed') return { kind: 'already_confirmed' };

    /*
     * Pendiente: se reutiliza la fila y se RENUEVA el token. Así un alta
     * repetida no reenvía el mismo enlace caducado ni crea duplicados.
     */
    const token = randomToken(32);
    const expires = expiryIso(nowMs);
    await db.execute({
      sql: `UPDATE subscribers
               SET confirm_token_hash = ?, confirm_expires_at = ?, lang = ?
             WHERE public_id = ? AND status = 'pending'`,
      args: [sha256(token), expires, params.lang, String(row['public_id'])],
    });
    return {
      kind: 'pending',
      confirmToken: token,
      publicId: String(row['public_id']),
      lang: params.lang,
    };
  }

  /* 3. Alta nueva. */
  const id = newPublicId();
  const token = randomToken(32);
  const rawUnsub = deriveUnsubToken(id);

  await db.execute({
    sql: `INSERT INTO subscribers
            (public_id, email, email_hash, lang, status, consent_age_confirmed,
             confirm_token_hash, confirm_expires_at, unsub_token_hash, unsub_key_id, created_at)
          VALUES (?, ?, ?, ?, 'pending', 1, ?, ?, ?, 'v1', ?)`,
    args: [
      id,
      email,
      emailHash,
      params.lang,
      sha256(token),
      expiryIso(nowMs),
      unsubTokenHash(rawUnsub),
      new Date(nowMs).toISOString(),
    ],
  });

  return { kind: 'pending', confirmToken: token, publicId: id, lang: params.lang };
}

export function expiryIso(nowMs: number, hours = CONFIRM_TTL_HOURS): string {
  return new Date(nowMs + hours * 3600 * 1000).toISOString();
}

/* ── Confirmación ────────────────────────────────────────────────────────── */

export type ConfirmOutcome = 'confirmed' | 'already_confirmed' | 'expired' | 'invalid';

/**
 * Confirma un alta.
 *
 * La transición es ATÓMICA: un solo UPDATE con todas las condiciones. Dos POST
 * simultáneos con el mismo token: solo uno afecta a una fila; el otro recibe
 * `already_confirmed`. Nunca se confirma dos veces.
 */
export async function confirmSubscription(
  token: string,
  deps: SubscribeDeps,
): Promise<ConfirmOutcome> {
  const db = deps.db;
  const nowIso = new Date(deps.nowMs ?? Date.now()).toISOString();
  const hash = sha256(token);

  const before = await db.execute({
    sql: 'SELECT status, confirm_expires_at FROM subscribers WHERE confirm_token_hash = ?',
    args: [hash],
  });
  const found = before.rows[0];

  if (!found) {
    /* El token ya no existe: o se usó (confirmado) o nunca fue válido. */
    const confirmed = await db.execute({
      sql: 'SELECT 1 AS hit FROM subscribers WHERE confirm_token_hash IS NULL AND status = ?',
      args: ['confirmed'],
    });
    void confirmed;
    return 'invalid';
  }

  if (String(found['status']) === 'confirmed') return 'already_confirmed';

  const expiresAt = String(found['confirm_expires_at'] ?? '');
  /* Caducidad real: contra la hora, aunque la purga no haya corrido. */
  if (!expiresAt || expiresAt <= nowIso) return 'expired';

  const res = await db.execute({
    sql: `UPDATE subscribers
             SET status = 'confirmed',
                 confirmed_at = ?,
                 confirm_token_hash = NULL,
                 confirm_expires_at = NULL
           WHERE confirm_token_hash = ?
             AND status = 'pending'
             AND confirm_expires_at > ?`,
    args: [nowIso, hash, nowIso],
  });

  return (res.rowsAffected ?? 0) > 0 ? 'confirmed' : 'already_confirmed';
}

/* ── Baja ────────────────────────────────────────────────────────────────── */

export type UnsubscribeOutcome = 'unsubscribed' | 'already_absent' | 'invalid';

/**
 * Baja por token derivado.
 *
 * TRANSACCIONAL en lo posible dentro de libsql: se inserta la supresión y se
 * borra la fila. Si el proceso muriera entre ambos, la supresión ya está
 * puesta, que es el estado seguro (no se vuelve a escribir a esa persona).
 * Se hace en este orden a propósito.
 */
export async function unsubscribeByToken(
  token: string,
  deps: SubscribeDeps,
  reason: 'unsubscribe' = 'unsubscribe',
): Promise<UnsubscribeOutcome> {
  const db = deps.db;
  const hash = unsubTokenHash(token);

  const found = await db.execute({
    sql: 'SELECT public_id, email_hash FROM subscribers WHERE unsub_token_hash = ?',
    args: [hash],
  });
  const row = found.rows[0];
  if (!row) return 'already_absent';

  /* 1. Supresión primero: si algo falla después, ya no se le escribirá. */
  await db.execute({
    sql: `INSERT INTO suppressions (email_hash, reason, created_at)
          VALUES (?, ?, ?)
          ON CONFLICT (email_hash) DO NOTHING`,
    args: [String(row['email_hash']), reason, new Date().toISOString()],
  });

  /* 2. Fuera la fila: el correo en claro desaparece. */
  await db.execute({
    sql: 'DELETE FROM subscribers WHERE public_id = ?',
    args: [String(row['public_id'])],
  });

  return 'unsubscribed';
}

/** Supresión por correo (rebotes y quejas del webhook). */
export async function suppressEmail(
  db: Db,
  email: string,
  /* 'unsubscribe' lo usa el webhook cuando Brevo avisa de una baja nativa
     desde el cliente de correo. */
  reason: 'hard_bounce' | 'complaint' | 'manual' | 'unsubscribe',
  nowMs: number = Date.now(),
): Promise<{ suppressed: boolean; removedSubscriber: boolean }> {
  const emailHash = sha256(email.trim().toLowerCase());
  let removed = false;

  const row = await db.execute({
    sql: 'SELECT public_id FROM subscribers WHERE email_hash = ?',
    args: [emailHash],
  });
  if (row.rows.length > 0) {
    await db.execute({
      sql: 'DELETE FROM subscribers WHERE email_hash = ?',
      args: [emailHash],
    });
    removed = true;
  }

  await db.execute({
    sql: `INSERT INTO suppressions (email_hash, reason, created_at)
          VALUES (?, ?, ?)
          ON CONFLICT (email_hash) DO NOTHING`,
    args: [emailHash, reason, new Date(nowMs).toISOString()],
  });

  return { suppressed: true, removedSubscriber: removed };
}

/* ── Enlace de baja reconstruible ────────────────────────────────────────── */

/**
 * Reconstruye el enlace de baja de un suscriptor a partir de su `public_id`.
 * Es la razón por la que el token no se guarda en claro: en cualquier campaña
 * futura se vuelve a derivar.
 */
export function unsubscribeUrl(publicIdValue: string, siteUrl: string, lang: 'ca' | 'es'): string {
  const token = deriveUnsubToken(publicIdValue);
  const base = siteUrl.replace(/\/+$/, '');
  return `${base}/api/unsubscribe?token=${encodeURIComponent(token)}&lang=${lang}`;
}
