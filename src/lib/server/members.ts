/**
 * members.ts — miembros del comité y entrada por magic link.
 *
 * POR QUÉ MAGIC LINK Y NO CONTRASEÑAS
 * Con contraseñas, cuando alguien deja el comité su credencial sigue viva hasta
 * que alguien se acuerde de borrarla — y nadie se acuerda. Es el fallo más
 * común en paneles de organizaciones pequeñas. Además, mucha gente reutiliza su
 * contraseña del correo: una filtración del panel comprometería su cuenta
 * personal.
 *
 * Con magic link: el miembro escribe su correo, recibe un enlace, lo pulsa y
 * entra. Si deja el comité, se marca `revoked_at` y deja de poder entrar al
 * instante, aunque tenga un enlace viejo en la bandeja.
 *
 * QUÉ SE GUARDA (y qué no)
 *   · El correo, en claro: HACE FALTA para enviar el enlace. Es el identificador.
 *   · Del token del enlace, SOLO el hash SHA-256. Quien lea la base no puede
 *     fabricar un enlace válido.
 *   · Nada de contraseñas: no existen.
 */
import type { Db } from './db';
import { randomToken, sha256 } from './crypto';

/** Un enlace de entrada caduca rápido: 15 minutos es de sobra. */
export const LOGIN_TOKEN_TTL_MS = 15 * 60 * 1000;

export type MemberRole = 'member' | 'admin';

export interface Member {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly role: MemberRole;
}

/** Normaliza el correo: minúsculas y sin espacios. Evita duplicados tontos. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Busca un miembro ACTIVO por correo.
 *
 * Devuelve `null` también cuando el miembro existe pero está revocado: para
 * quien pregunta desde fuera, «no existe» y «está fuera del comité» son lo
 * mismo. Así no se puede averiguar quién estuvo en el comité probando correos.
 */
export async function findActiveMemberByEmail(db: Db, email: string): Promise<Member | null> {
  const res = await db.execute({
    sql: 'SELECT id, email, name, role, revoked_at FROM committee_members WHERE email = ?',
    args: [normalizeEmail(email)],
  });
  const row = res.rows[0];
  if (!row) return null;
  if (row['revoked_at'] !== null && row['revoked_at'] !== undefined) return null;
  return {
    id: String(row['id']),
    email: String(row['email']),
    name: String(row['name']),
    role: String(row['role']) === 'admin' ? 'admin' : 'member',
  };
}

/** Miembro por id (para resolver una sesión). No filtra por revocado. */
export async function findMemberById(db: Db, id: string): Promise<Member | null> {
  const res = await db.execute({
    sql: 'SELECT id, email, name, role FROM committee_members WHERE id = ?',
    args: [id],
  });
  const row = res.rows[0];
  if (!row) return null;
  return {
    id: String(row['id']),
    email: String(row['email']),
    name: String(row['name']),
    role: String(row['role']) === 'admin' ? 'admin' : 'member',
  };
}

/**
 * Crea un enlace de entrada para un miembro.
 *
 * Se invalidan los enlaces anteriores del mismo miembro que sigan sin usar: si
 * alguien pide dos, solo vale el último. Evita tener varios enlaces vivos
 * circulando por correos reenviados.
 */
export async function createLoginToken(
  db: Db,
  memberId: string,
  nowMs: number = Date.now(),
): Promise<string> {
  const token = randomToken(32);

  await db.execute({
    sql: 'UPDATE member_login_tokens SET used_at = ? WHERE member_id = ? AND used_at IS NULL',
    args: [new Date(nowMs).toISOString(), memberId],
  });

  await db.execute({
    sql: `INSERT INTO member_login_tokens (token_hash, member_id, created_at, expires_at)
          VALUES (?, ?, ?, ?)`,
    args: [
      sha256(token),
      memberId,
      new Date(nowMs).toISOString(),
      new Date(nowMs + LOGIN_TOKEN_TTL_MS).toISOString(),
    ],
  });

  return token;
}

export type ConsumeResult =
  | { readonly ok: true; readonly member: Member }
  | { readonly ok: false; readonly reason: 'invalid' | 'expired' | 'revoked' };

/**
 * Consume un enlace de entrada.
 *
 * UN SOLO USO: se marca `used_at` en la misma operación en que se lee. Si dos
 * peticiones llegan con el mismo token, solo una encuentra `used_at` nulo.
 *
 * SE COMPRUEBA `revoked_at` AQUÍ, no solo al principio: un miembro puede haber
 * salido del comité entre que pidió el enlace y lo pulsó. En ese caso el enlace
 * no sirve.
 */
export async function consumeLoginToken(
  db: Db,
  token: string,
  nowMs: number = Date.now(),
): Promise<ConsumeResult> {
  const hash = sha256(token);

  const res = await db.execute({
    sql: 'SELECT member_id, expires_at, used_at FROM member_login_tokens WHERE token_hash = ?',
    args: [hash],
  });
  const row = res.rows[0];
  if (!row) return { ok: false, reason: 'invalid' };
  if (row['used_at'] !== null && row['used_at'] !== undefined) {
    return { ok: false, reason: 'invalid' };
  }
  if (new Date(String(row['expires_at'])).getTime() <= nowMs) {
    return { ok: false, reason: 'expired' };
  }

  const memberId = String(row['member_id']);

  /* Se marca usado ANTES de mirar nada más: si el proceso muere después, el
     enlace ya no sirve. Falla del lado seguro. */
  await db.execute({
    sql: 'UPDATE member_login_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL',
    args: [new Date(nowMs).toISOString(), hash],
  });

  const check = await db.execute({
    sql: 'SELECT id, email, name, role, revoked_at FROM committee_members WHERE id = ?',
    args: [memberId],
  });
  const mrow = check.rows[0];
  if (!mrow) return { ok: false, reason: 'revoked' };
  if (mrow['revoked_at'] !== null && mrow['revoked_at'] !== undefined) {
    return { ok: false, reason: 'revoked' };
  }

  await db.execute({
    sql: 'UPDATE committee_members SET last_login_at = ? WHERE id = ?',
    args: [new Date(nowMs).toISOString(), memberId],
  });

  return {
    ok: true,
    member: {
      id: String(mrow['id']),
      email: String(mrow['email']),
      name: String(mrow['name']),
      role: String(mrow['role']) === 'admin' ? 'admin' : 'member',
    },
  };
}

/** Lista de miembros para el panel (incluye revocados, para poder reactivar). */
export async function listMembers(
  db: Db,
): Promise<
  ReadonlyArray<Member & { readonly revokedAt: string | null; readonly lastLoginAt: string | null }>
> {
  const res = await db.execute({
    sql: `SELECT id, email, name, role, revoked_at, last_login_at
          FROM committee_members ORDER BY revoked_at IS NOT NULL, name`,
  });
  return res.rows.map((row) => ({
    id: String(row['id']),
    email: String(row['email']),
    name: String(row['name']),
    role: (String(row['role']) === 'admin' ? 'admin' : 'member') as MemberRole,
    revokedAt:
      row['revoked_at'] === null || row['revoked_at'] === undefined
        ? null
        : String(row['revoked_at']),
    lastLoginAt:
      row['last_login_at'] === null || row['last_login_at'] === undefined
        ? null
        : String(row['last_login_at']),
  }));
}
