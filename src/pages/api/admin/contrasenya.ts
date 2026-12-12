/**
 * POST /api/admin/contrasenya — CREA O CAMBIA LA CONTRASEÑA DE EMERGENCIA.
 *
 * POR QUÉ EXISTE
 * La contraseña de emergencia solo se podía crear con `npm run admin:hash`, un
 * script de terminal, y luego pegar el hash en Vercel. Quien no usa la terminal
 * —que es exactamente quien usa este panel— no podía configurarla NUNCA: el
 * formulario aparecía, se escribía la contraseña y no pasaba nada, porque el
 * servidor no tenía con qué compararla.
 *
 * QUIÉN PUEDE HACERLO
 *   · PRIMERA VEZ (no hay contraseña): cualquiera que llegue a la página de
 *     entrada. Es la única ventana para dejar el panel usable, y solo dura
 *     hasta que la primera contraseña existe. Se exige CSRF contra la cookie
 *     `admin_csrf`, igual que la primera migración.
 *   · DESPUÉS: hace falta una sesión de ADMINISTRADOR. Nadie de fuera puede
 *     cambiarla.
 *
 * LO QUE SE GUARDA
 * El hash `scrypt` en la tabla `settings`, NUNCA la contraseña. La variable de
 * entorno `ADMIN_PASSWORD_HASH`, si existe, sigue teniendo prioridad; eso se
 * explica en el panel para que nadie se quede mirando por qué no cambia.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../../lib/server/db';
import {
  CSRF_COOKIE,
  guardarContrasenaDeEmergencia,
  hashDeEmergencia,
  originAllowed,
  verifySession,
} from '../../../lib/server/admin-auth';

export const prerender = false;

/** Dos contraseñas y un idioma: 4 KB sobra. */
const MAX_BODY_BYTES = 4 * 1024;

const input = z
  .object({
    password: z.string().min(12).max(200),
    password2: z.string().min(12).max(200),
    lang: z.enum(['ca', 'es']).catch('ca'),
  })
  .refine((v) => v.password === v.password2, { path: ['password2'] });

const redirect = (location: string): Response =>
  new Response(null, {
    status: 303,
    headers: { location, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' },
  });

/** `/ca` o `/es`; el valor llega de un formulario y no se confía en él. */
const prefijo = (lang: string): string => (lang === 'es' ? '/es' : '/ca');

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!originAllowed(request)) {
    return new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });
  }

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
    return redirect(`${prefijo('ca')}/admin/?pass=error`);
  }

  const lang = campos['lang'] === 'es' ? 'es' : 'ca';
  const parsed = input.safeParse(campos);

  if (!parsed.success) {
    /* Las dos no coinciden, o son cortas: se dice, no se calla. */
    /*
     * Orden del aviso: primero «es corta», después «no coinciden». Al revés,
     * escribir «corta» en los dos campos decía «no coinciden», que es falso y
     * despista: sí coinciden, lo que pasa es que son cortas.
     */
    const corta = parsed.error.issues.some((i) => i.path[0] === 'password');
    const motivo = corta ? 'short' : 'mismatch';
    return redirect(`${prefijo(lang)}/admin/?pass=${motivo}`);
  }

  const db = getDb();

  /*
   * ¿PRIMERA VEZ O CAMBIO?
   * Se decide por si YA existe una contraseña, no por si hay sesión: si hay
   * contraseña y no hay sesión, esto es un cambio y hay que estar dentro.
   */
  const yaHay = (await hashDeEmergencia(db)) !== null;

  if (yaHay) {
    const sesion = await verifySession(cookies, db);
    if (!sesion.ok) {
      return new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });
    }
    /* Cambiar la contraseña es cosa de administradores, no de miembros. */
    if (sesion.memberId) {
      const fila = await db.execute({
        sql: 'SELECT role FROM committee_members WHERE id = ?',
        args: [sesion.memberId],
      });
      if (fila.rows[0]?.['role'] !== 'admin') {
        return new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });
      }
    }
  } else {
    /*
     * PRIMERA VEZ: se exige el token CSRF contra la cookie, igual que en la
     * primera migración. Una página de otro sitio no puede leer esa cookie
     * (HttpOnly + SameSite=Strict), así que no puede crear la contraseña.
     */
    const enviado = String(campos['csrf'] ?? '');
    const cookie = cookies.get(CSRF_COOKIE)?.value ?? '';
    if (!cookie || enviado !== cookie) {
      return new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });
    }
  }

  await guardarContrasenaDeEmergencia(db, parsed.data.password);
  return redirect(`${prefijo(lang)}/admin/?pass=ok`);
};
