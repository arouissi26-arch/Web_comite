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
import { createSession, verifyPassword, originAllowed } from '../../../lib/server/admin-auth';
import { consume } from '../../../lib/server/rate-limit';

export const prerender = false;

/** Una contraseña son decenas de bytes. */
const MAX_BODY_BYTES = 4 * 1024;

const input = z.object({
  password: z.string().min(1).max(200),
});

const redirect = (location: string, cookies?: string | string[]): Response => {
  const headers: Record<string, string> = {
    location,
    'cache-control': 'no-store',
    'referrer-policy': 'no-referrer',
  };
  if (cookies) headers['set-cookie'] = Array.isArray(cookies) ? cookies.join(', ') : cookies;
  return new Response(null, { status: 303, headers });
};

/** Igual que el panel: si falla, se vuelve al formulario. Nunca se explica por qué. */
const failure = (): Response => redirect('/ca/admin/?error=1');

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
  const password = await (async (): Promise<string | 'too_large' | 'unreadable'> => {
    try {
      const text = await request.text();
      if (text.length > MAX_BODY_BYTES) return 'too_large';
      return String(new URLSearchParams(text).get('password') ?? '');
    } catch {
      return 'unreadable';
    }
  })();
  if (password === 'too_large') {
    return new Response(null, { status: 413, headers: { 'cache-control': 'no-store' } });
  }
  if (password === 'unreadable') return failure();

  const parsed = input.safeParse({ password });
  if (!parsed.success) return failure();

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

  const stored = process.env['ADMIN_PASSWORD_HASH']?.trim();
  /* Sin hash configurado, NADIE entra. Fallar cerrado, no abierto. */
  if (!stored) return failure();

  if (!(await verifyPassword(parsed.data.password, stored))) return failure();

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

  return redirect('/ca/admin/', [cookie, csrfCookie]);
};
