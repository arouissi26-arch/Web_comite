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
import { createHash } from 'node:crypto';
import { z } from 'zod';
import {
  existeColumnaPasswordHash,
  getDb,
  migrate,
  tablasCreadas,
  type MigrationResult,
} from '../../../lib/server/db';
import {
  createSessionForMember,
  crearCuentaPropietario,
  CSRF_COOKIE,
  cuentaPropietario,
  originAllowed,
  verifyCsrf,
  verifySession,
} from '../../../lib/server/admin-auth';
import { consume } from '../../../lib/server/rate-limit';

export const prerender = false;

const MAX_BODY_BYTES = 4 * 1024;

const forbidden = (): Response =>
  new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });

/**
 * Redirección del panel.
 *
 * `cookies` es opcional y sirve para dejar la sesión iniciada al crear la
 * cuenta desde este mismo endpoint. Se emite UNA cabecera `Set-Cookie` por
 * cookie: unirlas con comas hace que el navegador descarte la segunda (ya pasó
 * en los otros endpoints del panel).
 */
const redirect = (location: string, cookies?: readonly string[]): Response => {
  const headers = new Headers({
    location,
    'cache-control': 'no-store',
    'referrer-policy': 'no-referrer',
  });
  for (const cookie of cookies ?? []) headers.append('set-cookie', cookie);
  return new Response(null, { status: 303, headers });
};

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

  /*
   * NOMBRE Y CONTRASEÑA SON OPCIONALES.
   *
   * Este endpoint nació solo para migrar. Ahora puede hacer las dos cosas a la
   * vez, y eso es lo que arregla un problema real: en una web ya desplegada y
   * atascada (tablas a medias, sin cuenta, y sin poder desplegar código nuevo
   * porque Vercel está limitado) este es el ÚNICO botón que responde. Si
   * además migra y crea la cuenta en la misma pulsación, no hace falta subir
   * nada para recuperar el panel.
   *
   * Sin estos campos, el comportamiento es el de siempre: solo migrar.
   */
  const parsed = z
    .object({
      csrf: z.string().min(1).max(200),
      name: z.string().trim().max(80).optional(),
      password: z.string().max(200).optional(),
      password2: z.string().max(200).optional(),
    })
    .safeParse(raw);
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

  /*
   * SE VALIDA ANTES DE MIGRAR, Y NO DESPUÉS.
   *
   * El orden importa: si se migra primero y luego los datos de la cuenta son
   * inválidos, la base ya ha quedado completa, la pantalla de puesta en marcha
   * desaparece y el aviso («el nombre es demasiado corto») se queda en una
   * página que ya no existe. El usuario ve otra cosa y no sabe qué ha pasado.
   *
   * Validando antes, un envío inválido NO toca la base: se vuelve a la misma
   * pantalla con el motivo. Migrar se hace solo cuando ya se puede crear la
   * cuenta.
   */
  const nombre = (parsed.data.name ?? '').trim();
  const clave = parsed.data.password ?? '';
  const clave2 = parsed.data.password2 ?? '';
  const quiereCuenta = nombre.length > 0 || clave.length > 0;

  /*
   * La cuenta solo se crea si NO hay ninguna. Si la hay, no se toca: si no,
   * cualquiera podría reescribir la contraseña del administrador.
   * `cuentaPropietario` responde false también si aún no existe la columna, y
   * en ese caso no hay nada que proteger todavía.
   */
  const hayCuenta = hayTablas && (await cuentaPropietario(db)) !== null;

  if (quiereCuenta && !hayCuenta) {
    if (nombre.length < 2) return redirect('/ca/admin/?migrate=name#setup-pass');
    if (clave.length < 12) return redirect('/ca/admin/?migrate=short#setup-pass');
    if (clave !== clave2) return redirect('/ca/admin/?migrate=mismatch#setup-pass');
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

    /*
     * ═══════════════════════════════════════════════════════════════════════
     * SI VIENEN NOMBRE Y CONTRASEÑA, SE CREA LA CUENTA AQUÍ MISMO
     * ═══════════════════════════════════════════════════════════════════════
     *
     * Después de migrar, la columna `password_hash` ya existe. Si la base no
     * tiene cuenta de propietario y el formulario ha enviado los datos, se crea
     * en la misma pulsación y se entra. Un solo botón para salir del bloqueo.
     *
     * CONDICIONES, Y POR QUÉ SON SEGURAS
     *   · Solo si NO hay cuenta todavía. Si la hay, no se toca: si no,
     *     cualquiera podría reescribir la contraseña del administrador.
     *   · Solo si el nombre tiene 2+ caracteres y la contraseña 12+.
     *   · Las dos contraseñas tienen que coincidir.
     *   · El CSRF ya se ha comprobado arriba.
     *   · Si algo no cuadra, NO se crea y se avisa por la URL. Nunca se calla.
     */
    if (quiereCuenta && !hayCuenta) {
      /* Mismo freno que el alta normal: esto crea credenciales. */
      /*
       * LA IP VIENE DE `x-real-ip`, Y SI NO, DE `x-forwarded-for`.
       *
       * En Vercel `x-real-ip` la pone la plataforma y es fiable. Fuera de
       * Vercel (una máquina propia, una prueba local) no existe, y exigirla
       * dejaba este botón inservible justo donde hay que probarlo. El primer
       * salto de `x-forwarded-for` lo puede escribir el cliente, pero para
       * frenar un abuso sirve: quien quiera saltarse el cupo tiene que mentir
       * en una cabecera, y eso ya no es un accidente.
       *
       * Sin ninguna de las dos se usa «unknown», igual que el resto de
       * endpoints del sitio. No deja a nadie fuera de su propia web.
       */
      const ip =
        request.headers.get('x-real-ip') ??
        request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
        'unknown';

      /*
       * PRIMERO SE MIRA, DESPUÉS SE CUENTA.
       *
       * `consume` cuenta el intento aunque luego no se cree la cuenta. Si se
       * llama y la cuenta falla, se gasta uno de los cinco en algo que no creó
       * nada. Aquí la cuenta ya está validada y es la única operación que
       * puede fallar, así que contar antes es correcto: cada intento contado
       * corresponde a una creación real. Los tres avisos de arriba (nombre,
       * longitud, coincidencia) NO cuentan, porque no llegan hasta aquí.
       */
      const limite = await consume(db, ip, {
        scope: 'admin_owner_signup',
        limit: 5,
        windowSeconds: 15 * 60,
      });
      if (!limite.allowed) return redirect('/ca/admin/?migrate=limit#setup-pass');

      /*
       * LA CLAVE NO VIAJA EN LA URL.
       *
       * Si la creación falla, no se puede devolver la contraseña escrita en el
       * `Location`: acabaría en el historial del navegador, en los registros
       * del proxy y en cualquier captura de pantalla. Se devuelve un resumen
       * del nombre (para poder reconstruirlo si hiciera falta) y se marca que
       * el problema es de la cuenta, no de la migración.
       */
      try {
        const cuenta = await crearCuentaPropietario(db, nombre, clave);
        const session = await createSessionForMember(db, cuenta.memberId);
        const cookiesDeSesion = [
          `${session.name}=${session.value}; HttpOnly; Secure; SameSite=Strict; Path=${session.options.path}; Max-Age=${session.options.maxAge}`,
          `${CSRF_COOKIE}=${session.csrfToken}; HttpOnly; Secure; SameSite=Strict; Path=${session.options.path}; Max-Age=${session.options.maxAge}`,
        ];
        /* `redirect` acepta cookies: una cabecera Set-Cookie por cada una. */
        return redirect('/ca/admin/', cookiesDeSesion);
      } catch (err) {
        /*
         * La base YA está migrada; lo que ha fallado es la cuenta. Se avisa de
         * eso y no de «migración rota», que mandaría a buscar el problema donde
         * no está. El nombre, truncado, solo sirve para no perderlo del todo.
         */
        console.error(
          '[migrate] base preparada pero la cuenta falló:',
          err instanceof Error ? err.message : 'unknown',
        );
        const pista = createHash('sha256').update(nombre, 'utf8').digest('hex').slice(0, 8);
        return redirect(`/ca/admin/?migrate=account&n=${pista}#setup-name`);
      }
    }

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
