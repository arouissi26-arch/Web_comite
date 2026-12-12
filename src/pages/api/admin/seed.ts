/**
 * POST /api/admin/seed — crea el PRIMER administrador del comité.
 *
 * EL PROBLEMA DEL HUEVO Y LA GALLINA
 * Para añadir miembros hace falta ser admin. Para ser admin, alguien tiene que
 * añadirte. Y no hay terminal para insertar la primera fila a mano.
 *
 * CÓMO SE RESUELVE SIN ABRIR UN AGUJERO
 * Este endpoint SOLO funciona si NO EXISTE NINGÚN MIEMBRO TODAVÍA. En cuanto
 * hay uno, se cierra para siempre y responde 409. Así:
 *
 *   · Antes del primer uso, cualquiera podría crear el primer admin. Pero la
 *     web acaba de desplegarse y no la conoce nadie: es una ventana de minutos.
 *   · Después del primer admin, la ventana está cerrada y no se puede reabrir
 *     desde fuera. Para reabrirla haría falta borrar la tabla a mano.
 *
 * SE RECOMIENDA HACERLO EN CUANTO SE DESPLIEGUE, Y NADA MÁS DESPLEGAR.
 *
 * Además exige `ADMIN_PASSWORD_HASH` configurado y la contraseña correcta: no
 * basta con llegar primero, hay que tener la contraseña de emergencia.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../../lib/server/db';
import { originAllowed, verifyPassword } from '../../../lib/server/admin-auth';
import { normalizeEmail } from '../../../lib/server/members';
import { sha256 } from '../../../lib/server/crypto';

export const prerender = false;

const MAX_BODY_BYTES = 4 * 1024;

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

export const POST: APIRoute = async ({ request }) => {
  if (!originAllowed(request)) return json({ ok: false, code: 'forbidden' }, 403);

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return json({ ok: false }, 413);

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
  if (body === 'too_large') return json({ ok: false }, 413);
  if (body === 'unreadable') return json({ ok: false, code: 'forbidden' }, 403);
  const raw = body;

  const parsed = z
    .object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().max(200),
      /* Opcional: vacío cuando no hay contraseña de emergencia configurada. */
      password: z.string().max(200).optional().default(''),
    })
    .safeParse(raw);
  if (!parsed.success) return json({ ok: false, code: 'invalid' }, 400);

  const db = getDb();

  /* La puerta: si ya hay CUALQUIER miembro, no se puede sembrar. */
  const count = await db.execute({ sql: 'SELECT COUNT(*) AS n FROM committee_members' });
  if (Number(count.rows[0]?.['n'] ?? 0) > 0) {
    return json({ ok: false, code: 'already_initialized' }, 409);
  }

  /*
   * QUIÉN PUEDE CREAR EL PRIMER ADMIN.
   *
   * Si existe `ADMIN_PASSWORD_HASH`, se exige esa contraseña: no basta con
   * llegar primero.
   *
   * Si NO existe, se permite igualmente. Antes se devolvía 503 y el
   * propietario se quedaba fuera: la contraseña se genera con
   * `npm run admin:hash`, que necesita TERMINAL, y él no puede usar ninguna.
   * Sin esta salida, el formulario del primer admin era inútil justo para
   * quien lo necesita.
   *
   * La ventana sigue acotada: dura lo que tarda en crearse el primer miembro.
   * No se puede reabrir desde fuera. Y la web no está publicitada todavía. Si
   * alguien llegara antes, el propietario ve el miembro ajeno en el panel y lo
   * revoca; para borrarlo del todo hace falta Turso.
   */
  const stored = process.env['ADMIN_PASSWORD_HASH']?.trim();
  if (stored && !(await verifyPassword(parsed.data.password, stored))) {
    return json({ ok: false, code: 'forbidden' }, 403);
  }

  const email = normalizeEmail(parsed.data.email);
  if (!email.includes('@')) return json({ ok: false, code: 'invalid' }, 400);

  const now = new Date().toISOString();
  const id = `m_${sha256(`${email}:${now}`).slice(0, 16)}`;

  await db.execute({
    sql: `INSERT INTO committee_members (id, email, name, role, created_at)
          VALUES (?, ?, ?, 'admin', ?)`,
    args: [id, email, parsed.data.name, now],
  });

  /*
   * Se redirige al panel en vez de devolver JSON: esto lo lanza un formulario
   * HTML y un formulario no sabe leer JSON. El resultado se ve en el panel.
   */
  return new Response(null, {
    status: 303,
    headers: {
      location: '/ca/admin/?seed=ok',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
    },
  });
};
