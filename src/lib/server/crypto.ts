/**
 * src/lib/server/crypto.ts — primitivas criptográficas de la CEFA.
 *
 * Todo lo delicado del backend pasa por aquí: tokens de confirmación, enlaces
 * de baja reconstruibles, firmas de sesión y previsualización, callbacks de
 * Telegram y el hash de la contraseña de administración.
 *
 * PRINCIPIO: los tokens en claro existen el tiempo mínimo imprescindible.
 * En la base solo entra su SHA-256 (o HMAC). Si alguien lee la base, no puede
 * confirmar altas, darse de baja por nadie ni entrar al panel.
 *
 * Nada de este archivo hace red: son funciones puras sobre `node:crypto`, con
 * la única excepción de la lectura de secretos de entorno.
 */
import {
  createHash,
  createHmac,
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
  type ScryptOptions,
} from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb) as (
  password: string | Buffer,
  salt: string | Buffer,
  keylen: number,
  options: ScryptOptions,
) => Promise<Buffer>;

/* ── Secretos de entorno ─────────────────────────────────────────────────── */

export class MissingSecretError extends Error {
  override readonly name = 'MissingSecretError';
}

/**
 * Lee un secreto obligatorio. Falla con un mensaje que nombra la variable,
 * nunca con su valor. Se llama en tiempo de ejecución, no al importar.
 */
export function secret(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new MissingSecretError(`Falta el secreto ${name}.`);
  if (value.length < 16) {
    throw new MissingSecretError(`${name} es demasiado corto (mínimo 16 caracteres).`);
  }
  return value;
}

/* ── Aleatoriedad ────────────────────────────────────────────────────────── */

/** 32 bytes de CSPRNG. Es lo que pide el contrato para confirmar un alta. */
export function randomToken(bytes = 32): string {
  if (bytes < 16) throw new RangeError('randomToken: mínimo 16 bytes.');
  return randomBytes(bytes).toString('base64url');
}

/**
 * Identificador público de suscriptor: aleatorio, sin significado y sin
 * relación con el correo. Se usa en enlaces de baja y en las claves de envío.
 */
export function publicId(): string {
  return `s_${randomBytes(12).toString('base64url')}`;
}

/* ── Hash y HMAC ─────────────────────────────────────────────────────────── */

export function sha256(input: string | Uint8Array): string {
  return createHash('sha256').update(input).digest('hex');
}

export function hmacSha256(key: string, message: string): string {
  return createHmac('sha256', key).update(message, 'utf8').digest('hex');
}

/**
 * Comparación de tiempo constante.
 *
 * OJO CON LA TRAMPA CLÁSICA: `timingSafeEqual` LANZA si las longitudes
 * difieren, y ese throw es en sí una fuga (revela la longitud del secreto).
 * Aquí se compara por hash de longitud fija, así que siempre son iguales y
 * nunca se lanza.
 */
export function safeEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a, 'utf8').digest();
  const hb = createHash('sha256').update(b, 'utf8').digest();
  return timingSafeEqual(ha, hb);
}

/* ── Token de baja reconstruible ─────────────────────────────────────────── */

/**
 * Enlace de baja sin guardar el token.
 *
 * Un token aleatorio por suscriptor obligaría a almacenarlo en claro (o a
 * perderlo) para poder incluirlo en cada campaña futura. En su lugar se
 * DERIVA de un secreto del servidor y del `public_id`:
 *
 *     raw = base64url(HMAC-SHA256(TOKEN_HMAC_SECRET, "unsub:v1:" + public_id))
 *
 * En la base solo entra SHA-256(raw). Con el secreto del servidor, el enlace
 * se reconstruye en cualquier momento; sin él, no.
 */
export const UNSUB_KEY_ID = 'v1';

export function deriveUnsubToken(publicIdValue: string, key = secret('TOKEN_HMAC_SECRET')): string {
  return createHmac('sha256', key)
    .update(`unsub:${UNSUB_KEY_ID}:${publicIdValue}`, 'utf8')
    .digest('base64url');
}

export function unsubTokenHash(rawToken: string): string {
  return sha256(rawToken);
}

/**
 * Verifica el token que llega de un enlace de baja.
 * Devuelve el `public_id` si coincide; `null` si no.
 *
 * CÓMO SE EVITA RECORRER LA TABLA ENTERA
 * El token no lleva el `public_id` dentro, así que hay que comparar contra el
 * hash guardado. Con un máximo de 100 suscriptores, una consulta por hash es
 * perfectamente aceptable (índice único). Si algún día son decenas de miles,
 * se cambia el formato del token para incluir el id y se sube a `v2`, sin
 * invalidar los enlaces vigentes.
 */
export function verifyUnsubToken(rawToken: string, storedHash: string): boolean {
  return safeEqual(unsubTokenHash(rawToken), storedHash);
}

/**
 * ROTACIÓN DE CLAVES SIN ROMPER ENLACES VIGENTES
 *
 * Cada fila guarda `unsub_key_id`. Para rotar:
 *   1. Se despliega el código con el secreto nuevo disponible en
 *      `TOKEN_HMAC_SECRET_V2` (o el que toque).
 *   2. Los enlaces ya enviados se siguen verificando con el secreto de su
 *      `key_id` mientras esos envíos puedan estar vivos.
 *   3. Pasada la ventana de gracia se re-derivan los hashes y se sube el
 *      `key_id` de las filas.
 * Lo que NUNCA se hace es borrar el secreto antiguo de golpe: eso convertiría
 * cada enlace de baja pendiente en un 404 y un incumplimiento del derecho de
 * oposición.
 */

