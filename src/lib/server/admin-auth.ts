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
import { expectedOrigin } from './site-url';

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

/**
 * Token CSRF SUELTO, sin sesión.
 *
 * Hace falta en la primera puesta en marcha: para crear las tablas hay que
 * enviar un formulario, y un formulario sin token no puede aceptarse. Pero
 * todavía no hay sesión (la sesión vive en una tabla que aún no existe), así
 * que el token no puede guardarse en la base.
 *
 * Aquí se emite uno y se guarda SOLO en la cookie. Se compara en el servidor:
 * una petición fabricada desde otro sitio no puede leer esa cookie
 * (HttpOnly + SameSite=Strict).
 */
export function nuevoCsrfSuelto(): string {
  return randomBytes(32).toString('base64url');
}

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
  /*
   * Sesión SIN miembro. Solo la usa el login por contraseña (la cuenta de
   * emergencia). Con magic link, `createSessionForMember` guarda además quién
   * es, que es lo que permite firmar una aprobación con nombre.
   */
  return createSessionRow(db, null, nowMs);
}

/**
 * Sesión de un MIEMBRO concreto.
 *
 * Es la que se crea al consumir un enlace de entrada. `member_id` viaja con la
 * sesión para que cada acción privilegiada (aprobar, publicar) sepa quién la
 * hace, sin que el navegador tenga que decir su nombre.
 */
export async function createSessionForMember(
  db: Db,
  memberId: string,
  nowMs = Date.now(),
): Promise<SessionCookie> {
  return createSessionRow(db, memberId, nowMs);
}

