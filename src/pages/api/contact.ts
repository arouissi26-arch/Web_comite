/**
 * POST /api/contact — mensaje al buzón de la CEFA.
 *
 * NADA SE PERSISTE. Ni nombre, ni correo, ni mensaje, ni la IP. Lo único que
 * queda es el contador de rate limit (un HMAC) y la cuota de correo.
 *
 * El remitente lo controla el servidor (BREVO_SENDER_EMAIL); el correo de
 * quien escribe va como Reply-To, validado por zod, para que responder
 * funcione sin falsificar el remitente.
 */
import type { APIRoute } from 'astro';
import { CORREO_COMISION } from '../../lib/correo';
import { contactInput } from '../../lib/server/schemas';
import { getDb } from '../../lib/server/db';
import { TurnstileConfigError, verifyTurnstile } from '../../lib/server/turnstile';
import { consume } from '../../lib/server/rate-limit';
import { plantillaCorreo } from '../../lib/server/correo-plantilla';
import { reserveQuota, sendEmail } from '../../lib/server/email';

export const prerender = false;

const MAX_BODY_BYTES = 16 * 1024;

const json = (body: unknown, status = 200, extra: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extra,
    },
  });

export const POST: APIRoute = async ({ request }) => {
  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > MAX_BODY_BYTES) return json({ ok: false, code: 'invalid_input' }, 413);

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, code: 'invalid_input' }, 400);
  }

  /* Honeypot: mismo trato que en el alta. */
  if (
    typeof raw === 'object' &&
    raw !== null &&
    typeof (raw as Record<string, unknown>)['website'] === 'string' &&
    ((raw as Record<string, unknown>)['website'] as string).length > 0
  ) {
    return json({ ok: true, message: 'sent' });
  }

  const parsed = contactInput.safeParse(raw);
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

  const ip = request.headers.get('x-real-ip') ?? 'unknown';
  /*
   * SI FALTA LA CLAVE, SE RESPONDE 503, NO SE ROMPE.
   * `verifyTurnstile` lanza `TurnstileConfigError` sin `TURNSTILE_SECRET_KEY`
   * (falla cerrado, correcto), pero nadie lo capturaba: el formulario recibía
   * un 500 con la traza del servidor. Hoy esa clave no está puesta, así que ese
   * era el camino normal.
   */
  let captcha: Awaited<ReturnType<typeof verifyTurnstile>>;
  try {
    captcha = await verifyTurnstile(input.turnstileToken, { remoteIp: ip });
  } catch (err) {
    if (err instanceof TurnstileConfigError) {
      console.error('[contact] Turnstile sin configurar (falta TURNSTILE_SECRET_KEY).');
      return json({ ok: false, code: 'service_unavailable' }, 503);
    }
    throw err;
  }
  if (!captcha.ok) {
    console.error('[contact] captcha rechazado:', JSON.stringify(captcha));
    return json({ ok: false, code: 'captcha_failed' }, 400);
  }

  const db = getDb();
  const limit = await consume(db, ip, { scope: 'contact', limit: 3, windowSeconds: 24 * 3600 });
  if (!limit.allowed) {
    return json(
      { ok: false, code: 'rate_limited', retryAfterSeconds: limit.retryAfterSeconds },
      429,
      { 'retry-after': String(limit.retryAfterSeconds) },
    );
  }

  if (!(await reserveQuota(db))) return json({ ok: false, code: 'service_unavailable' }, 503);

  /*
   * BUZÓN DE CONTACTO. La variable pasó de `CCV_CONTACT_INBOX_EMAIL` a
   * `CEFA_CONTACT_INBOX_EMAIL` con el cambio de nombre. Se lee la nueva y, si
   * no está, la vieja: así un despliegue que ya tuviera la antigua sigue
   * funcionando y no hay que tocar Vercel el mismo día del cambio.
   */
  const inbox =
    process.env['CEFA_CONTACT_INBOX_EMAIL']?.trim() ||
    process.env['CCV_CONTACT_INBOX_EMAIL']?.trim() ||
    CORREO_COMISION;

  let mail: Awaited<ReturnType<typeof sendEmail>>;
  try {
    mail = await sendEmail({
      to: { email: inbox },
      replyTo: { email: input.email },
      subject: `[CEFA web] ${input.subject}`,
      text: `${input.name} <${input.email}>\n\n${input.message}`,
      html: plantillaCorreo({
        lang: 'ca',
        titulo: input.subject,
        resumen: `Missatge de ${input.name} des del formulari de contacte.`,
        parrafos: ['Ha arribat un missatge pel formulari de contacte.'],
        cita: { de: `${input.name} <${input.email}>`, texto: input.message },
        boton: {
          texto: 'Respondre',
          url: `mailto:${encodeURIComponent(input.email).replace(/%40/g, '@')}?subject=${encodeURIComponent(`Re: ${input.subject}`)}`,
        },
      }),
      tag: 'contact',
    });
  } catch (error) {
    console.error(
      '[contact] configuración de correo incompleta:',
      error instanceof Error ? error.message : error,
    );
    return json({ ok: false, code: 'service_unavailable' }, 503);
  }

  /* Al usuario no se le revela el detalle interno. */
  if (!mail.ok) {
    console.error('[contact] el mensaje NO salió:', mail.reason);
    return json({ ok: false, code: 'service_unavailable' }, 503);
  }
  return json({ ok: true, message: 'sent' });
};
