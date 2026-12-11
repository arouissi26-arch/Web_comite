/**
 * POST /api/admin/logout — cierra la sesión de verdad.
 *
 * BORRAR LA COOKIE NO ES CERRAR SESIÓN
 * Si solo se borra la cookie del navegador, el token sigue siendo válido: quien
 * lo haya copiado (un log, una captura, un portátil compartido) puede seguir
 * usándolo hasta que caduque. Aquí se BORRA LA FILA de la base, así que el token
 * deja de valer para todo el mundo, no solo para este navegador.
 *
 * Auditoría del Mensaje 3: el panel enlazaba a este endpoint y no existía.
 */
import type { APIRoute } from 'astro';
import { getDb } from '../../../lib/server/db';
import {
  verifySession,
  originAllowed,
  sessionIdHash,
  SESSION_COOKIE,
  CSRF_COOKIE,
} from '../../../lib/server/admin-auth';

export const prerender = false;

const redirect = (cookies?: string | string[]): Response => {
  const headers: Record<string, string> = {
    location: '/ca/admin/',
    'cache-control': 'no-store',
    'referrer-policy': 'no-referrer',
  };
  if (cookies) headers['set-cookie'] = Array.isArray(cookies) ? cookies.join(', ') : cookies;
  return new Response(null, { status: 303, headers });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!originAllowed(request))
    return new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });

  const db = getDb();
  const session = await verifySession(cookies, db);

  if (session.ok) {
    /* Revocación REAL: se borra la fila, no solo la cookie. Se borra por
       `id_hash`, que es lo único que la base conoce (nunca el id en claro). */
    const [id] = session.value.split('.');
    if (id) {
      await db.execute({
        sql: 'DELETE FROM admin_sessions WHERE id_hash = ?',
        args: [sessionIdHash(id)],
      });
    }
  }

  /* La cookie se borra siempre, haya sesión o no: el efecto es el mismo
     (ninguna sesión válida) y así no se filtra si había una. */
  const cleared = `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
  /* También se borra el token CSRF: si quedara, un formulario viejo seguiría
     intentando usarlo y daría 403 en lugar de un error claro de sesión. */
  const clearedCsrf = `${CSRF_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
  return redirect([cleared, clearedCsrf]);
};