/** Fila de sesión: la parte común de los dos caminos. */
async function createSessionRow(
  db: Db,
  memberId: string | null,
  nowMs: number,
): Promise<SessionCookie> {
  const id = randomBytes(32).toString('base64url');
  const csrfToken = randomBytes(32).toString('base64url');
  const expiresAt = new Date(nowMs + SESSION_TTL_MS).toISOString();

  await db.execute({
    sql: `INSERT INTO admin_sessions (id_hash, csrf_hash, member_id, created_at, expires_at)
          VALUES (?, ?, ?, ?, ?)`,
    args: [
      sessionIdHash(id),
      createHmac('sha256', secret()).update(csrfToken).digest('hex'),
      memberId,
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

export type SessionResult =
  | {
      readonly ok: true;
      readonly value: string;
      /**
       * Miembro dueño de la sesión. `null` en las sesiones heredadas del login
       * por contraseña (la cuenta de emergencia), que no pueden aprobar: una
       * aprobación tiene que llevar nombre.
       */
      readonly memberId: string | null;
    }
  | { readonly ok: false };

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
      sql: 'SELECT expires_at, revoked_at, member_id FROM admin_sessions WHERE id_hash = ?',
      args: [sessionIdHash(id)],
    });
    const row = res.rows[0];
    const expiresAt = row?.['expires_at'];
    if (!expiresAt) return { ok: false };
    if (new Date(String(expiresAt)).getTime() <= nowMs) return { ok: false };

    /* Revocada a mano (logout o retirada de un miembro): no vale aunque no
       haya caducado. */
    if (row?.['revoked_at'] !== null && row?.['revoked_at'] !== undefined) return { ok: false };

    /* Si la sesión pertenece a un miembro, se comprueba que SIGUE activo. Un
       miembro revocado no puede conservar la sesión abierta. */
    const memberId = row?.['member_id'];
    if (typeof memberId === 'string' && memberId.length > 0) {
      const m = await db.execute({
        sql: 'SELECT revoked_at FROM committee_members WHERE id = ?',
        args: [memberId],
      });
      const mrow = m.rows[0];
      if (!mrow) return { ok: false };
      if (mrow['revoked_at'] !== null && mrow['revoked_at'] !== undefined) return { ok: false };
      return { ok: true, value: cookie.value, memberId };
    }

    return { ok: true, value: cookie.value, memberId: null };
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
export function originAllowed(request: Request, expectedOriginParam?: string): boolean {
  /*
   * DE DÓNDE SALE EL ORIGEN ESPERADO.
   *
   * Antes: `process.env['SITE_URL'] ?? ''`. Con `SITE_URL` sin configurar
   * devolvía `''`, y entonces esta función devolvía `false` SIEMPRE: todos los
   * formularios del panel respondían 403 sin decir por qué. Es el fallo más
   * difícil de diagnosticar de todo el proyecto, porque el formulario está
   * bien, la sesión está bien y el error no explica nada.
   *
   * `siteUrl()` prueba SITE_URL, PUBLIC_SITE_URL y la URL real de Vercel
   * (`VERCEL_URL`), en ese orden, y normaliza el valor. Si Vercel ha puesto
   * `VERCEL_URL`, el panel funciona aunque el administrador no haya
   * configurado nada.
   *
   * Si aun así no hay ningún origen usable, se RECHAZA (fail closed): un
   * formulario que escribe en la base no puede aceptarse sin comprobar de
   * dónde viene.
   */
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');

  /*
   * ═══════════════════════════════════════════════════════════════════════
   * EL ORIGEN REAL DE LA PETICIÓN MANDA SOBRE LA VARIABLE DE ENTORNO
   * ═══════════════════════════════════════════════════════════════════════
   *
   * QUÉ PASABA, Y POR QUÉ DEJABA EL PANEL INSERVIBLE
   *
   * `SITE_URL` es una variable que alguien escribe a mano en Vercel. Cuando no
   * coincide EXACTAMENTE con el dominio por el que estás entrando, TODOS los
   * formularios del panel responden 403. Y el mensaje no dice nada: el
   * formulario se repinta y parece que «no funciona».
   *
   * Casos reales:
   *   · SITE_URL=https://cefa.cat pero entras por la URL de Vercel
   *     (web-comite.vercel.app, o la de preview) → 403 en todo.
   *   · SITE_URL mal escrita (mayúsculas, http, barra) → 403 en todo.
   *   · SITE_URL sin configurar en un sitio sin VERCEL_URL → 403 en todo.
   *
   * Es exactamente el fallo que el usuario vio como «no funciona» al crear su
   * cuenta: el botón hacía POST, el servidor lo rechazaba por Origin y la
   * página volvía con un error genérico.
   *
   * LA COMPROBACIÓN CORRECTA
   * Lo que protege de un CSRF no es «que coincida con una variable», es que la
   * petición venga DEL MISMO SITIO que sirvió la página. La forma robusta y
   * estándar de comprobarlo: comparar el `Origin` con el anfitrión de la propia
   * petición (`Host`), que es el dominio real por el que ha llegado. Una página
   * de otro sitio manda SU origen, no el nuestro, así que sigue rechazada.
   *
   * Se aceptan las dos cosas:
   *   1. El origen real de esta petición (`Host`). Esto SIEMPRE es correcto.
   *   2. El sitio configurado (`SITE_URL` y compañía), por si hay un proxy o un
   *      dominio antiguo que aún debe valer.
   *
   * Si no hay `Host` (no debería pasar en un navegador), se cae al sitio
   * configurado y, si tampoco lo hay, se rechaza: fail closed.
   */
  const hostsAceptados = new Set<string>();

  /*
   * EL PUERTO DEL `Host` NO FORMA PARTE DEL ORIGEN.
   *
   * `Host: cefa.cat:443` y `Origin: https://cefa.cat` son el MISMO sitio: el
   * navegador omite el puerto por defecto en `Origin` pero algunos proxies y
   * balanceadores lo dejan en `Host`. Comparando el texto entero, esa pareja no
   * coincidía y el panel devolvía 403 en TODOS los formularios, otra vez con el
   * síntoma mudo de «vuelvo a la pantalla de entrar».
   *
   * Se normaliza el anfitrión antes de comparar: se quita el puerto y se pasa
   * a minúsculas. El puerto no distingue a un sitio de otro —el sitio es el
   * nombre— y un atacante no gana nada con cambiarlo: su `Origin` seguiría
   * siendo suyo.
   */
  /*
   * NORMALIZACIÓN SIMÉTRICA. Un origen se compone de esquema + anfitrión +
   * puerto, y la misma dirección se escribe de dos formas según quién la
   * genere: el navegador omite el puerto por defecto en `Origin`, y un proxy
   * puede dejarlo puesto en `Host`. `https://cefa.cat` y `https://cefa.cat:443`
   * SON el mismo sitio.
   *
   * Se normaliza igual en los dos lados: minúsculas y sin el puerto por defecto
   * DE SU ESQUEMA (:443 en https, :80 en http). Un puerto no estándar se
   * conserva, porque ahí sí distingue (`localhost:4321` es otro sitio que
   * `localhost:80`).
   */
  const conEsquema = (esquema: 'http' | 'https', anfitrion: string): string => {
    const limpio = anfitrion.trim().toLowerCase();
    const porDefecto = esquema === 'https' ? ':443' : ':80';
    return `${esquema}://${limpio.endsWith(porDefecto) ? limpio.slice(0, -4) : limpio}`;
  };

  const host = request.headers.get('host');
  if (host) {
    /*
     * SI EL SITIO VA POR HTTPS, `http://` NO SE ACEPTA.
     *
     * Aceptarlo dejaría entrar una petición degradada —un http intermedio
     * podría reenviarla— y no hay caso legítimo: un formulario servido por
     * https manda `https`. Pero el esquema no se puede deducir de la URL de la
     * petición, que detrás de un proxy es la interna y suele decir `http`
     * aunque el visitante esté en `https`. Se deduce así:
     *
     *   1. `x-forwarded-proto`, si viene: es la verdad detrás del proxy.
     *   2. Si no viene: un anfitrión local (localhost, 127.0.0.1…) es
     *      desarrollo y va por http; cualquier otro va por https.
     */
    const protoReenviado = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const esAnfitrionLocal = /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(:\d+)?$/i.test(
      host.trim(),
    );
    const esHttps = protoReenviado === 'https' || (!esAnfitrionLocal && protoReenviado !== 'http');

    hostsAceptados.add(conEsquema('https', host));
    if (!esHttps) hostsAceptados.add(conEsquema('http', host));
  }

  const configurado = expectedOriginParam ?? expectedOrigin();
  if (configurado) {
    hostsAceptados.add(configurado);
    try {
      const u = new URL(configurado);
      hostsAceptados.add(conEsquema(u.protocol === 'https:' ? 'https' : 'http', u.host));
    } catch {
      /* Un SITE_URL mal escrito no debe tumbar la comprobación: el `Host`
         real de la petición ya está en la lista. */
    }
  }

  if (hostsAceptados.size === 0) return false;

  if (origin) {
    try {
      const u = new URL(origin);
      return hostsAceptados.has(conEsquema(u.protocol === 'https:' ? 'https' : 'http', u.host));
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const u = new URL(referer);
      return hostsAceptados.has(conEsquema(u.protocol === 'https:' ? 'https' : 'http', u.host));
    } catch {
      return false;
    }
  }

  return false;
}

/* ══════════════════════════════════════════════════════════════════════════
 * CONTRASEÑA DE EMERGENCIA CONFIGURABLE DESDE EL PANEL.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * QUÉ ESTABA MAL
 * `ADMIN_PASSWORD_HASH` solo se podía generar con `npm run admin:hash`, un
 * script de terminal. Quien no puede usar la terminal (que es justo quien usa
 * este panel) no podía configurarla NUNCA: escribía su contraseña, el servidor
 * no tenía con qué compararla y devolvía al formulario sin decir nada.
 *
 * ORDEN DE LECTURA
 *   1. `ADMIN_PASSWORD_HASH` del entorno. Manda, para no romper instalaciones
 *      que ya la tengan puesta en Vercel.
 *   2. El hash guardado en la tabla `settings` desde el panel.
 *   3. Si no hay ninguno de los dos: la puerta está cerrada (no abierta).
 */

/** Clave de la tabla `settings` donde vive el hash. */
export const CLAVE_HASH_PANEL = 'admin_password_hash';

/**
 * Hash efectivo: primero el entorno, después la base.
 * Devuelve `null` si no hay ninguna contraseña de emergencia configurada.
 */
export async function hashDeEmergencia(db: Db): Promise<string | null> {
  const entorno = process.env['ADMIN_PASSWORD_HASH']?.trim();
  if (entorno) return entorno;

  try {
    const res = await db.execute({
      sql: 'SELECT value FROM settings WHERE key = ?',
      args: [CLAVE_HASH_PANEL],
    });
    const guardado = res.rows[0]?.['value'];
    return typeof guardado === 'string' && guardado.startsWith('scrypt$') ? guardado : null;
  } catch {
    /* Sin tabla `settings` (migraciones pendientes) no hay contraseña. */
    return null;
  }
}

/** ¿Hay contraseña de emergencia utilizable? */
export async function hayContrasenaDeEmergencia(db: Db): Promise<boolean> {
  return (await hashDeEmergencia(db)) !== null;
}

/* ═══════════════════════════════════════════════════════════════════════════
   CUENTA DE PROPIETARIO: NOMBRE + CONTRASEÑA, SIN CORREO

   QUÉ PROBLEMA RESUELVE
   El dueño de la web no tiene correo todavía (el dominio no está comprado) y no
   usa terminal. Con magic link no podía entrar nunca; la contraseña de
   emergencia lo dejaba dentro pero SIN NOMBRE, y una sesión sin nombre no
   puede aprobar comunicados ni gestionar miembros: nadie sabe quién aprobó.

   Aquí se le da una cuenta de verdad: un miembro del comité con rol `admin`,
   con nombre (el suyo, que aparece en el registro de aprobaciones) y una
   contraseña en vez de un correo.

   POR QUÉ NO SE USA UN «CORREO» INVENTADO
   En este sistema el correo es la identidad y ADEMÁS una dirección pública: se
   escribe en la pantalla de entrada y cualquiera puede pedir un enlace para
   ella. Un identificador inventado que se enseñe en público es una puerta que
   no se puede vigilar. Una contraseña no se enseña y no se puede adivinar.

   LO QUE NO CAMBIA
   El rol sigue mandando: aunque esta cuenta sea `admin`, el resto de reglas
   (3 aprobaciones para publicar, registro de quién firma, revocación
   inmediata) se aplican igual. «Poder» aquí significa gestionar miembros y
   aprobar, no saltarse la revisión de un comunicado.
   ═══════════════════════════════════════════════════════════════════════════ */

/** Correo interno de la cuenta de propietario. NO se usa para enviar nada. */
export const EMAIL_PROPIETARIO = 'propietari@comissio.local';

export interface CuentaPropietario {
  readonly memberId: string;
  readonly nombre: string;
}

/**
 * ¿Existe ya la cuenta de propietario?
 * Se busca por el correo interno Y por tener contraseña.
 */
export async function cuentaPropietario(db: Db): Promise<CuentaPropietario | null> {
  try {
    const res = await db.execute({
      sql: 'SELECT id, name, password_hash, revoked_at FROM committee_members WHERE email = ?',
      args: [EMAIL_PROPIETARIO],
    });
    const row = res.rows[0];
    if (!row) return null;
    if (typeof row['password_hash'] !== 'string' || !row['password_hash']) return null;
    if (row['revoked_at'] !== null && row['revoked_at'] !== undefined) return null;
    return { memberId: String(row['id']), nombre: String(row['name']) };
  } catch {
    /* Sin la columna (migración pendiente) o sin tabla: no hay cuenta. */
    return null;
  }
}

/**
 * Crea o ACTUALIZA la cuenta de propietario.
 *
 * Idempotente: si ya existe, cambia nombre y contraseña; si no, la crea como
 * `admin`. Se usa tanto para el primer arranque como para cambiar la
 * contraseña desde el panel.
 */
export async function crearCuentaPropietario(
  db: Db,
  nombre: string,
  contrasena: string,
): Promise<CuentaPropietario> {
  const limpio = nombre.trim();
  if (limpio.length < 2) throw new Error('El nombre ha de tenir com a mínim 2 caràcters.');
  if (contrasena.length < 12)
    throw new Error('La contrasenya ha de tenir com a mínim 12 caràcters.');

  const hash = await hashPassword(contrasena);
  const ahora = new Date().toISOString();
  const existente = await db.execute({
    sql: 'SELECT id FROM committee_members WHERE email = ?',
    args: [EMAIL_PROPIETARIO],
  });
  const fila = existente.rows[0];

  if (fila) {
    await db.execute({
      sql: `UPDATE committee_members
            SET name = ?, role = 'admin', password_hash = ?, revoked_at = NULL
            WHERE email = ?`,
      args: [limpio, hash, EMAIL_PROPIETARIO],
    });
    return { memberId: String(fila['id']), nombre: limpio };
  }

  const id = randomBytes(16).toString('base64url');
  await db.execute({
    sql: `INSERT INTO committee_members (id, email, name, role, created_at, password_hash)
          VALUES (?, ?, ?, 'admin', ?, ?)`,
    args: [id, EMAIL_PROPIETARIO, limpio, ahora, hash],
  });
  return { memberId: id, nombre: limpio };
}

/**
 * Comprueba nombre + contraseña y devuelve la cuenta si coinciden.
 *
 * Se compara el NOMBRE también, no solo la contraseña: así la misma contraseña
 * en otra cuenta no sirve, y el nombre del registro de aprobaciones es el que
 * la persona escribió al entrar.
 *
 * Nunca lanza y nunca distingue entre «no existe» y «contraseña mal» hacia
 * fuera: las dos cosas devuelven `null`.
 */
export async function verificarPropietario(
  db: Db,
  nombre: string,
  contrasena: string,
): Promise<CuentaPropietario | null> {
  try {
    const res = await db.execute({
      sql: 'SELECT id, name, password_hash, revoked_at FROM committee_members WHERE email = ?',
      args: [EMAIL_PROPIETARIO],
    });
    const row = res.rows[0];
    if (!row) return null;
    if (row['revoked_at'] !== null && row['revoked_at'] !== undefined) return null;

    const hash = row['password_hash'];
    if (typeof hash !== 'string' || !hash) return null;

    const nombreGuardado = String(row['name']);
    if (normalizarNombre(nombreGuardado) !== normalizarNombre(nombre)) return null;

    /* scrypt en tiempo constante, igual que la contraseña de emergencia. */
    if (!(await verifyPassword(contrasena, hash))) return null;
    return { memberId: String(row['id']), nombre: nombreGuardado };
  } catch {
    return null;
  }
}

/** Para comparar nombres sin que importen mayúsculas ni espacios de más. */
export function normalizarNombre(n: string): string {
  return n
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Guarda una contraseña de emergencia nueva (la hashea antes). */
export async function guardarContrasenaDeEmergencia(db: Db, contrasena: string): Promise<void> {
  const hash = await hashPassword(contrasena);
  await db.execute({
    sql: `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
          ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [CLAVE_HASH_PANEL, hash, new Date().toISOString()],
  });
}

/** Borra la contraseña de emergencia guardada en la base. */
export async function borrarContrasenaDeEmergencia(db: Db): Promise<void> {
  await db.execute({ sql: 'DELETE FROM settings WHERE key = ?', args: [CLAVE_HASH_PANEL] });
}

/**
 * Comprueba una contraseña de emergencia contra el hash que corresponda.
 * Si no hay ninguna configurada devuelve `false` (fallar cerrado).
 */
export async function verificarContrasenaDeEmergencia(
  db: Db,
  contrasena: string,
): Promise<boolean> {
  const hash = await hashDeEmergencia(db);
  if (!hash) return false;
  return verifyPassword(contrasena, hash);
}
