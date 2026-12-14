/**
 * POST /api/subscribe — alta con double opt-in.
 *
 * ORDEN DE COMPROBACIONES (importa)
 *  1. zod: forma y tamaño del cuerpo.
 *  2. Honeypot: si viene relleno, es un bot. Se responde 200 sin hacer nada
 *     (un 400 enseñaría al bot qué campo evitar).
 *  3. Turnstile: server-side, falla cerrado.
 *  4. Rate limit: HMAC(ip|día|scope), sin guardar la IP.
 *  5. Cuota de correo: si no hay, no se promete una confirmación que no saldrá.
 *  6. Lógica de alta: anti-enumeración y supresiones.
 *  7. Correo de confirmación por Brevo.
 *
 * RESPUESTA NEUTRA: siempre `pending` cuando la petición era legítima, aunque
 * el correo ya estuviera confirmado o suprimido. Es lo que impide enumerar.
 */
import type { APIRoute } from 'astro';
import { subscribeInput } from '../../lib/server/schemas';
import { getDb } from '../../lib/server/db';
import { TurnstileConfigError, verifyTurnstile } from '../../lib/server/turnstile';
import { consume } from '../../lib/server/rate-limit';
import { startSubscription, unsubscribeUrl } from '../../lib/server/subscriptions';
import { confirmEmail, reserveQuota, sendEmail } from '../../lib/server/email';
import { signPayload } from '../../lib/server/crypto';
import { siteUrl } from '../../lib/server/site-url';

export const prerender = false;

export const MAX_BODY_BYTES = 8 * 1024;

const json = (body: unknown, status = 200, extra: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extra,
    },
  });

function clientIp(request: Request): string {
  /* En Vercel la cabecera fiable es x-real-ip. x-forwarded-for lo controla el
     cliente en el primer salto, así que no se usa a ciegas. */
  return request.headers.get('x-real-ip') ?? 'unknown';
}

