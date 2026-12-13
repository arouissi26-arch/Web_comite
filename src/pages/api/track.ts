/**
 * POST /api/track — contador de visitas. Sin cookies.
 *
 * CÓMO SE CUENTA
 * Las páginas públicas son estáticas (no pasan por el servidor), así que el
 * conteo lo dispara una baliza mínima del cliente (`sendBeacon`, en
 * BaseLayout.astro). Antes esta ruta existía pero NADIE la llamaba: la tabla
 * `page_views` estaba siempre vacía.
 *
 * QUÉ NO SE GUARDA
 *   · Ni IP: se guarda un HMAC-SHA256 de (día + IP) con clave secreta
 *     (RATE_LIMIT_PEPPER). Antes era un SHA-256 SIN clave: con solo 2^32
 *     direcciones IPv4, cualquiera con la base podía recuperar las IPs.
 *   · Ni user-agent, ni cookies, ni sesión, ni identificador que sobreviva
 *     al día: «visitantes únicos» solo tiene sentido DENTRO de un día.
 *   · Nada si la persona envía Do-Not-Track / Global Privacy Control (el
 *     cliente no lanza la baliza).
 *
 * RETENCIÓN: lo anterior a RETENCION_DIAS se borra solo.
 *
 * ESTA RUTA NUNCA DEBE FALLAR EN VOZ ALTA: un contador no puede romper una
 * página ni llenar los logs. Todo error se traga y se responde 204.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../lib/server/db';
import { consume } from '../../lib/server/rate-limit';
import { hmacSha256, secret } from '../../lib/server/crypto';
import { ES_ROBOT, RETENCION_DIAS } from '../../lib/server/analitica';

export const prerender = false;

const event = z.object({
  /**
   * Identificador de la PÁGINA, no de la persona. Solo rutas del propio sitio
   * (`/ca/…`, `/es/…`) y nunca el panel: antes valía cualquier cadena de 120
   * caracteres y cualquiera podía llenar la tabla de basura.
   */
  page: z
    .string()
    .max(120)
    .regex(/^\/(?:ca|es)\/[a-z0-9\-_/]*$/)
    .refine((p) => !/(^|\/)admin(\/|$)/.test(p)),
  kind: z.enum(['view', 'pdf', 'outbound']).default('view'),
});

const noContent = (): Response =>
  new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });

/**
 * Un evento son dos cadenas cortas: 1 KB sobra.
 *
 * Auditoría del Mensaje 3: este endpoint leía el cuerpo sin límite. No es tan
 * grave como en `confirm` (aquí solo se guarda un contador), pero es el mismo
 * patrón y la misma consecuencia: memoria ocupada por un cuerpo arbitrario.
 */
const MAX_BODY_BYTES = 1 * 1024;

export const POST: APIRoute = async ({ request }) => {
  try {
    return await contar(request);
  } catch {
    /* Sin base, sin clave, base sin migrar…: el contador calla. */
    return noContent();
  }
};

async function contar(request: Request): Promise<Response> {
  if (ES_ROBOT.test(request.headers.get('user-agent') ?? '')) return noContent();

  /* Si el cuerpo no es válido se responde 204 igual: un contador no debe
     generar errores visibles ni en el cliente ni en los logs. */
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return noContent();

  let raw: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return noContent();
    raw = JSON.parse(text);
  } catch {
    return noContent();
  }

  const parsed = event.safeParse(raw);
  if (!parsed.success) return noContent();

  const ip = request.headers.get('x-real-ip') ?? 'unknown';
  const db = getDb();

  /*
   * SCOPE PROPIO, NO 'contact'.
   *
   * El contador del límite se lleva por la pareja (scope, ip). Al compartir el
   * scope «contact» con el formulario, cada página vista gastaba uno de los
   * TRES envíos diarios que ese formulario permite: un visitante normal
   * agotaba su cupo de mensajes sin haber escrito ninguno, y el envío real
   * recibía un 429. Con su propio scope cada cosa cuenta lo suyo.
   */
  const limit = await consume(db, ip, { scope: 'track', limit: 200, windowSeconds: 24 * 3600 });
  if (!limit.allowed) return noContent();

  const day = new Date().toISOString().slice(0, 10);
  /* HMAC con clave: sin RATE_LIMIT_PEPPER esto lanza y no se guarda nada. */
  const bucket = hmacSha256(secret('RATE_LIMIT_PEPPER'), `track:${day}:${ip}`).slice(0, 32);

  await db.execute({
    sql: `INSERT INTO page_views (day_date, page, kind, visitor_hash, count)
          VALUES (?, ?, ?, ?, 1)
          ON CONFLICT (day_date, page, kind, visitor_hash)
          DO UPDATE SET count = count + 1`,
    args: [day, parsed.data.page, parsed.data.kind, bucket],
  });

  /* Limpieza de retención: en ~1 de cada 100 peticiones, para no necesitar un
     cron. Es un DELETE por índice de día; barato y sin efecto si no hay nada. */
  if (Math.random() < 0.01) {
    await db.execute({
      sql: `DELETE FROM page_views WHERE day_date < date('now', ?)`,
      args: [`-${RETENCION_DIAS} days`],
    });
  }

  return noContent();
}
