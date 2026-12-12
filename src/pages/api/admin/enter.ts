/**
 * GET /api/admin/enter?t=<token> — consume el enlace de entrada.
 *
 * ES UN GET A PROPÓSITO.
 * La persona pulsa el enlace desde su correo. Un clic en el correo es un GET, y
 * no se puede convertir en POST sin pedirle que vuelva a confirmar en una
 * página intermedia, que es justo lo que se quiere evitar en un formulario de
 * entrada.
 *
 * ESO CHOCA CON «CERO MUTACIONES POR GET», Y SE RESUELVE ASÍ:
 *   · Lo único que se modifica es el propio token (se marca usado) y la fila de
 *     sesión que se crea a continuación. Nada de datos del sitio.
 *   · El token es de un solo uso y de 32 bytes aleatorios: no se puede
 *     adivinar, y quien lo tenga ya podría entrar de todos modos.
 *   · No hay `Referer` ni cookies de terceros en juego: el enlace llega por
 *     correo, no desde una página.
 *   · Se responde con `303` a la misma URL sin token, para que un «recargar»
 *     no reutilice nada y no quede el token en el historial largo.
 *
 * Sin token, sin cookie, sin sesión previa: es la puerta de entrada.
 */
import type { APIRoute } from 'astro';
import { getDb } from '../../../lib/server/db';
import { consumeLoginToken } from '../../../lib/server/members';
import { createSessionForMember } from '../../../lib/server/admin-auth';

export const prerender = false;

const redirect = (location: string, cookies?: string | string[]): Response => {
  const headers: Record<string, string> = {
    location,
    'cache-control': 'no-store',
    'referrer-policy': 'no-referrer',
  };
  if (cookies) headers['set-cookie'] = Array.isArray(cookies) ? cookies.join(', ') : cookies;
  return new Response(null, { status: 303, headers });
};

export const GET: APIRoute = async ({ url }) => {
  const token = url.searchParams.get('t') ?? '';

  /* Sin token no se hace nada: ni consulta, ni error detallado. */
  if (token.length < 20 || token.length > 200) {
    return redirect('/ca/admin/?link=invalid');
  }

  const db = getDb();
  const result = await consumeLoginToken(db, token);

  if (!result.ok) {
    /* Tres motivos, un solo mensaje: decir «caducado» o «ya usado» no aporta
       nada a quien tiene el enlace legítimo y sí informa a quien prueba. */
    return redirect('/ca/admin/?link=invalid');
  }

  const session = await createSessionForMember(db, result.member.id);

  const sessionCookie = [
    `${session.name}=${session.value}`,
    'HttpOnly',
    'Secure',
    'SameSite=Strict',
    `Path=${session.options.path}`,
    `Max-Age=${session.options.maxAge}`,
  ].join('; ');

  const csrfCookie = [
    `${session.csrfCookieName}=${session.csrfToken}`,
    'HttpOnly',
    'Secure',
    'SameSite=Strict',
    `Path=${session.options.path}`,
    `Max-Age=${session.options.maxAge}`,
  ].join('; ');

  return redirect('/ca/admin/', [sessionCookie, csrfCookie]);
};
