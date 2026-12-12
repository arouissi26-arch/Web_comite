/**
 * POST /api/admin/toggle — interruptores en vivo (kill switch del chat).
 *
 * POR QUÉ ESTE ENDPOINT EXISTE (auditoría del Mensaje 3)
 * El panel ofrece «Apagar el xat» y el formulario apuntaba a este endpoint, que
 * no existía. El kill switch estaba implementado en la LECTURA
 * (`isChatEnabled`) pero no había forma de CAMBIARLO desde la interfaz.
 *
 * LAS CLAVES ESTÁN EN UNA ALLOWLIST
 * No es un «guarda lo que te manden en `key`»: si lo fuera, cualquiera con
 * sesión podría escribir cualquier ajuste del sistema con cualquier valor. Solo
 * se aceptan las claves declaradas aquí y solo los valores declarados aquí.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../../lib/server/db';
import { verifySession, verifyCsrf, originAllowed } from '../../../lib/server/admin-auth';

export const prerender = false;

const MAX_BODY_BYTES = 2 * 1024;

/** Clave → valores admitidos. Añadir una clave exige editar este mapa. */
export const TOGGLES = {
  chat_enabled: new Set(['0', '1']),
} as const;

type ToggleKey = keyof typeof TOGGLES;

const input = z.object({
  key: z.string().min(1).max(40),
  value: z.string().min(1).max(10),
  csrf: z.string().min(1).max(200),
});

/*
 * Después de cambiar un interruptor se vuelve A SU PÁGINA, no al índice.
 * El interruptor del xat vive en `/ca/admin/xat/`: devolver a la portada
 * obligaría a buscar el resultado dos veces. El destino se deduce de la clave,
 * con una lista cerrada (nadie controla la URL desde el formulario).
 */
const DESTINO_POR_CLAVE: Record<string, string> = {
  chat_enabled: '/ca/admin/xat/',
};

const redirect = (clave: string): Response =>
  new Response(null, {
    status: 303,
    headers: {
      location: DESTINO_POR_CLAVE[clave] ?? '/ca/admin/',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
    },
  });

const forbidden = (): Response =>
  new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });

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

  const parsed = input.safeParse(raw);
  if (!parsed.success) return forbidden();

  /*
   * CSRF OBLIGATORIO.
   *
   * Antes era opcional («si viene, se verifica») porque el panel no tenía
   * forma de obtener el token: `createSession` lo generaba y lo tiraba. Eso
   * dejaba la ruta defendida solo por Origin + SameSite=Strict, que funciona
   * pero depende de que el navegador no tenga ninguna fisura con `SameSite`.
   *
   * Ya no: `login` emite el token en una cookie `HttpOnly` y `admin.astro` lo
   * pinta en el formulario. Sin token válido, 403. Un `curl` con la cookie de
   * sesión robada pero sin token tampoco pasa.
   */
  if (!(await verifyCsrf(db, session.value, parsed.data.csrf))) {
    return forbidden();
  }

  const key = parsed.data.key as ToggleKey;
  if (!(key in TOGGLES)) return forbidden();
  if (!TOGGLES[key].has(parsed.data.value)) return forbidden();

  /* UPSERT: encender y apagar son el mismo camino. `updated_at` deja rastro de
     cuándo se tocó, sin guardar quién (no hay usuarios, solo una contraseña). */
  await db.execute({
    sql: `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
          ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [key, parsed.data.value, new Date().toISOString()],
  });

  return redirect(key);
};
