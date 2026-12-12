/**
 * POST /api/admin/publish — publica un comunicado YA aprobado por tres.
 *
 * LA BARRERA DE VERDAD ESTÁ EN `publishDraft()`
 * Este endpoint no decide si hay suficientes síes: se lo pregunta al mismo
 * `publishDraft()` que usa todo lo demás. Aquí solo se comprueba que quien
 * pulsa es un miembro, que el token CSRF es válido y que el origen es el
 * nuestro.
 *
 * POR QUÉ COMPROBAR DOS VECES
 * El botón del panel llega con `disabled` si no hay tres síes, pero un
 * `disabled` en HTML no es seguridad: se quita con las herramientas del
 * navegador. Y una petición se puede fabricar a mano. Por eso la comprobación
 * que cuenta está en el servidor, y aquí se vuelve a invocar.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../../lib/server/db';
import { verifySession, verifyCsrf, originAllowed } from '../../../lib/server/admin-auth';
import { publishDraft } from '../../../lib/server/publishing';

export const prerender = false;

const MAX_BODY_BYTES = 2 * 1024;

const forbidden = (): Response =>
  new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });

const redirect = (location: string): Response =>
  new Response(null, {
    status: 303,
    headers: { location, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' },
  });

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!originAllowed(request)) return forbidden();

  const db = getDb();
  const session = await verifySession(cookies, db);
  if (!session.ok)
    return new Response(null, { status: 401, headers: { 'cache-control': 'no-store' } });

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return new Response(null, { status: 413, headers: { 'cache-control': 'no-store' } });
  }

  /*
   * CUERPO → OBJETO, SIN ASIGNACIÓN QUE NADIE LEE.
   * Antes: `let raw = {}; try { raw = ... } catch { return ... }`. El linter
   * tiene razón: la asignación inicial nunca se usa. Quitarla rompe el tipo
   * (raw podría ser undefined). Una función que devuelve el valor de una vez
   * resuelve las dos cosas, y de paso queda claro que el cuerpo se lee AQUÍ y
   * en ningún otro sitio.
   */
  const body = await (async (): Promise<Record<string, string> | 'too_large' | 'unreadable'> => {
    try {
      const text = await request.text();
      if (text.length > MAX_BODY_BYTES) return 'too_large';
      return Object.fromEntries(new URLSearchParams(text));
    } catch {
      return 'unreadable';
    }
  })();
  if (body === 'too_large') {
    return new Response(null, { status: 413, headers: { 'cache-control': 'no-store' } });
  }
  if (body === 'unreadable') return forbidden();
  const raw = body;

  const parsed = z
    .object({ draft: z.string().min(1).max(120), csrf: z.string().min(1).max(200) })
    .safeParse(raw);
  if (!parsed.success) return forbidden();

  if (!(await verifyCsrf(db, session.value, parsed.data.csrf))) return forbidden();

  /* Publicar exige ser miembro con nombre: la cuenta de emergencia no puede,
     igual que no puede aprobar. */
  if (!session.memberId) return redirect('/ca/admin/?publish=no_member');

  const token = process.env['GITHUB_CONTENT_TOKEN']?.trim();
  const repo = process.env['GITHUB_REPO']?.trim();
  const branch = process.env['GITHUB_BRANCH']?.trim() || 'main';

  if (!token || !repo) return redirect('/ca/admin/?publish=not_configured');

  const outcome = await publishDraft({
    db,
    draftId: parsed.data.draft,
    github: { repo, branch, token },
  });

  const code = (() => {
    switch (outcome.kind) {
      case 'published':
        return `published&sha=${encodeURIComponent(outcome.sha.slice(0, 7))}`;
      case 'not_enough_approvals':
        return `not_enough&have=${outcome.have}&need=${outcome.need}`;
      case 'already_published':
        return 'already_published';
      case 'already_publishing':
        return 'already_publishing';
      case 'stale_branch':
        return 'stale_branch';
      case 'numbering_conflict':
        return 'numbering_conflict';
      case 'github_error':
        return 'github_error';
      case 'config_error':
        return 'not_configured';
      default:
        return 'not_found';
    }
  })();

  return redirect(`/ca/admin/?publish=${code}`);
};
