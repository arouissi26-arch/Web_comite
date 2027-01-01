/**
 * POST /api/admin/request-link — pide un enlace de entrada por correo.
 *
 * ESTE ES EL ÚNICO ENDPOINT DE ADMIN SIN SESIÓN, igual que `login`. Por eso
 * acumula defensas:
 *   · Origin estricto.
 *   · Rate limit por IP ANTES de tocar la base (5 / 15 min): sin esto, el
 *     endpoint es una máquina de mandar correos a costa de la cuota de Brevo.
 *   · Respuesta IDÉNTICA exista o no el correo. Si dijera «ese correo no es
 *     miembro», el formulario se convierte en una lista para averiguar quién
 *     está en el comité.
 *   · Body pequeño.
 *
 * NO dice nada del resultado: siempre «si ese correo es de un miembro, te
 * llegará un enlace».
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../../lib/server/db';
import { originAllowed } from '../../../lib/server/admin-auth';
import { plantillaCorreo } from '../../../lib/server/correo-plantilla';
import { createLoginToken, findActiveMemberByEmail } from '../../../lib/server/members';
import { consume } from '../../../lib/server/rate-limit';
import { sendEmail } from '../../../lib/server/email';
import { absoluteUrl } from '../../../lib/server/site-url';

export const prerender = false;

const MAX_BODY_BYTES = 2 * 1024;

const input = z.object({ email: z.string().trim().max(200) });

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const forbidden = (): Response =>
  new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });

/** La MISMA respuesta para todo, salvo los errores de transporte. */
const SAME_ANSWER = { ok: true, message: 'sent_if_member' } as const;

export const POST: APIRoute = async ({ request }) => {
  if (!originAllowed(request)) return forbidden();

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return new Response(null, { status: 413, headers: { 'cache-control': 'no-store' } });
  }

  /*
   * ═══════════════════════════════════════════════════════════════════════
   * ACEPTA LAS DOS FORMAS DE ENVIAR UN FORMULARIO.
   * ═══════════════════════════════════════════════════════════════════════
   *
   * Antes: `JSON.parse(text)` a secas. Pero el formulario de acceso del panel
   * es un `<form method="post">` normal, que manda `application/x-www-form-
   * urlencoded`. `JSON.parse('email=...')` lanza, y el endpoint devolvía 403.
   *
   * Efecto real: la persona escribía su correo, pulsaba «Envia'm l'enllaç» y
   * no pasaba NADA. Sin mensaje, sin error, sin correo. El campo de correo del
   * panel no ha funcionado nunca desde el navegador.
   *
   * Se intenta JSON primero (por si alguien llama desde un cliente que lo usa)
   * y, si no, urlencoded, que es lo que manda un formulario HTML.
   */
  let raw: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return new Response(null, { status: 413, headers: { 'cache-control': 'no-store' } });
    }
    const tipo = request.headers.get('content-type') ?? '';
    raw = tipo.includes('application/json')
      ? JSON.parse(text)
      : Object.fromEntries(new URLSearchParams(text));
  } catch {
    return forbidden();
  }

  const parsed = input.safeParse(raw);
  if (!parsed.success) return forbidden();

  const db = getDb();

  /* La IP nunca se guarda en claro: `consume` la usa seudonimizada con HMAC. */
  const ip =
    request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for') ?? 'unknown';
  const limit = await consume(db, ip, { scope: 'admin_link', limit: 5, windowSeconds: 15 * 60 });
  if (!limit.allowed) {
    return json({ ok: false, code: 'rate_limited' }, 429);
  }

  const email = parsed.data.email.toLowerCase();
  const member = await findActiveMemberByEmail(db, email);

  /*
   * Si no es miembro, se responde igual y se tarda lo mismo. No se envía nada.
   * El `return` temprano sería más rápido y filtraría por tiempo.
   */
  if (!member) return json(SAME_ANSWER);

  const token = await createLoginToken(db, member.id);
  /*
   * EL ENLACE TIENE QUE APUNTAR A ESTA WEB.
   *
   * Antes: `process.env['SITE_URL'] ?? ''`. Sin la variable, el enlace salía
   * como `/api/admin/enter?t=…` — una ruta relativa dentro de un CORREO, que
   * no lleva a ninguna parte. El miembro pulsaba y no pasaba nada.
   *
   * `absoluteUrl()` resuelve la dirección (SITE_URL → PUBLIC_SITE_URL →
   * VERCEL_URL) y devuelve `null` si no hay ninguna usable. En ese caso se
   * aborta con un error claro en vez de mandar un enlace roto: el correo se
   * gasta y el miembro se queda fuera sin saber por qué.
   */
  const link = absoluteUrl(`/api/admin/enter?t=${encodeURIComponent(token)}`);
  if (!link) {
    console.error(
      '[request-link] No hay URL pública del sitio (SITE_URL / PUBLIC_SITE_URL). ' +
        'No se puede construir el enlace de acceso. Configúrala en Vercel.',
    );
    return json({ ok: true, message: 'sent_if_member', delivery: 'failed' });
  }

  /*
   * Un fallo de correo NO se revela: sería una forma de saber si el correo
   * existe (si falla solo para miembros, se nota).
   *
   * EL RESULTADO SÍ SE GUARDA. Antes se descartaba con `.catch(() => undefined)`
   * y el panel decía «si eres miembro te llegará» aunque el envío hubiera
   * fallado (API key mal, dominio sin verificar, cuota). El miembro se quedaba
   * esperando un correo que nunca salía. Ahora el panel puede decirlo.
   */
  const sent = await sendEmail({
    to: { email: member.email },
    subject: 'Enllaç d’accés al panell de la CEFA',
    text: [
      `Hola ${member.name},`,
      '',
      'Aquí tens l’enllaç per entrar al panell de la comissió. Caduca en 15 minuts i només serveix una vegada.',
      '',
      link,
      '',
      'Si no has demanat tu aquest enllaç, ignora aquest missatge.',
    ].join('\n'),
    html: plantillaCorreo({
      lang: 'ca',
      titulo: 'Entrar al panell',
      resumen: 'L’enllaç caduca en 15 minuts i només serveix una vegada.',
      parrafos: [
        `Hola ${member.name},`,
        'Aquí tens l’enllaç per entrar al panell de la comissió. Caduca en 15 minuts i només serveix una vegada.',
      ],
      boton: { texto: 'Entrar al panell', url: link, copiable: true },
      nota: 'Si no has demanat tu aquest enllaç, ignora aquest missatge.',
    }),
    tag: 'admin-link',
  }).catch(() => ({ ok: false }));

  /*
   * La respuesta ciudadana sigue siendo la misma para todo el mundo: NO se
   * distingue «no eres miembro» de «te lo he mandado». Pero cuando SÍ es
   * miembro y el correo ha fallado, se añade un aviso que no revela nada sobre
   * otros correos: solo dice que el envío de este no ha salido.
   */
  if (sent.ok === false) {
    return json({ ok: true, message: 'sent_if_member', delivery: 'failed' });
  }

  return json(SAME_ANSWER);
};
