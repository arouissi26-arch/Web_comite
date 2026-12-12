/**
 * POST /api/admin/approve — un miembro dice que sí a un borrador.
 *
 * QUIÉN APRUEGA
 * No lo dice el cuerpo de la petición: lo dice LA SESIÓN. El navegador no puede
 * decir «aprueba como Jordi» porque nadie se lo creería. El `member_id` sale de
 * la cookie firmada, y el nombre se copia de la ficha del miembro en ese
 * momento.
 *
 * POR QUÉ UNA SESIÓN SIN MIEMBRO NO PUEDE APROBAR
 * La cuenta de emergencia (login por contraseña) no tiene nombre detrás. Una
 * aprobación sin nombre no vale para nada: el sentido de los tres síes es que
 * se pueda decir quién dijo que sí.
 *
 * UNO POR PERSONA
 * Si el mismo miembro pulsa dos veces, se responde «ya habías aprobado» y NO se
 * cuenta dos veces. La clave primaria de la tabla lo garantiza aunque falle la
 * comprobación previa.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../../lib/server/db';
import { verifySession, verifyCsrf, originAllowed } from '../../../lib/server/admin-auth';
import { approveDraft } from '../../../lib/server/approvals';
import { findMemberById } from '../../../lib/server/members';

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
    .object({
      draft: z.string().min(1).max(120),
      csrf: z.string().min(1).max(200),
    })
    .safeParse(raw);
  if (!parsed.success) return forbidden();

  if (!(await verifyCsrf(db, session.value, parsed.data.csrf))) return forbidden();

  /* Sin miembro no hay nombre, y sin nombre la aprobación no sirve. */
  if (!session.memberId) return redirect('/ca/admin/?approve=no_member');

  const member = await findMemberById(db, session.memberId);
  if (!member) return redirect('/ca/admin/?approve=no_member');

  const result = await approveDraft(db, {
    draftId: parsed.data.draft,
    member,
  });

  if (!result.ok) {
    const code =
      result.reason === 'already'
        ? 'already'
        : result.reason === 'not_found'
          ? 'not_found'
          : 'rejected';
    return redirect(`/ca/admin/?approve=${code}`);
  }

  /* El resultado refleja el ESTADO: si con esta ya son tres, se dice. */
  return redirect(`/ca/admin/?approve=ok&have=${result.state.valid}&need=${result.state.required}`);
};
