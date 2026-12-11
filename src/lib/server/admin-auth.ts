/**
 * admin-auth.ts — sesiones del panel.
 *
 * TRES DEFENSAS, Y NINGUNA ES OPCIONAL
 *  1. CONTRASEÑA: hash `scrypt` con sal por usuario. Nunca se compara la
 *     contraseña en claro; se compara el hash derivado con `timingSafeEqual`.
 *  2. SESIÓN: cookie HttpOnly + Secure + SameSite=Strict. `HttpOnly` evita que
 *     un XSS lea el token; `SameSite=Strict` evita que un formulario de otro
 *     sitio la use; `Secure` evita que viaje por http.
 *  3. CSRF: token por sesión, enviado en el CUERPO (no en la URL, que acaba en
 *     logs y en el historial) y comparado en tiempo constante.
 *
 * ORIGIN ESTRICTO además de todo lo anterior: aunque la cookie viajara, una
 * petición desde otro origen no se procesa.
 */
import { randomBytes, scrypt, timingSafeEqual, createHmac } from 'node:crypto';
import { promisify } from 'node:util';
import type { Db } from './db';

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

/**
 * Cookie del token CSRF. Va aparte de la de sesión y NO es legible por
 * JavaScript (`HttpOnly`): solo `admin.astro`, que se renderiza en el
 * servidor, la lee para pintar el campo oculto del formulario.
 */
export const CSRF_COOKIE = 'admin_csrf';

export const SESSION_COOKIE = 'ccv_admin';
/** 12 horas: un día de trabajo, no una sesión eterna. */
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

/** Parámetros de scrypt. N=16384 es el mínimo razonable hoy. */
const SCRYPT = { N: 16_384, r: 8, p: 1, keylen: 64 } as const;

