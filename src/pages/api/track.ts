/**
 * POST /api/track — contador de visitas.
 *
 * DOS MODOS
 *   · SIN consentimiento (por defecto): sin cookies. Se guarda un HMAC-SHA256
 *     de (día + IP) con clave secreta. Cambia cada día: no permite seguir a
 *     nadie de un día a otro.
 *   · CON consentimiento: la persona pulsó «Accepta» y el navegador envía `vid`,
 *     un id aleatorio de su cookie `cefa_vid`. Se guarda un HMAC de ese id
 *     (prefijo «k»), estable entre días, para saber cuántos visitantes
 *     DISTINTOS vuelven. El servidor no puede comprobar el consentimiento: lo
 *     garantiza el cliente, que no envía `vid` sin él ni con DNT/GPC.
 *
 * QUÉ NO SE GUARDA, en ningún modo: IP, user-agent, ni el `vid` en claro.
 * Antes la huella era un SHA-256 SIN clave: con solo 2^32 direcciones IPv4,
 * cualquiera con la base podía recuperar las IPs.
 *
 * CÓMO SE CUENTA: las páginas son estáticas, así que lo dispara una baliza
 * (`sendBeacon`, en BaseLayout.astro). Antes esta ruta existía pero NADIE la
 * llamaba: `page_views` estaba siempre vacía.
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
import { ES_ROBOT, PREFIJO_CONSENTIMIENTO, RETENCION_DIAS } from '../../lib/server/analitica';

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
  /** Id anónimo de la cookie `cefa_vid` (16 bytes en base64url). Solo con consentimiento. */
  vid: z
    .string()
    .regex(/^[A-Za-z0-9_-]{22}$/)
    .optional(),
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
  /* HMAC con clave: sin RATE_LIMIT_PEPPER esto lanza y no se guarda nada.
     «k» + 31 hex con consentimiento; 32 hex sin él. `k` no es un dígito
     hexadecimal, así que los dos tipos nunca se confunden. */
  const pepper = secret('RATE_LIMIT_PEPPER');
  const bucket = parsed.data.vid
    ? `${PREFIJO_CONSENTIMIENTO}${hmacSha256(pepper, `vid:${parsed.data.vid}`).slice(0, 31)}`
    : hmacSha256(pepper, `track:${day}:${ip}`).slice(0, 32);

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
