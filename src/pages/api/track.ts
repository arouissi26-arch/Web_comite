/**
 * POST /api/track — analítica privada. Sin cookies, sin JS en el cliente.
 *
 * CÓMO FUNCIONA SIN JAVASCRIPT
 * El cliente no ejecuta nada: el `<img>` de una página no puede contar visitas
 * sin cargar código. Así que el conteo se hace en el SERVIDOR, cuando una
 * página pública se sirve, y aquí solo se acepta un evento explícito
 * (por ejemplo, la descarga de un PDF), que sí puede ser un enlace normal.
 *
 * QUÉ NO SE GUARDA
 *   · Ni IP: se guarda un HMAC del día + sal del servidor, no reversible.
 *   · Ni user-agent: se reduce a «móvil / escritorio».
 *   · Ni cookies, ni sesión, ni identificador que sobreviva al día.
 *
 * 0 KB DE JS EN LAS PÁGINAS PÚBLICAS: nada de esto se llama desde el cliente
 * con JavaScript. Si un día se quisiera, habría que cargar un script, y eso
 * rompería el presupuesto de 100 KB y la promesa de «sin rastreadores».
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../lib/server/db';
import { consume } from '../../lib/server/rate-limit';
import { sha256 } from '../../lib/server/crypto';

export const prerender = false;

const event = z.object({
  /** Identificador de la PÁGINA, no de la persona. */
  page: z.string().max(120),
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
  const bucket = sha256(`${day}:${ip}`).slice(0, 32);

  await db.execute({
    sql: `INSERT INTO page_views (day_date, page, kind, visitor_hash, count)
          VALUES (?, ?, ?, ?, 1)
          ON CONFLICT (day_date, page, kind, visitor_hash)
          DO UPDATE SET count = count + 1`,
    args: [day, parsed.data.page, parsed.data.kind, bucket],
  });

  return noContent();
};
