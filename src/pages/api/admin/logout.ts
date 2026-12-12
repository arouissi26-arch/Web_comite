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
  const headers = new Headers({
    location: '/ca/admin/',
    'cache-control': 'no-store',
    'referrer-policy': 'no-referrer',
  });
  /*
   * UNA CABECERA `Set-Cookie` POR COOKIE.
   *
   * Aquí se hacía `cookies.join(', ')`, y eso está MAL: cuando hay más de una
   * cookie, el navegador recibe una sola cabecera con las dos pegadas por
   * comas. La sintaxis de `Set-Cookie` NO admite comas como separador —la coma
   * pertenece a la fecha de `Expires`—, así que descarta la cabecera entera o
   * la corta donde no debe. Consecuencia medida: al entrar con nombre y
   * contraseña se guardaba `admin_csrf` y se PERDÍA `ccv_admin`, la sesión.
   *
   * `Headers.append` emite una cabecera por llamada, que es lo correcto.
   */
  for (const cookie of cookies ? (Array.isArray(cookies) ? cookies : [cookies]) : []) {
    headers.append('set-cookie', cookie);
  }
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
