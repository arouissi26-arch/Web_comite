/**
 * POST /api/admin/login — entrada al panel.
 *
 * POR QUÉ ESTE ARCHIVO EXISTE (auditoría del Mensaje 3)
 * El panel enlazaba a `/api/admin/login` y ese endpoint NO EXISTÍA. El panel era
 * inutilizable: no había forma de entrar. Esto no es una mejora, es un defecto
 * reparado.
 *
 * ESTE ES EL ÚNICO ENDPOINT DE ADMIN SIN SESIÓN PREVIA — y tiene que serlo, o
 * nadie podría entrar nunca. Por eso acumula todas las defensas:
 *   · Origin estricto (se rechaza si no viene del propio sitio).
 *   · Rate limit por IP seudonimizada (5 intentos / 15 min).
 *   · Comparación scrypt en tiempo constante.
 *   · Respuesta idéntica para «contraseña mal» y «falta configuración»:
 *     no se filtra si el panel está configurado o no.
 *   · Sin distinguir usuario: solo hay una contraseña, no hay enumeración.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../../lib/server/db';
import {
  createSession,
  originAllowed,
  verificarContrasenaDeEmergencia,
} from '../../../lib/server/admin-auth';
import { consume } from '../../../lib/server/rate-limit';

export const prerender = false;

/** Una contraseña son decenas de bytes. */
const MAX_BODY_BYTES = 4 * 1024;

const input = z.object({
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
 * Vuelta al formulario, EN EL IDIOMA EN EL QUE SE ESTABA.
 * Antes estaba fijo a `/ca/admin/`: quien entraba desde `/es/admin/` acababa en
 * catalán, y encima sin ningún aviso. El idioma sale del campo `lang` del
 * formulario (lo pinta el panel), no de la cabecera `Referer`, que puede no
 * venir.
 */
const failure = (lang: string): Response => redirect(`${prefijo(lang)}/admin/?error=1`);

/** `/ca` o `/es`, y nada más: el valor llega de un formulario y no se confía. */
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

  /*
   * El formulario es un <form> HTML: urlencoded y con tope de tamaño.
   * La contraseña se extrae con un valor de retorno único (antes: `let
   * password = ''` que el linter señala como asignación no usada).
   */
  const campos = await (async (): Promise<Record<string, string> | 'too_large' | 'unreadable'> => {
    try {
      const texto = await request.text();
      if (texto.length > MAX_BODY_BYTES) return 'too_large';
      return Object.fromEntries(new URLSearchParams(texto));
    } catch {
      return 'unreadable';
    }
  })();
  if (campos === 'too_large') {
    return new Response(null, { status: 413, headers: { 'cache-control': 'no-store' } });
  }
  if (campos === 'unreadable') return failure('ca');

  /* El idioma viene del formulario; cualquier otra cosa cae en catalán. */
  const lang = campos['lang'] === 'es' ? 'es' : 'ca';
  const password = String(campos['password'] ?? '');

  const parsed = input.safeParse({ password });
  if (!parsed.success) return failure(lang);

  const db = getDb();
  const ip = request.headers.get('x-real-ip') ?? 'unknown';

  /* Rate limit ANTES de verificar la contraseña: si no, se puede probar
     contraseñas ilimitadas y el límite no sirve de nada. */
  const limit = await consume(db, ip, { scope: 'admin_login', limit: 5, windowSeconds: 15 * 60 });
  if (!limit.allowed) {
    return new Response(null, {
      status: 429,
      headers: { 'cache-control': 'no-store', 'retry-after': String(limit.retryAfterSeconds) },
    });
  }

  /*
   * EL HASH PUEDE VENIR DEL ENTORNO O DE LA TABLA `settings`.
   * Antes solo del entorno, y ese hash solo se podía generar con un script de
   * terminal: quien no la usa no podía configurar esta contraseña nunca, y el
   * botón no hacía nada. Sin ninguno de los dos, NADIE entra (fallar cerrado).
   */
  if (!(await verificarContrasenaDeEmergencia(db, parsed.data.password))) return failure(lang);

  const session = await createSession(db);
  const cookie = [
    `${session.name}=${session.value}`,
    'HttpOnly',
    'Secure',
    'SameSite=Strict',
    `Path=${session.options.path}`,
    `Max-Age=${session.options.maxAge}`,
  ].join('; ');

  /*
   * SEGUNDA COOKIE CON EL TOKEN CSRF.
   *
   * Antes el token se generaba, se guardaba su HMAC y se TIRABA: el panel no
   * podía enviarlo, y `/api/admin/toggle` tenía que aceptar peticiones sin
   * token. Con esto el formulario puede llevar el token y la ruta puede
   * exigirlo.
   *
   * ¿Por qué es seguro que esté en una cookie accesible por el servidor?
   *   1. Es `HttpOnly`: JavaScript de la página NO puede leerla.
   *   2. Es `SameSite=Strict`: otro sitio no la envía.
   *   3. No basta por sí sola: hay que tener además la cookie de sesión
   *      (que va firmada y se valida contra la base en cada petición).
   *   4. `admin.astro` es `prerender=false` y la lee EN EL SERVIDOR para
   *      pintarla en el formulario; nunca llega al HTML de otro origen.
   */
  const csrfCookie = [
    `${session.csrfCookieName}=${session.csrfToken}`,
    'HttpOnly',
    'Secure',
    'SameSite=Strict',
    `Path=${session.options.path}`,
    `Max-Age=${session.options.maxAge}`,
  ].join('; ');

  return redirect(`${prefijo(lang)}/admin/`, [cookie, csrfCookie]);
};