/**
 * Hash de contraseña en formato `scrypt$N$r$p$sal$hash`.
 * El formato viaja con el hash: subir los parámetros no invalida los hashes
 * antiguos, porque cada uno sabe con qué se generó.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64url')}$${derived.toString('base64url')}`;
}

/**
 * Verifica una contraseña contra un hash guardado.
 * Devuelve `false` ante cualquier anomalía: formato roto, parámetros raros,
 * hash de longitud distinta. Nunca lanza.
 */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;

  const [, nRaw, rRaw, pRaw, saltB64, hashB64] = parts as [
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  const N = Number(nRaw);
  const r = Number(rRaw);
  const p = Number(pRaw);
  if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p)) return false;

  const salt = Buffer.from(saltB64, 'base64url');
  const expected = Buffer.from(hashB64, 'base64url');
  if (salt.length === 0 || expected.length === 0) return false;

  try {
    const derived = await scryptAsync(password, salt, expected.length);
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/* ── Sesiones ─────────────────────────────────────────────────────────────── */

function secret(): string {
  const value = process.env['SESSION_HMAC_SECRET']?.trim();
  if (!value) throw new Error('Falta SESSION_HMAC_SECRET.');
  return value;
}

/**
 * Hash del identificador de sesión tal como se guarda en la base.
 *
 * Se exporta porque el logout necesita BORRAR la fila y la fila se indexa por
 * este hash. Duplicar el `createHmac` en otro archivo multiplicaría los sitios
 * donde se puede cambiar el algoritmo sin cambiar el otro.
 */
export function sessionIdHash(id: string): string {
  return createHmac('sha256', secret()).update(id).digest('hex');
}

/** Firma el identificador de sesión. El token de la cookie es `id.firma`. */
export function signSessionId(id: string): string {
  return createHmac('sha256', secret()).update(id, 'utf8').digest('base64url');
}

export interface SessionCookie {
  readonly name: string;
  readonly value: string;
  /**
   * Token CSRF en CLARO. Viaja solo al endpoint que crea la sesión, que lo
   * pone en una cookie HttpOnly aparte para que el panel pueda pintarlo en el
   * formulario. En la base solo entra su HMAC (`csrf_hash`): quien lea la base
   * no puede fabricar un formulario válido.
   */
  readonly csrfToken: string;
  /** Nombre de la cookie que transporta el token CSRF hasta el panel. */
  readonly csrfCookieName: string;
  readonly options: {
    readonly httpOnly: true;
    readonly secure: true;
    readonly sameSite: 'strict';
    readonly path: '/';
    readonly maxAge: number;
  };
}

/** Crea la cookie de sesión y guarda el hash del CSRF en la base. */
export async function createSession(db: Db, nowMs = Date.now()): Promise<SessionCookie> {
  const id = randomBytes(32).toString('base64url');
  const csrfToken = randomBytes(32).toString('base64url');
  const expiresAt = new Date(nowMs + SESSION_TTL_MS).toISOString();

  await db.execute({
    sql: 'INSERT INTO admin_sessions (id_hash, csrf_hash, created_at, expires_at) VALUES (?, ?, ?, ?)',
    args: [
      sessionIdHash(id),
      createHmac('sha256', secret()).update(csrfToken).digest('hex'),
      new Date(nowMs).toISOString(),
      expiresAt,
    ],
  });

  return {
    name: SESSION_COOKIE,
    csrfToken,
    csrfCookieName: CSRF_COOKIE,
    /* El token de la cookie = id + firma. La base guarda el HASH del id: si
       alguien lee la base, no puede fabricar una cookie válida. */
    value: `${id}.${signSessionId(id)}`,
    options: {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/',
      maxAge: SESSION_TTL_MS / 1000,
    },
  };
}

export type SessionResult = { readonly ok: true; readonly value: string } | { readonly ok: false };

interface CookieJar {
  get(name: string): { value: string } | undefined;
}

/**
 * Verifica la cookie de sesión contra la base.
 * Comprueba: formato, firma, existencia y caducidad REAL (no solo la que dice
 * la cookie, que la controla el cliente).
 */
export async function verifySession(
  cookies: CookieJar,
  db: Db,
  nowMs = Date.now(),
): Promise<SessionResult> {
  const cookie = cookies.get(SESSION_COOKIE);
  if (!cookie?.value) return { ok: false };

  const [id, signature] = cookie.value.split('.');
  if (!id || !signature) return { ok: false };

  try {
    const expected = signSessionId(id);
    if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return { ok: false };

    const res = await db.execute({
      sql: 'SELECT expires_at FROM admin_sessions WHERE id_hash = ?',
      args: [sessionIdHash(id)],
    });
    const expiresAt = res.rows[0]?.['expires_at'];
    if (!expiresAt) return { ok: false };
    if (new Date(String(expiresAt)).getTime() <= nowMs) return { ok: false };

    return { ok: true, value: cookie.value };
  } catch {
    return { ok: false };
  }
}

/**
 * CSRF: se compara el HASH del token recibido con el `csrf_hash` guardado.
 *
 * DOS ERRORES QUE ESTA FUNCIÓN NO COMETE (y que la primera versión sí cometía)
 *   · Comparar el hash del token consigo mismo: siempre `true`, es decir, cero
 *     protección. El hash esperado TIENE QUE VENIR DE LA BASE.
 *   · Comparar el token en claro con el hash guardado: siempre `false`, y el
 *     panel quedaría inutilizable.
 *
 * El token en claro no se guarda nunca: si alguien lee la base, obtiene hashes
 * de los que no puede recuperar el token.
 */
export async function verifyCsrf(db: Db, sessionValue: string, token: string): Promise<boolean> {
  const [id] = sessionValue.split('.');
  if (!id || !token) return false;

  const res = await db.execute({
    sql: 'SELECT csrf_hash FROM admin_sessions WHERE id_hash = ?',
    args: [sessionIdHash(id)],
  });
  const stored = res.rows[0]?.['csrf_hash'];
  if (typeof stored !== 'string' || stored.length === 0) return false;

  const provided = createHmac('sha256', secret()).update(token).digest('hex');
  if (provided.length !== stored.length) return false;

  return timingSafeEqual(Buffer.from(provided, 'utf8'), Buffer.from(stored, 'utf8'));
}

/**
 * Origen estricto: la petición debe venir del mismo sitio.
 *
 * Se comprueba `Origin` y, si no viene, `Referer`. Sin ninguno de los dos se
 * RECHAZA: es lo que hacen los navegadores en una petición legítima, así que
 * su ausencia indica que no viene de un navegador.
 */
export function originAllowed(request: Request, expectedOrigin?: string): boolean {
  const expected = expectedOrigin ?? process.env['SITE_URL'] ?? '';
  if (!expected) return false;

  const origin = request.headers.get('origin');
  if (origin) return origin === expected;

  const referer = request.headers.get('referer');
  if (referer) return referer.startsWith(`${expected}/`) || referer === expected;

  return false;
}
