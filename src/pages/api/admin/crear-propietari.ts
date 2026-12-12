/**
 * POST /api/admin/crear-propietari — CREA LA CUENTA DE PROPIETARIO (primera vez).
 *
 * POR QUÉ EXISTE
 * El dueño de la web no tiene correo y no usa terminal. Antes, para tener una
 * cuenta con nombre solo había `npm run admin:hash` (terminal) o el magic link
 * (correo). Ninguna de las dos le sirve. Esta pantalla es la única manera de
 * que el panel quede usable por él mismo.
 *
 * CUÁNDO SE PUEDE USAR
 * Solo mientras NO exista la cuenta. En cuanto existe, este endpoint no hace
 * nada y devuelve a la pantalla de entrada: si no, cualquiera podría
 * reescribir el nombre y la contraseña del administrador.
 *
 * DEFENSAS
 *   · Origin estricto (igual que el resto de endpoints del panel).
 *   · CSRF contra la cookie `admin_csrf`, obligatorio: es una acción que crea
 *     credenciales y la página la sirve el propio panel.
 *   · Rate limit por IP, para no convertir esto en un ariete.
 *   · Contraseña de 12 caracteres mínimo, repetida y comprobada en el servidor.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../../lib/server/db';
import {
  createSessionForMember,
  crearCuentaPropietario,
  CSRF_COOKIE,
  cuentaPropietario,
  originAllowed,
} from '../../../lib/server/admin-auth';
import { consume } from '../../../lib/server/rate-limit';

export const prerender = false;

const MAX_BODY_BYTES = 4 * 1024;

const input = z
  .object({
    name: z.string().trim().min(2).max(80),
    password: z.string().min(12).max(200),
    password2: z.string().min(12).max(200),
  })
  .refine((v) => v.password === v.password2, { path: ['password2'] });

/** `/ca` o `/es`; llega de un formulario y no se confía. */
const prefijo = (lang: string): string => (lang === 'es' ? '/es' : '/ca');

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

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!originAllowed(request))
    return new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return new Response(null, { status: 413, headers: { 'cache-control': 'no-store' } });
  }

  let campos: Record<string, string>;
  try {
    const texto = await request.text();
    if (texto.length > MAX_BODY_BYTES) {
      return new Response(null, { status: 413, headers: { 'cache-control': 'no-store' } });
    }
    campos = Object.fromEntries(new URLSearchParams(texto));
  } catch {
    return redirect('/ca/admin/?owner=error');
  }

  const lang = campos['lang'] === 'es' ? 'es' : 'ca';

  /* CSRF antes que nada: crear credenciales no se hace desde otra web. */
  const enviado = String(campos['csrf'] ?? '');
  const esperado = cookies.get(CSRF_COOKIE)?.value ?? '';
  if (!esperado || enviado !== esperado) {
    return new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });
  }

  const parsed = input.safeParse(campos);
  if (!parsed.success) {
    /* Se distingue el motivo: «corta» no es lo mismo que «no coinciden». */
    const corta = parsed.error.issues.some((i) => i.path[0] === 'password');
    return redirect(`${prefijo(lang)}/admin/?owner=${corta ? 'short' : 'mismatch'}`);
  }

  const db = getDb();

  /*
   * SOLO LA PRIMERA VEZ. Si ya hay cuenta, esto no es un alta: es un intento
   * de apropiarse de ella, y se corta aquí sin tocar nada.
   */
  if ((await cuentaPropietario(db)) !== null) {
    return redirect(`${prefijo(lang)}/admin/`);
  }

  const limit = await consume(db, request.headers.get('x-real-ip') ?? 'unknown', {
    scope: 'admin_owner_signup',
    limit: 5,
    windowSeconds: 15 * 60,
  });
  if (!limit.allowed) {
    return new Response(null, {
      status: 429,
      headers: { 'cache-control': 'no-store', 'retry-after': String(limit.retryAfterSeconds) },
    });
  }

  let cuenta;
  try {
    cuenta = await crearCuentaPropietario(db, parsed.data.name, parsed.data.password);
  } catch (error) {
    /*
     * NO TODO FALLO ES «NO S'HA POGUT CREAR LA COMPTE».
     *
     * El caso que bloqueó al usuario: la base tiene las tablas pero todavía no
     * la columna `password_hash` (migración 0006 sin aplicar). Aquí se
     * devolvía `?owner=error` y la pantalla decía «torna-ho a provar», que es
     * un consejo inútil porque reintentar no arregla nada.
     *
     * Ahora se distingue: si el error es de esquema, se manda a la pantalla de
     * puesta al día (`?owner=base`), que enseña el botón que SÍ lo arregla.
     */
    const mensaje = error instanceof Error ? error.message : String(error);
    const esDeEsquema = /no column|no such column|password_hash|no such table/i.test(mensaje);
    return redirect(`${prefijo(lang)}/admin/?owner=${esDeEsquema ? 'base' : 'error'}`);
  }

  /* Se entra directamente: quien acaba de crear su cuenta no tiene que repetir. */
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
