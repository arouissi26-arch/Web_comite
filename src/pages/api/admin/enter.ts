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
  const headers = new Headers({
    location,
    'cache-control': 'no-store',
    'referrer-policy': 'no-referrer',
  });
  /*
   * UNA CABECERA `Set-Cookie` POR COOKIE.
   *
   * Aquí se hacía `cookies.join(', ')`, y eso está MAL: cuando hay más de una
   * cookie, el navegador recibe una sola cabecera con las dos pegadas por
   * comas. La sintaxis de `Set-Cookie` NO admite comas como separador —la coma
   * pertenece a la fecha de `Expires`—, así que la descarta o la corta donde no
   * debe. Consecuencia medida: al entrar con nombre y contraseña se guardaba
   * `admin_csrf` y se PERDÍA `ccv_admin`, la sesión. El panel parecía abierto un
   * instante; cualquier acción después respondía 401 o 403.
   *
   * `Headers.append` emite una cabecera por llamada, que es lo correcto.
   */
  for (const cookie of cookies ? (Array.isArray(cookies) ? cookies : [cookies]) : []) {
    headers.append('set-cookie', cookie);
  }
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