/* ── Firma de sesiones y previsualizaciones ──────────────────────────────── */

export interface SignedPayload {
  readonly exp: number;
}

const b64 = (s: string): string => Buffer.from(s, 'utf8').toString('base64url');
const unb64 = (s: string): string => Buffer.from(s, 'base64url').toString('utf8');

/**
 * Firma `{exp}` (segundos Unix) en formato `payload.firma`.
 * No lleva datos personales dentro: solo el identificador de lo firmado.
 */
export function signPayload(
  payload: SignedPayload,
  keyName: 'SESSION_HMAC_SECRET' | 'TOKEN_HMAC_SECRET' = 'SESSION_HMAC_SECRET',
): string {
  const body = b64(JSON.stringify(payload));
  const sig = createHmac('sha256', secret(keyName)).update(body, 'utf8').digest('base64url');
  return `${body}.${sig}`;
}

export interface VerifyResult {
  readonly ok: boolean;
  readonly reason?: 'malformed' | 'bad_signature' | 'expired';
  readonly payload?: SignedPayload;
}

/** Verifica firma y caducidad. Nunca lanza: el resultado es un valor. */
export function verifyPayload(
  token: string,
  nowMs: number = Date.now(),
  keyName: 'SESSION_HMAC_SECRET' | 'TOKEN_HMAC_SECRET' = 'SESSION_HMAC_SECRET',
): VerifyResult {
  const parts = token.split('.');
  if (parts.length !== 2) return { ok: false, reason: 'malformed' };
  const [body, sig] = parts as [string, string];

  const expected = createHmac('sha256', secret(keyName)).update(body, 'utf8').digest('base64url');
  if (!safeEqual(sig, expected)) return { ok: false, reason: 'bad_signature' };

  let parsed: SignedPayload;
  try {
    parsed = JSON.parse(unb64(body)) as SignedPayload;
  } catch {
    return { ok: false, reason: 'malformed' };
  }
  if (typeof parsed.exp !== 'number') return { ok: false, reason: 'malformed' };
  if (parsed.exp * 1000 <= nowMs) return { ok: false, reason: 'expired', payload: parsed };

  return { ok: true, payload: parsed };
}

/* ── Contraseña de administración ────────────────────────────────────────── */

/** Parámetros de scrypt. N=16384 es el coste que recomienda OWASP para 2024+. */
export const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, keylen: 32 } as const;

/**
 * Formato almacenado: `scrypt$N$r$p$salt_b64$hash_b64`.
 * Se auto-describe, así que subir el coste no requiere migración: las
 * contraseñas se re-hashean al siguiente inicio de sesión correcto.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, SCRYPT_PARAMS.keylen, {
    N: SCRYPT_PARAMS.N,
    r: SCRYPT_PARAMS.r,
    p: SCRYPT_PARAMS.p,
  });
  return [
    'scrypt',
    SCRYPT_PARAMS.N,
    SCRYPT_PARAMS.r,
    SCRYPT_PARAMS.p,
    salt.toString('base64'),
    derived.toString('base64'),
  ].join('$');
}

/** Compara contraseña y hash almacenado en tiempo constante. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, nStr, rStr, pStr, saltB64, hashB64] = parts as [
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  const N = Number(nStr);
  const r = Number(rStr);
  const p = Number(pStr);
  if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p)) return false;

  const salt = Buffer.from(saltB64, 'base64');
  const expected = Buffer.from(hashB64, 'base64');
  const derived = await scrypt(password, salt, expected.length, { N, r, p });

  /* Ambas partes de la comparación tienen la MISMA longitud por construcción
     (se deriva con keylen = expected.length), así que timingSafeEqual no
     lanza y la comparación es de tiempo constante. */
  return timingSafeEqual(derived, expected);
}

/* ── Telegram ────────────────────────────────────────────────────────────── */

/** Límite real de Telegram para `callback_data`. */
export const TELEGRAM_CALLBACK_MAX_BYTES = 64;

/**
 * callback_data = `<acción>:<id>:<payload>`.
 *
 * Debe caber en 64 BYTES UTF-8 (no caracteres): el límite de Telegram es de
 * bytes y el Admin se niega a enviar un botón que Telegram rechazaría.
 */
export function telegramCallbackData(action: string, draftId: number, payload: string): string {
  const data = `${action}:${draftId}:${payload}`;
  const bytes = Buffer.byteLength(data, 'utf8');
  if (bytes > TELEGRAM_CALLBACK_MAX_BYTES) {
    throw new RangeError(
      `callback_data de ${bytes} bytes supera el límite de ${TELEGRAM_CALLBACK_MAX_BYTES}.`,
    );
  }
  return data;
}

/** Cuenta bytes UTF-8 (helper para tests y para el Admin). */
export function byteLength(value: string): number {
  return Buffer.byteLength(value, 'utf8');
}