export const POST: APIRoute = async ({ request }) => {
  /* ── 1. Tamaño y forma ─────────────────────────────────────────────────── */
  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > MAX_BODY_BYTES) {
    return json({ ok: false, code: 'invalid_input' }, 413);
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, code: 'invalid_input' }, 400);
  }

  /* ── 2. Honeypot: éxito falso y silencio ───────────────────────────────── */
  if (
    typeof raw === 'object' &&
    raw !== null &&
    typeof (raw as Record<string, unknown>)['website'] === 'string' &&
    ((raw as Record<string, unknown>)['website'] as string).length > 0
  ) {
    return json({ ok: true, state: 'pending', message: 'pending' });
  }

  const parsed = subscribeInput.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string') fields[key] = issue.message;
    }
    /* Sin respuesta de Turnstile no es «datos no válidos»: es el captcha. */
    if ('turnstileToken' in fields) return json({ ok: false, code: 'captcha_failed' }, 400);
    return json({ ok: false, code: 'invalid_input', fields }, 400);
  }
  const input = parsed.data;

  /* ── 3. Turnstile (falla cerrado) ──────────────────────────────────────── */
  /*
   * SI FALTA LA CLAVE, SE RESPONDE 503, NO SE ROMPE.
   *
   * `verifyTurnstile` LANZA `TurnstileConfigError` cuando no hay
   * `TURNSTILE_SECRET_KEY` (falla cerrado, que es lo correcto), pero este
   * endpoint no lo capturaba: el visitante recibía un 500 con la traza del
   * servidor en lugar de «no disponible». Y hoy esa clave no está puesta, así
   * que era el camino normal, no un caso raro.
   */
  let captcha: Awaited<ReturnType<typeof verifyTurnstile>>;
  try {
    captcha = await verifyTurnstile(input.turnstileToken, { remoteIp: clientIp(request) });
  } catch (err) {
    if (err instanceof TurnstileConfigError) {
      console.error('[subscribe] Turnstile sin configurar (falta TURNSTILE_SECRET_KEY).');
      return json({ ok: false, code: 'service_unavailable' }, 503);
    }
    throw err;
  }
  if (!captcha.ok) {
    console.error('[subscribe] captcha rechazado:', JSON.stringify(captcha));
    return json({ ok: false, code: 'captcha_failed' }, 400);
  }

  const db = getDb();

  /* ── 4. Rate limit ─────────────────────────────────────────────────────── */
  const limit = await consume(db, clientIp(request), {
    scope: 'subscribe',
    limit: 5,
    windowSeconds: 24 * 3600,
  });
  if (!limit.allowed) {
    return json(
      { ok: false, code: 'rate_limited', retryAfterSeconds: limit.retryAfterSeconds },
      429,
      { 'retry-after': String(limit.retryAfterSeconds) },
    );
  }

  /* ── 5 y 6. Alta ───────────────────────────────────────────────────────── */
  const outcome = await startSubscription({ email: input.email, lang: input.lang }, { db });

  /* Suprimido o ya confirmado: no se envía nada y se responde igual. */
  if (outcome.kind !== 'pending' || !outcome.confirmToken || !outcome.publicId) {
    return json({ ok: true, state: 'pending', message: 'pending' });
  }

  /* ── 7. Correo de confirmación ─────────────────────────────────────────── */
  /*
   * El dominio de los enlaces del correo sale de la configuración real. Antes,
   * sin SITE_URL, el enlace de confirmación apuntaba a `ccv.example.org`: un
   * correo que llegaba bien y cuyo enlace no llevaba a ninguna parte.
   */
  const site = siteUrl();
  if (!site) {
    console.error(
      '[subscribe] falta SITE_URL (o PUBLIC_SITE_URL): no se puede construir el enlace.',
    );
    return json({ ok: false, code: 'service_unavailable' }, 503);
  }

  /* Token de confirmación firmado para el enlace: lleva el token en claro
     (es necesario) pero con caducidad firmada, así un enlace manipulado no
     sirve aunque el token exista. */
  let confirmToken: string;
  try {
    confirmToken = signPayload(
      { exp: Math.floor(Date.now() / 1000) + 48 * 3600 },
      'TOKEN_HMAC_SECRET',
    );
  } catch (error) {
    console.error(
      '[subscribe] falta TOKEN_HMAC_SECRET:',
      error instanceof Error ? error.message : error,
    );
    return json({ ok: false, code: 'service_unavailable' }, 503);
  }
  const confirmUrl = `${site}/api/confirm?token=${encodeURIComponent(outcome.confirmToken)}&sig=${encodeURIComponent(confirmToken)}&lang=${outcome.lang ?? 'ca'}`;
  const unsub = unsubscribeUrl(outcome.publicId, site, outcome.lang ?? 'ca');

  const hasQuota = await reserveQuota(db);
  if (!hasQuota) {
    /*
     * Sin cuota no se envía. El alta queda `pending` y caducará; es preferible
     * a prometer un correo que no saldrá o a generar cargos.
     */
    return json({ ok: true, state: 'pending', message: 'deferred' });
  }

  const mail = confirmEmail({
    email: input.email,
    lang: outcome.lang ?? 'ca',
    confirmUrl,
    unsubUrl: unsub,
  });
  let sent: Awaited<ReturnType<typeof sendEmail>>;
  try {
    sent = await sendEmail({
      to: { email: input.email },
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      unsubscribeUrl: unsub,
      tag: 'confirm',
    });
  } catch (error) {
    /* Falta BREVO_API_KEY o BREVO_SENDER_EMAIL: error de configuración. */
    console.error(
      '[subscribe] configuración de correo incompleta:',
      error instanceof Error ? error.message : error,
    );
    return json({ ok: false, code: 'service_unavailable' }, 503);
  }

  /*
   * UN FALLO DE CORREO YA NO SE ESCONDE.
   *
   * Antes se devolvía «pendiente» pasara lo que pasara: la persona veía «t'hem
   * enviat un correu» y nunca llegaba nada (clave de Brevo mala, remitente sin
   * validar…), y nadie lo sabía. Se registra el motivo (sin correo ni token) y,
   * salvo que el resultado sea ambiguo (puede que Brevo sí lo enviara), se
   * avisa de que el servicio no está disponible. Esto no revela si una
   * dirección existe: solo se llega aquí con direcciones nuevas y el fallo es
   * del sistema, no de la dirección.
   */
  if (!sent.ok) {
    console.error('[subscribe] el correo de confirmación NO salió:', sent.reason);
    if (sent.reason !== 'ambiguous') return json({ ok: false, code: 'service_unavailable' }, 503);
  }
  return json({ ok: true, state: 'pending', message: 'pending' });
};
