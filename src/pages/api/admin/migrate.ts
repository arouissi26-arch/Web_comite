/**
 * POST /api/admin/migrate — aplica las migraciones desde el navegador.
 *
 * POR QUÉ ESTE ENDPOINT EXISTE
 * El usuario no puede usar la terminal. Las migraciones se aplicaban con
 * `npm run db:migrate`, que necesita una shell y acceso al sistema de ficheros.
 * Sin esa vía, la base de datos se queda creada pero vacía: todos los endpoints
 * fallan con «no such table» y no hay forma de arreglarlo desde la web.
 *
 * CÓMO SE PROTEGE
 *   · Exige sesión de admin válida (cookie firmada, verificada en cada petición).
 *   · Exige token CSRF obligatorio (igual que `toggle`).
 *   · Exige Origin estricto.
 *   · Solo POST. Un GET no toca nada (cero mutaciones por GET/HEAD).
 *   · Es IDEMPOTENTE: `migrate()` comprueba una tabla de control y no
 *     reaplica lo ya aplicado.
 *
 * CÓMO SE APAGA
 * Una vez aplicadas las migraciones, este endpoint deja de ser útil. Se puede
 * desactivar con `MIGRATIONS_ENABLED=false` en el entorno. No se borra el
 * archivo porque, si se añade una migración nueva en el futuro, es la única
 * forma de aplicarla sin terminal.
 *
 * LO QUE NO HACE
 * No muestra el SQL ejecutado, no devuelve la cadena de conexión, y no dice
 * nada de la base que no sea «aplicadas» o «error».
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb, migrate, type MigrationResult } from '../../../lib/server/db';
import { verifySession, verifyCsrf, originAllowed } from '../../../lib/server/admin-auth';

export const prerender = false;

const MAX_BODY_BYTES = 4 * 1024;

const forbidden = (): Response =>
  new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });

const redirect = (location: string): Response =>
  new Response(null, {
    status: 303,
    headers: { location, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' },
  });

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

  const parsed = z.object({ csrf: z.string().min(1).max(200) }).safeParse(raw);
  if (!parsed.success) return forbidden();

  if (!(await verifyCsrf(db, session.value, parsed.data.csrf))) return forbidden();

  /* Se puede apagar sin tocar el código. */
  if (process.env['MIGRATIONS_ENABLED'] === 'false') {
    return redirect('/ca/admin/?migrate=disabled');
  }

  try {
    const result: MigrationResult = await migrate(db);
    /*
     * NUNCA se devuelven nombres de tabla ni SQL. Una lista de tablas es un
     * mapa del esquema y no hace falta para saber si ha ido bien.
     */
    /*
     * Se redirige al panel en vez de devolver JSON: esto lo lanza un formulario
     * HTML y un formulario no sabe leer JSON. El resultado se ve en el panel.
     */
    const n = result.applied.length;
    return redirect(`/ca/admin/?migrate=${n > 0 ? 'ok' : 'uptodate'}`);
  } catch (err) {
    /* El mensaje puede contener SQL: se registra en servidor, no se devuelve. */
    console.error(
      '[migrate] fallo al aplicar migraciones:',
      err instanceof Error ? err.message : 'unknown',
    );
    return redirect('/ca/admin/?migrate=error');
  }
};
