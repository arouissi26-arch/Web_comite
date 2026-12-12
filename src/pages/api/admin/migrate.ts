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
import {
  existeColumnaPasswordHash,
  getDb,
  migrate,
  tablasCreadas,
  type MigrationResult,
} from '../../../lib/server/db';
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

  /*
   * ═══════════════════════════════════════════════════════════════════════
   * EL BUCLE QUE DEJABA LA WEB INSERVIBLE
   * ═══════════════════════════════════════════════════════════════════════
   *
   * Este endpoint exigía sesión. Una sesión vive en `admin_sessions`. Y esa
   * tabla la crea... esta migración. Resultado, en una base recién creada:
   *
   *   · Sin tablas no se puede iniciar sesión.
   *   · Sin sesión no se puede migrar.
   *   · Sin migrar no hay tablas.
   *
   * El panel se quedaba inutilizable PARA SIEMPRE. La única salida era la
   * terminal, que es justo lo que este endpoint existía para evitar.
   *
   * LA EXCEPCIÓN, Y POR QUÉ ES SEGURA
   * Si NO existe la tabla de miembros, se permite migrar sin sesión. Es la
   * primera puesta en marcha: no hay nada que proteger todavía, no hay ningún
   * miembro al que suplantar y no hay datos que tocar. En cuanto las tablas
   * existen, esta puerta se cierra: la comprobación de sesión vuelve a ser
   * obligatoria, y `migrate()` es idempotente, así que aquí no hay forma de
   * reaplicar ni de alterar lo que ya está.
   *
   * El token CSRF se sigue exigiendo SIEMPRE, también en la primera vez: el
   * formulario del panel lo pinta. Una petición fabricada desde otro sitio no
   * lo tiene.
   */
  const hayTablas = await tablasCreadas(db);

  /*
   * ═══════════════════════════════════════════════════════════════════════
   * SEGUNDO BUCLE SIN SALIDA: TABLAS SÍ, COLUMNA NUEVA NO
   * ═══════════════════════════════════════════════════════════════════════
   *
   * Con la migración 0006 se añadió `password_hash` a `committee_members`.
   * Si el despliegue llega antes de que nadie pulse «aplicar migraciones», la
   * base queda en este estado:
   *
   *   · `committee_members` EXISTE (así que `tablasCreadas` dice «sí»).
   *   · `password_hash` NO existe.
   *   · Sin esa columna, crear la cuenta de propietario falla con error.
   *   · Este endpoint exigía sesión... y la sesión solo puede existir si ya
   *     hay una cuenta, que es justo lo que no se puede crear.
   *
   * El usuario veía «No s'ha pogut crear la compte» y no había ningún botón
   * que lo arreglara. El panel se quedaba bloqueado.
   *
   * LA SALIDA: si falta alguna columna que una migración añade, la base está a
   * medias y esto es una PUESTA AL DÍA, no una operación normal. Se permite
   * migrar sin sesión con la misma condición de antes (token CSRF contra la
   * cookie, que una página de otro sitio no puede leer). `migrate()` es
   * idempotente: solo añade lo que falta y no toca lo que ya está.
   *
   * En cuanto la base está completa, esta puerta se cierra y vuelve a exigir
   * sesión.
   */
  const faltaColumnaDePropietario = hayTablas ? !(await existeColumnaPasswordHash(db)) : false;
  const necesitaPuestaAlDia = !hayTablas || faltaColumnaDePropietario;

  const session = hayTablas && !necesitaPuestaAlDia ? await verifySession(cookies, db) : null;

  if (!necesitaPuestaAlDia && !session?.ok) {
    return new Response(null, { status: 401, headers: { 'cache-control': 'no-store' } });
  }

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

  if (session && session.ok) {
    if (!(await verifyCsrf(db, session.value, parsed.data.csrf))) return forbidden();
  } else {
    /*
     * Primera puesta en marcha: no hay sesión en la base contra la que
     * comparar. Se exige que el token llegue y que COINCIDA con la cookie
     * CSRF que emitió el servidor; una petición de otro sitio no puede leer
     * esa cookie (SameSite=Strict, HttpOnly).
     */
    const previo = cookies.get('admin_csrf')?.value ?? '';
    if (!previo || parsed.data.csrf !== previo) return forbidden();
  }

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
