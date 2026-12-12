/**
 * POST /api/webhooks/email — eventos de Brevo (rebotes, quejas, bajas).
 *
 * AUTENTICACIÓN: Brevo no firma sus webhooks con HMAC por defecto. Su mecanismo
 * documentado es una URL con secreto compartido (parámetro `secret` o
 * cabecera) configurada en el panel de Brevo. **No se inventa un HMAC**: se
 * implementa lo que el proveedor soporta.
 *
 * IDEMPOTENCIA: `processed_webhooks(provider, event_id)` + hash del evento.
 * Brevo puede reintentar el mismo lote; el segundo intento no hace nada.
 *
 * CLASIFICACIÓN CONSERVADORA: solo los eventos DEFINITIVOS borran al
 * suscriptor. Un `deferred` o un `soft_bounce` NO es un rebote permanente.
 */
import type { APIRoute } from 'astro';
import { brevoWebhookInput } from '../../../lib/server/schemas';
import { getDb } from '../../../lib/server/db';
import { safeEqual, sha256 } from '../../../lib/server/crypto';
import { processBrevoEvents } from '../../../lib/server/brevo-events';

export const prerender = false;

const MAX_BODY_BYTES = 256 * 1024;

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

/** Verifica el secreto compartido de la URL o de una cabecera. */
export function verifyWebhookSecret(request: Request, url: URL): boolean {
  const expected = process.env['BREVO_WEBHOOK_SECRET']?.trim();
  if (!expected) return false;

  const fromQuery = url.searchParams.get('secret') ?? '';
  const fromHeader = request.headers.get('x-ccv-webhook-secret') ?? '';

  return (
    (fromQuery.length > 0 && safeEqual(fromQuery, expected)) ||
    (fromHeader.length > 0 && safeEqual(fromHeader, expected))
  );
}

export const POST: APIRoute = async ({ request, url }) => {
  if (!verifyWebhookSecret(request, url)) return json({ ok: false }, 401);

  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > MAX_BODY_BYTES) return json({ ok: false }, 413);

  const bodyText = await request.text();

  let payload: unknown;
  try {
    payload = JSON.parse(bodyText);
  } catch {
    return json({ ok: false }, 400);
  }

  const parsed = brevoWebhookInput.safeParse(payload);
  if (!parsed.success) return json({ ok: false }, 400);

  const db = getDb();

  /* Hash del lote completo: si Brevo reintenta exactamente lo mismo, fuera. */
  const batchHash = sha256(bodyText);
  const seenBatch = await db.execute({
    sql: 'SELECT 1 AS hit FROM brevo_event_hashes WHERE event_hash = ?',
    args: [batchHash],
  });
  if (seenBatch.rows.length > 0) return json({ ok: true, duplicate: true });

  await db.execute({
    sql: 'INSERT OR IGNORE INTO brevo_event_hashes (event_hash) VALUES (?)',
    args: [batchHash],
  });

  const result = await processBrevoEvents(db, parsed.data, `${batchHash}:`);

  return json({ ok: true, processed: result.processed, skipped: result.skipped });
};
