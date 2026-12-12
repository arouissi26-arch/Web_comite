/**
 * GET /api/preview-draft?d=<token> — vista previa de un borrador SIN sesión.
 *
 * POR QUÉ SIN SESIÓN
 * El enlace llega al Telegram de una persona que puede estar en el móvil, sin
 * cookies ni VPN. Obligarla a iniciar sesión para mirar un borrador hace que
 * acabe aprobando a ciegas, que es justo lo que se quiere evitar.
 *
 * QUÉ PROTEGE EL ENLACE
 * `signPayload` con `TOKEN_HMAC_SECRET`: la caducidad viaja DENTRO del token
 * firmado. Sin firma válida no se sirve NADA — ni siquiera se distingue «no
 * existe» de «firma mala»: todo es el mismo 404. `verifyPayload` compara en
 * tiempo constante y comprueba la caducidad.
 *
 * La caducidad está en el token, no en la base: un borrador puede borrarse y el
 * enlace seguiría siendo válido hasta que expire. Por eso la consulta exige que
 * el borrador exista y no esté caducado.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../lib/server/db';
import { signPayload, verifyPayload } from '../../lib/server/crypto';

export const prerender = false;

/** Una preview vive 2 horas: suficiente para revisarla, poco para filtrarla. */
export const PREVIEW_TTL_SECONDS = 2 * 60 * 60;

/** Cabeceras de una página que no debe sobrevivir en ningún sitio. */
const HEADERS: Record<string, string> = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store, no-cache, must-revalidate, private',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow, noarchive',
  'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
};

/**
 * Token de preview.
 *
 * El payload solo lleva `exp`: el IDENTIFICADOR DEL BORRADOR NO VA DENTRO,
 * porque `signPayload` firma únicamente `{exp}` y meter campos extra cambiaría
 * el contrato de un módulo ya probado. El id viaja aparte y se comprueba contra
 * la base, que es donde vive. Un token válido sin borrador existente no sirve
 * de nada; un id inventado sin token válido tampoco.
 */
export function previewToken(nowMs = Date.now()): string {
  return signPayload({ exp: Math.floor(nowMs / 1000) + PREVIEW_TTL_SECONDS }, 'TOKEN_HMAC_SECRET');
}

const escapeHtml = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const denied = (): Response =>
  new Response(
    `<!doctype html><html lang="ca"><meta charset="utf-8"><title>No disponible</title>
     <body style="font-family:system-ui;padding:2rem;max-width:34rem;margin:auto">
     <h1>Enllaç no vàlid</h1>
     <p>Aquest enllaç ha caducat o no és correcte. Demana'n un de nou.</p></body></html>`,
    { status: 404, headers: HEADERS },
  );

const query = z.object({
  id: z.string().min(1).max(80),
  d: z.string().min(10).max(500),
});

export const GET: APIRoute = async ({ url }) => {
  const parsed = query.safeParse({
    id: url.searchParams.get('id') ?? '',
    d: url.searchParams.get('d') ?? '',
  });
  if (!parsed.success) return denied();

  /* Mismo 404 para todo: parámetros malos, firma mala, caducada o borrador
     inexistente. Cualquier diferencia sería un oráculo. */
  const verified = verifyPayload(parsed.data.d, Date.now(), 'TOKEN_HMAC_SECRET');
  if (!verified.ok) return denied();

  const db = getDb();
  const res = await db.execute({
    sql: 'SELECT title_ca, title_es, body_ca, body_es, status, expires_at FROM comunicat_drafts WHERE id = ?',
    args: [parsed.data.id],
  });
  const draft = res.rows[0];
  if (!draft) return denied();

  const title = escapeHtml(String(draft['title_ca'] ?? ''));
  const body = escapeHtml(String(draft['body_ca'] ?? ''));

  const html = `<!doctype html>
<html lang="ca">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<title>Esborrany · ${title}</title>
<style>
  /* Esta página SÍ se ve en un navegador (no es un correo), así que usa los
     tokens del sistema igual que el resto del sitio. Los valores se inlinean
     porque la CSP de esta ruta permite style inline pero no carga CSS externo:
     una preview no debe pedir nada a la red. */
  body{font-family:var(--font-text),sans-serif;max-width:38rem;margin:2rem auto;padding:0 1rem;line-height:1.6;color:var(--ink)}
  .banner{background:var(--state-fill-alert);border:1px solid var(--alert);padding:.75rem 1rem;border-radius:6px;margin-bottom:1.5rem}
  .banner strong{display:block}
  pre{white-space:pre-wrap;font-family:inherit}
  .meta{color:var(--ink-mute);font-size:.875rem;margin-top:2rem;border-top:1px solid var(--hairline);padding-top:1rem}
</style>
<div class="banner">
  <strong>ESBORRANY · NO PUBLICAT</strong>
  Aquesta pàgina és una vista prèvia privada. No s'ha publicat res.
</div>
<h1>${title}</h1>
<pre>${body}</pre>
<p class="meta">Estat: ${escapeHtml(String(draft['status'] ?? ''))} · Caduca: ${escapeHtml(String(draft['expires_at'] ?? ''))}</p>
</html>`;

  return new Response(html, { status: 200, headers: HEADERS });
};
