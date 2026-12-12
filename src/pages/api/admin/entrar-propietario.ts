/**
 * POST /api/admin/entrar-propietario — entrar con NOMBRE y CONTRASEÑA.
 *
 * POR QUÉ ESTE ENDPOINT
 * El dueño de la web no tiene correo (el dominio no está comprado) y no usa
 * terminal. Con magic link no podía entrar; con la contraseña de emergencia
 * entraba pero SIN NOMBRE, y una sesión sin nombre no puede aprobar un
 * comunicado. Aquí entra como un miembro de verdad: con su nombre, su rol
 * `admin` y su contraseña.
 *
 * DEFENSAS (las mismas que el login de emergencia, o más)
 *   · Origin estricto.
 *   · Rate limit por IP ANTES de comprobar nada: 5 intentos / 15 min.
 *   · scrypt en tiempo constante.
 *   · Misma respuesta para «no existe», «nombre mal» y «contraseña mal»: no se
 *     puede averiguar si la cuenta existe.
 *   · Solo una cuenta de este tipo, así que no hay enumeración de usuarios.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../../lib/server/db';
import {
  createSessionForMember,
  CSRF_COOKIE,
  originAllowed,
  verificarPropietario,
} from '../../../lib/server/admin-auth';
import { consume } from '../../../lib/server/rate-limit';

export const prerender = false;

const MAX_BODY_BYTES = 4 * 1024;

const input = z.object({
  name: z.string().trim().min(2).max(80),
  password: z.string().min(1).max(200),
});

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

/**
 * UN SOLO FALLO POSIBLE. Campos vacíos, nombre inexistente y contraseña
 * incorrecta llevan TODOS a la misma dirección: desde fuera no se puede
 * averiguar si la cuenta existe ni qué parte estaba mal.
 */
const FALLO = { error: '1', mode: 'owner' } as const;

/** `/ca` o `/es`, y nada más: llega de un formulario y no se confía. */
function prefijo(lang: string): string {
  return lang === 'es' ? '/es' : '/ca';
}

export const POST: APIRoute = async ({ request }) => {
  if (!originAllowed(request))
    return new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return new Response(null, { status: 413, headers: { 'cache-control': 'no-store' } });
  }

  const campos = await (async (): Promise<Record<string, string> | 'too_large' | 'unreadable'> => {
    try {
      const texto = await request.text();
      if (texto.length > MAX_BODY_BYTES) return 'too_large';
      return Object.fromEntries(new URLSearchParams(texto));
    } catch {
      return 'unreadable';
    }
  })();

  if (campos === 'too_large')
    return new Response(null, { status: 413, headers: { 'cache-control': 'no-store' } });

  const lang = campos !== 'unreadable' && campos['lang'] === 'es' ? 'es' : 'ca';
  /* Un error de lectura del cuerpo NO dice «contraseña mal»: dice que falló. */
  if (campos === 'unreadable') return redirect(`${prefijo(lang)}/admin/?error=1`);

  const parsed = input.safeParse({
    name: String(campos['name'] ?? ''),
    password: String(campos['password'] ?? ''),
  });
  if (!parsed.success)
    return redirect(`${prefijo(lang)}/admin/?error=${FALLO.error}&mode=${FALLO.mode}`);

  const db = getDb();
  const ip = request.headers.get('x-real-ip') ?? 'unknown';

  /* El límite va ANTES: probar contraseñas es lo que hay que frenar. */
  const limit = await consume(db, ip, {
    scope: 'admin_login',
    limit: 5,
    windowSeconds: 15 * 60,
  });
  if (!limit.allowed) {
    return new Response(null, {
      status: 429,
      headers: { 'cache-control': 'no-store', 'retry-after': String(limit.retryAfterSeconds) },
    });
  }

  const cuenta = await verificarPropietario(db, parsed.data.name, parsed.data.password);
  if (!cuenta) return redirect(`${prefijo(lang)}/admin/?error=${FALLO.error}&mode=${FALLO.mode}`);

  /*
   * SESIÓN CON NOMBRE. Esta es la diferencia con la contraseña de emergencia:
   * `memberId` viaja con la sesión, así que aprobar un comunicado firmará con
   * el nombre de esta persona y podrá gestionar miembros.
   */
  const session = await createSessionForMember(db, cuenta.memberId);
  const cookie = [
    `${session.name}=${session.value}`,
    'HttpOnly',
    'Secure',
    'SameSite=Strict',
    `Path=${session.options.path}`,
    `Max-Age=${session.options.maxAge}`,
  ].join('; ');
  const csrf = [
    `${CSRF_COOKIE}=${session.csrfToken}`,
    'HttpOnly',
    'Secure',
    'SameSite=Strict',
    `Path=${session.options.path}`,
    `Max-Age=${session.options.maxAge}`,
  ].join('; ');

  return redirect(`${prefijo(lang)}/admin/`, [cookie, csrf]);
};
