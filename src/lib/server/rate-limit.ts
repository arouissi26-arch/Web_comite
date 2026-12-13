/**
 * src/lib/server/rate-limit.ts — límites por ventana sin guardar IPs.
 *
 * CÓMO SE EVITA GUARDAR LA IP
 * La clave del cubo es un HMAC:
 *
 *     bucket_key = HMAC-SHA256(RATE_LIMIT_PEPPER, ip_normalizada | fecha | scope)
 *
 * La IP entra en el cálculo y no sale nunca: de la base solo se puede leer un
 * seudónimo que cambia cada día. Sin el pimiento, no se puede comprobar si una
 * IP concreta estuvo ahí. Aun así, es un seudónimo, no un dato anónimo.
 *
 * QUÉ IP SE USA
 * `x-forwarded-for` lo controla el cliente en el primer salto, así que no se
 * confía en él a ciegas. En Vercel, la cabecera fiable es `x-real-ip`. La
 * función acepta una IP ya resuelta por la capa de transporte; el endpoint es
 * responsable de pasarla de forma segura.
 */
import { hmacSha256, secret } from './crypto';
import type { Db } from './db';

export type RateLimitScope =
  | 'subscribe'
  | 'contact'
  | 'chat'
  /** Freno global del sitio: no va por IP, protege el presupuesto. */
  | 'chat-global'
  | 'confirm'
  | 'admin_login'
  /** Pedir un enlace de entrada: limita el envío de correos. */
  | 'admin_link'
  /**
   * Crear la cuenta de propietario (solo la primera vez). Va aparte de
   * `admin_login` para que probar la contraseña no gaste el cupo del alta ni al
   * revés: son dos acciones distintas y se limitan por separado.
   */
  | 'admin_owner_signup'
  /**
   * Contador de visitas (`/api/track`). Va aparte de `contact` a propósito:
   * antes compartían scope y cada página vista gastaba uno de los TRES envíos
   * diarios del formulario, porque el contador se lleva por (scope, ip).
   */
  | 'track';

export interface RateLimitResult {
  readonly allowed: boolean;
  /** Cuántas peticiones quedan en la ventana. */
  readonly remaining: number;
  /** Segundos hasta que la ventana se renueva. */
  readonly retryAfterSeconds: number;
}

/**
 * Normaliza una IP para que `::1`, `0:0:0:0:0:0:0:1` y `2001:DB8::1` cuenten
 * igual sin guardar nunca el valor original.
 */
export function normalizeIp(ip: string): string {
  const trimmed = ip.trim().toLowerCase();
  if (trimmed === '::1' || trimmed === '0:0:0:0:0:0:0:1') return 'loopback';
  /* IPv6: se comparan en minúsculas y sin comprimir más; basta para que la
     misma dirección escrita de dos formas comparta cubo en el caso habitual. */
  return trimmed.replace(/^\[|\]$/g, '');
}

/** Clave del cubo. Solo esta cadena se persiste. */
export function bucketKey(ip: string, dayDate: string, scope: RateLimitScope): string {
  return hmacSha256(secret('RATE_LIMIT_PEPPER'), `${normalizeIp(ip)}|${dayDate}|${scope}`);
}

/** Fecha UTC en formato YYYY-MM-DD: la ventana de los límites diarios. */
export function utcDay(nowMs: number = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export interface RateLimitOptions {
  readonly scope: RateLimitScope;
  readonly limit: number;
  readonly windowSeconds: number;
  readonly nowMs?: number;
}

/**
 * Consume una unidad del cubo de forma ATÓMICA.
 *
 * El `INSERT … ON CONFLICT DO UPDATE` con `+1` es una sola sentencia: dos
 * peticiones simultáneas no pueden leer el mismo contador y escribir el mismo
 * valor (no hay lectura-modificación-escritura en dos pasos). El `RETURNING`
 * devuelve el valor ya incrementado, que es el que decide.
 */
export async function consume(
  db: Db,
  ip: string,
  opts: RateLimitOptions,
): Promise<RateLimitResult> {
  const nowMs = opts.nowMs ?? Date.now();
  const day = utcDay(nowMs);
  const windowStart = bucketWindowStart(nowMs, opts.windowSeconds);
  const key = bucketKey(ip, day, opts.scope);

  const res = await db.execute({
    sql: `INSERT INTO rate_limits (bucket_key, scope, window_start, hit_count)
          VALUES (?, ?, ?, 1)
          ON CONFLICT (bucket_key, scope, window_start)
          DO UPDATE SET hit_count = hit_count + 1
          RETURNING hit_count`,
    args: [key, opts.scope, windowStart],
  });

  const raw = res.rows[0]?.['hit_count'];
  const count = typeof raw === 'number' ? raw : Number(raw ?? 1);
  const remaining = Math.max(0, opts.limit - count);
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((Date.parse(windowStart) + opts.windowSeconds * 1000 - nowMs) / 1000),
  );

  return { allowed: count <= opts.limit, remaining, retryAfterSeconds };
}

/** Inicio de la ventana actual, alineado al múltiplo de `windowSeconds`. */
export function bucketWindowStart(nowMs: number, windowSeconds: number): string {
  const size = windowSeconds * 1000;
  return new Date(Math.floor(nowMs / size) * size).toISOString();
}

/**
 * Límite diario global (no por cubo): se usa para el presupuesto de Brevo.
 * Devuelve el total de hoy para un scope, sin identificadores personales.
 */
export async function dailyTotal(
  db: Db,
  scope: RateLimitScope,
  nowMs = Date.now(),
): Promise<number> {
  const res = await db.execute({
    sql: 'SELECT COALESCE(SUM(hit_count), 0) AS total FROM rate_limits WHERE scope = ? AND window_start LIKE ?',
    args: [scope, `${utcDay(nowMs)}%`],
  });
  const raw = res.rows[0]?.['total'];
  return typeof raw === 'number' ? raw : Number(raw ?? 0);
}

/**
 * Purga de ventanas antiguas. La llama el job diario, no una petición.
 * Sin esto, `rate_limits` crecería para siempre con cubos que ya no importan.
 */
export async function purgeOldWindows(
  db: Db,
  olderThanMs: number = 7 * 24 * 3600 * 1000,
): Promise<number> {
  const cutoff = new Date(Date.now() - olderThanMs).toISOString();
  const res = await db.execute({
    sql: 'DELETE FROM rate_limits WHERE window_start < ?',
    args: [cutoff],
  });
  return res.rowsAffected;
}
