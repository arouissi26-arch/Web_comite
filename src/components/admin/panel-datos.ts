/**
 * panel-datos.ts — TODO lo que el panel necesita saber, en un solo sitio.
 *
 * ── POR QUÉ EXISTE ESTE ARCHIVO ────────────────────────────────────────────
 *
 * El panel era UNA página de 1.900 líneas con ocho secciones por ancla. El
 * usuario pidió lo contrario: que cada cosa del menú tenga SU PROPIA página,
 * con su espacio y su cuidado.
 *
 * El peligro evidente de partir una página en ocho es repetir la comprobación
 * de sesión ocho veces y olvidarla en una. La regla de este proyecto ya estaba
 * escrita en la cabecera del panel original: «trece secciones con su propia
 * ruta significan trece sitios donde olvidar la comprobación de sesión».
 *
 * Así que la comprobación NO se copia: se llama. Cada página hace
 * `await cargarPanel(contexto)` y recibe, o los datos, o la orden de pintar
 * la pantalla de entrada. Es imposible que una página se salte la sesión
 * porque no hay ninguna página que no pase por aquí.
 *
 * ── QUÉ NO HACE ────────────────────────────────────────────────────────────
 *
 * No pinta nada. Devuelve datos y estados; el dibujo es de cada página.
 */

import { resumenVaga } from '../../lib/server/comunicat-manual';
import type { AstroCookies } from 'astro';
import { tryGetDb, tablasCreadas, type Db } from '../../lib/server/db';
import {
  verifySession,
  CSRF_COOKIE,
  nuevoCsrfSuelto,
  hashDeEmergencia,
} from '../../lib/server/admin-auth';
import { approvalState } from '../../lib/server/approvals';
import { listMembers, findMemberById } from '../../lib/server/members';

/** Resultado de comprobar que se puede usar la base de datos. */
export type EstadoDb =
  | { readonly ok: true; readonly db: Db; readonly faltanTablas: boolean }
  | { readonly ok: false; readonly motivo: string; readonly faltanTablas: false };

export interface DatosBase {
  readonly estadoDb: EstadoDb;
  readonly session: Awaited<ReturnType<typeof verifySession>>;
  readonly csrfToken: string;
  readonly me: { readonly id: string; readonly name: string; readonly role: string } | null;
  readonly members: Awaited<ReturnType<typeof listMembers>>;
  /** Primera vez: no hay ningún miembro dado de alta. */
  readonly noMembersYet: boolean;
  readonly tieneEmergencia: boolean;
  /** `true` cuando hay que pintar la pantalla de entrada en vez del panel. */
  readonly hayQueEntrar: boolean;
}

/**
 * Comprueba base de datos, sesión, CSRF y quién eres. Una llamada, un sitio.
 *
 * Devuelve además `hayQueEntrar`: si es `true`, la página no debe pintar su
 * contenido. Se deja como dato en vez de lanzar una redirección para que cada
 * página pueda decidir (la de entrada, por ejemplo, no redirige).
 */
export async function cargarPanel(cookies: AstroCookies): Promise<DatosBase> {
  const dbResult = tryGetDb();
  const estadoDb: EstadoDb = dbResult.ok
    ? { ok: true, db: dbResult.db, faltanTablas: !(await tablasCreadas(dbResult.db)) }
    : { ok: false, motivo: dbResult.reason, faltanTablas: false };

  const db = dbResult.ok
    ? dbResult.db
    : ({ execute: () => Promise.reject(new Error(dbResult.reason)) } as unknown as Db);

  /*
   * Sin base no hay sesión posible: se trata como «no configurado», no como
   * «no autenticado», para no pedir un correo que no se podría comprobar.
   */
  const session = estadoDb.ok
    ? await verifySession(cookies, db)
    : ({ ok: false } as Awaited<ReturnType<typeof verifySession>>);

  /*
   * CSRF: el token de la cookie. Se genera SIEMPRE, también antes de entrar,
   * porque el formulario de crear la contraseña de emergencia (primera vez)
   * también lo exige. Sin él, la primera puesta en marcha no se puede hacer.
   */
  const csrfToken = cookies.get(CSRF_COOKIE)?.value ?? nuevoCsrfSuelto();

  let me: DatosBase['me'] = null;
  let members: DatosBase['members'] = [];
  if (session.ok && estadoDb.ok) {
    if (session.memberId) {
      const m = await findMemberById(db, session.memberId);
      if (m) me = { id: m.id, name: m.name, role: m.role };
    }
    if (me?.role === 'admin') members = await listMembers(db);
  }

  /*
   * ¿La base está vacía? Solo entonces se ofrece crear el primer
   * administrador. Se pregunta sin sesión a propósito: es la única forma de
   * que alguien pueda entrar por primera vez.
   *
   * Un `let` con `catch` que asigna false es una trampa: si la consulta va
   * bien y luego se entra en el catch por cualquier motivo, el formulario
   * desaparece sin decir nada. Se resuelve con una función de una sola vez.
   */
  const noMembersYet = await (async () => {
    if (!estadoDb.ok || estadoDb.faltanTablas) return false;
    try {
      const c = await estadoDb.db.execute({
        sql: 'SELECT COUNT(*) AS n FROM committee_members',
      });
      return Number(c.rows[0]?.['n'] ?? 0) === 0;
    } catch {
      /* Tabla inexistente (migraciones sin aplicar): no se ofrece nada. */
      return false;
    }
  })();

  const tieneEmergencia = Boolean(await hashDeEmergencia(db));

  return {
    estadoDb,
    session,
    csrfToken,
    me,
    members,
    noMembersYet,
    tieneEmergencia,
    hayQueEntrar: !(session.ok && estadoDb.ok),
  };
}

/* ═══════════════════════════════════════════════════════════════════════════
   BORRADORES
   ═══════════════════════════════════════════════════════════════════════════ */

export interface BorradorPendiente {
  readonly id: string;
  readonly titulo: string;
  readonly numero: number | null;
  readonly year: number | null;
  readonly createdAt: string;
  readonly expiresAt: string;
  readonly valid: number;
  readonly required: number;
  /** Cuántas aprobaciones se hicieron sobre una versión anterior del texto. */
  readonly stale: number;
  readonly canPublish: boolean;
  readonly approvers: string;
  readonly cuerpoCa: string;
  readonly cuerpoEs: string;
  /** Ficha del calendario que se publicará a la vez, o vacío. */
  readonly vaga: readonly string[];
}

/**
 * Borradores esperando los tres síes.
 *
 * Se pide el estado de aprobación de cada uno: es una consulta por borrador y
 * como mucho hay 20. Sin eso, el panel no puede decir cuántos síes faltan, y
 * el botón «Publicar» estaría habilitado siempre aunque no se pudiera.
 */
export async function cargarBorradores(db: Db): Promise<BorradorPendiente[]> {
  const res = await db.execute({
    sql: "SELECT id, title_ca, body_ca, body_es, strike_patched, number, year, created_at, expires_at, content_hash FROM comunicat_drafts WHERE status = 'pending_approval' ORDER BY created_at DESC LIMIT 20",
    args: [],
  });
  return Promise.all(
    res.rows.map(async (r: Record<string, unknown>) => {
      const st = await approvalState(db, String(r['id']), String(r['content_hash'] ?? ''));
      return {
        id: String(r['id']),
        titulo: String(r['title_ca'] ?? ''),
        numero: r['number'] === null || r['number'] === undefined ? null : Number(r['number']),
        year: r['year'] === null || r['year'] === undefined ? null : Number(r['year']),
        createdAt: String(r['created_at'] ?? ''),
        expiresAt: String(r['expires_at'] ?? ''),
        valid: st.valid,
        required: st.required,
        stale: st.stale,
        canPublish: st.canPublish,
        approvers: st.approvers.map((a: { name: string }) => a.name).join(', '),
        cuerpoCa: String(r['body_ca'] ?? ''),
        cuerpoEs: String(r['body_es'] ?? ''),
        vaga: r['strike_patched'] ? resumenVaga(String(r['strike_patched'])) : [],
      };
    }),
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   SUSCRIPTORES
   ═══════════════════════════════════════════════════════════════════════════ */

export interface SerieDia {
  readonly dia: string;
  readonly total: number;
}

export interface DatosSuscriptores {
  readonly total: number;
  readonly pendientes: number;
  readonly supresiones: number;
  readonly porIdioma: ReadonlyArray<{ readonly lang: string; readonly total: number }>;
  readonly pedidas: readonly SerieDia[];
  readonly confirmadas: readonly SerieDia[];
  readonly envios: ReadonlyArray<{ readonly status: string; readonly total: number }>;
  readonly recientes: ReadonlyArray<{
    readonly estado: string;
    readonly lang: string;
    readonly creado: string;
    readonly confirmado: string | null;
  }>;
  readonly error: string | null;
}

/**
 * Rellena los días que falten con cero.
 *
 * Sin esto, una serie de dos días se dibujaría como si fueran dos meses
 * seguidos: la gráfica miente si el eje salta días en silencio.
 */
export function completarDias(dias: readonly SerieDia[], cuantos = 14): SerieDia[] {
  const mapa = new Map(dias.map((d) => [d.dia, d.total]));
  const salida: SerieDia[] = [];
  const hoy = new Date();
  for (let i = cuantos - 1; i >= 0; i--) {
    const d = new Date(hoy);
    d.setUTCDate(d.getUTCDate() - i);
    const clave = d.toISOString().slice(0, 10);
    salida.push({ dia: clave, total: mapa.get(clave) ?? 0 });
  }
  return salida;
}

/* ── Visitas ─────────────────────────────────────────────────────────────── */

export interface DatosVisitas {
  /** Visitas por día (últimos 30), con ceros en los días sin datos. */
  readonly dias: ReadonlyArray<{ dia: string; visitas: number; unicos: number }>;
  readonly hoy: number;
  readonly sieteDias: number;
  readonly treintaDias: number;
  /** Suma de los únicos de cada día: NO son personas distintas (ver nota). */
  readonly unicosHoy: number;
  readonly paginas: ReadonlyArray<{ page: string; visitas: number; unicos: number }>;
  readonly porIdioma: ReadonlyArray<{ lang: string; total: number }>;
  readonly eventos: ReadonlyArray<{ kind: string; total: number }>;
  /** Visitantes distintos (30 días) de quien aceptó la cookie. */
  readonly conCookie: number;
  /** De ellos, los que volvieron en 2 o más días distintos. */
  readonly conCookieVuelven: number;
  readonly primerDia: string | null;
  readonly ultimoDia: string | null;
  readonly error: string | null;
}

/**
 * Todo lo del panel de visitas.
 *
 * PRIVACIDAD: solo agregados. `visitor_hash` se usa para CONTAR; no se
 * devuelve ni se muestra. Sin cookie cambia cada día (el HMAC lleva la fecha);
 * con la cookie aceptada es estable, y solo entonces se cuentan «los que
 * vuelven».
 */
export async function cargarVisitas(db: Db): Promise<DatosVisitas> {
  const vacio: DatosVisitas = {
    dias: [],
    hoy: 0,
    sieteDias: 0,
    treintaDias: 0,
    unicosHoy: 0,
    paginas: [],
    porIdioma: [],
    eventos: [],
    conCookie: 0,
    conCookieVuelven: 0,
    primerDia: null,
    ultimoDia: null,
    error: null,
  };
  try {
    const desde = "date('now', '-29 days')";
    const [porDia, paginas, idiomas, eventos, meta, cookies] = await Promise.all([
      db.execute({
        sql: `SELECT day_date AS dia, SUM(count) AS visitas, COUNT(DISTINCT visitor_hash) AS unicos
                FROM page_views WHERE kind = 'view' AND day_date >= ${desde}
               GROUP BY day_date ORDER BY day_date`,
        args: [],
      }),
      db.execute({
        sql: `SELECT page, SUM(count) AS visitas, COUNT(DISTINCT visitor_hash) AS unicos
                FROM page_views WHERE kind = 'view' AND day_date >= ${desde}
               GROUP BY page ORDER BY visitas DESC, page LIMIT 10`,
        args: [],
      }),
      db.execute({
        sql: `SELECT substr(page, 2, 2) AS lang, SUM(count) AS n
                FROM page_views WHERE kind = 'view' AND day_date >= ${desde}
               GROUP BY lang`,
        args: [],
      }),
      db.execute({
        sql: `SELECT kind, SUM(count) AS n FROM page_views
               WHERE kind <> 'view' AND day_date >= ${desde} GROUP BY kind`,
        args: [],
      }),
      db.execute({
        sql: 'SELECT MIN(day_date) AS primero, MAX(day_date) AS ultimo FROM page_views',
        args: [],
      }),
      /* Solo huellas de quien aceptó la cookie (prefijo «k»): son estables
         entre días. Se cuentan, no se devuelven. */
      db.execute({
        sql: `SELECT COUNT(*) AS distintos,
                     COALESCE(SUM(CASE WHEN dias >= 2 THEN 1 ELSE 0 END), 0) AS vuelven
                FROM (SELECT COUNT(DISTINCT day_date) AS dias
                        FROM page_views
                       WHERE kind = 'view' AND visitor_hash LIKE 'k%' AND day_date >= ${desde}
                       GROUP BY visitor_hash)`,
        args: [],
      }),
    ]);

    const mapa = new Map(
      (porDia.rows as Array<Record<string, unknown>>).map((r) => [
        String(r['dia']),
        { visitas: Number(r['visitas'] ?? 0), unicos: Number(r['unicos'] ?? 0) },
      ]),
    );
    const dias: Array<{ dia: string; visitas: number; unicos: number }> = [];
    const hoyUtc = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(hoyUtc);
      d.setUTCDate(d.getUTCDate() - i);
      const clave = d.toISOString().slice(0, 10);
      dias.push({ dia: clave, ...(mapa.get(clave) ?? { visitas: 0, unicos: 0 }) });
    }
    const suma = (lista: typeof dias): number => lista.reduce((t, d) => t + d.visitas, 0);
    const ultimoDelDia = dias[dias.length - 1];

    return {
      dias,
      hoy: ultimoDelDia?.visitas ?? 0,
      unicosHoy: ultimoDelDia?.unicos ?? 0,
      sieteDias: suma(dias.slice(-7)),
      treintaDias: suma(dias),
      paginas: (paginas.rows as Array<Record<string, unknown>>).map((r) => ({
        page: String(r['page']),
        visitas: Number(r['visitas'] ?? 0),
        unicos: Number(r['unicos'] ?? 0),
      })),
      porIdioma: (idiomas.rows as Array<Record<string, unknown>>).map((r) => ({
        lang: String(r['lang']),
        total: Number(r['n'] ?? 0),
      })),
      eventos: (eventos.rows as Array<Record<string, unknown>>).map((r) => ({
        kind: String(r['kind']),
        total: Number(r['n'] ?? 0),
      })),
      conCookie: Number(cookies.rows[0]?.['distintos'] ?? 0),
      conCookieVuelven: Number(cookies.rows[0]?.['vuelven'] ?? 0),
      primerDia: meta.rows[0]?.['primero'] ? String(meta.rows[0]['primero']) : null,
      ultimoDia: meta.rows[0]?.['ultimo'] ? String(meta.rows[0]['ultimo']) : null,
      error: null,
    };
  } catch {
    return {
      ...vacio,
      error:
        'No s’han pogut llegir les visites. Si és una base nova, aplica les migracions des de «Migracions».',
    };
  }
}

/**
 * Todo lo del panel de suscriptores.
 *
 * PRIVACIDAD: no se selecciona NI UN correo. Solo agregados (cuántos, en qué
 * idioma, en qué día). Ni siquiera se traen los hashes: el panel no necesita
 * saber quién es quién para dibujar una barra.
 */
export async function cargarSuscriptores(db: Db): Promise<DatosSuscriptores> {
  try {
    const [tot, idiomas, altas, confirmadas, sups, envios, recientes] = await Promise.all([
      db.execute({
        sql: 'SELECT status, COUNT(*) AS n FROM subscribers GROUP BY status',
        args: [],
      }),
      db.execute({ sql: 'SELECT lang, COUNT(*) AS n FROM subscribers GROUP BY lang', args: [] }),
      db.execute({
        sql: `SELECT substr(created_at, 1, 10) AS dia, COUNT(*) AS n
                FROM subscribers
               WHERE created_at >= date('now', '-13 days')
               GROUP BY dia ORDER BY dia`,
        args: [],
      }),
      db.execute({
        sql: `SELECT substr(confirmed_at, 1, 10) AS dia, COUNT(*) AS n
                FROM subscribers
               WHERE confirmed_at IS NOT NULL AND confirmed_at >= date('now', '-13 days')
               GROUP BY dia ORDER BY dia`,
        args: [],
      }),
      db.execute({ sql: 'SELECT COUNT(*) AS n FROM suppressions', args: [] }),
      db.execute({
        sql: 'SELECT status, COUNT(*) AS n FROM email_sends GROUP BY status',
        args: [],
      }),
      db.execute({
        sql: `SELECT status, lang, created_at, confirmed_at
                FROM subscribers ORDER BY created_at DESC LIMIT 8`,
        args: [],
      }),
    ]);

    let total = 0;
    let pendientes = 0;
    for (const r of tot.rows as Array<Record<string, unknown>>) {
      const n = Number(r['n'] ?? 0);
      if (String(r['status']) === 'confirmed') total += n;
      else pendientes += n;
    }

    return {
      total,
      pendientes,
      supresiones: Number(sups.rows[0]?.['n'] ?? 0),
      porIdioma: idiomas.rows.map((r: Record<string, unknown>) => ({
        lang: String(r['lang']),
        total: Number(r['n'] ?? 0),
      })),
      pedidas: altas.rows.map((r: Record<string, unknown>) => ({
        dia: String(r['dia']),
        total: Number(r['n'] ?? 0),
      })),
      confirmadas: confirmadas.rows.map((r: Record<string, unknown>) => ({
        dia: String(r['dia']),
        total: Number(r['n'] ?? 0),
      })),
      envios: envios.rows.map((r: Record<string, unknown>) => ({
        status: String(r['status']),
        total: Number(r['n'] ?? 0),
      })),
      recientes: recientes.rows.map((r: Record<string, unknown>) => ({
        estado: String(r['status']),
        lang: String(r['lang']),
        creado: String(r['created_at']),
        confirmado: r['confirmed_at'] ? String(r['confirmed_at']) : null,
      })),
      error: null,
    };
  } catch {
    /*
     * Si la tabla no existe (base a medio migrar) se avisa en llano, no se
     * revienta la página entera por una gráfica.
     */
    return {
      total: 0,
      pendientes: 0,
      supresiones: 0,
      porIdioma: [],
      pedidas: [],
      confirmadas: [],
      envios: [],
      recientes: [],
      error: 'No s’han pogut llegir les subscripcions. Potser falta aplicar una migració.',
    };
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   MENÚ
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Las secciones del panel, ahora cada una en su página.
 *
 * Antes: 14 entradas en el menú y 8 secciones reales. Ocho enlaces no llevaban
 * a ninguna parte. Ahora `ruta` es obligatoria en el tipo: si alguien añade
 * una entrada sin página, TypeScript lo para antes de que llegue a producción.
 */
export interface SeccionPanel {
  readonly id: string;
  readonly label: string;
  /** Ruta completa de la página. */
  readonly ruta: string;
  /** Una línea que explica qué se hace ahí. Se usa en el índice. */
  readonly resumen: string;
  /** `dia`: lo que se hace a menudo. `ajustos`: lo que se toca de vez en cuando. */
  readonly grupo: 'dia' | 'ajustos';
}

export const SECCIONES_PANEL: readonly SeccionPanel[] = [
  {
    id: 'compose',
    label: 'Escriure un comunicat',
    ruta: '/ca/admin/nou-comunicat/',
    resumen: 'Es desa com a esborrany. No surt a la web fins que té tres síes.',
    grupo: 'dia',
  },
  {
    id: 'drafts',
    label: 'Comunicats per aprovar',
    ruta: '/ca/admin/esborranys/',
    resumen: 'Dona el teu sí o publica els que ja en tenen tres.',
    grupo: 'dia',
  },
  {
    id: 'strikes',
    label: 'Vagues detectades',
    ruta: '/ca/admin/vagues/',
    resumen: 'Anuncis nous a la web del sindicat.',
    grupo: 'dia',
  },
  {
    id: 'notices',
    label: 'Enviar un avís',
    ruta: '/ca/admin/avisos/',
    resumen: 'Un correu a tothom qui s’ha subscrit.',
    grupo: 'dia',
  },
  {
    id: 'subscribers',
    label: 'Subscriptors',
    ruta: '/ca/admin/subscriptors/',
    resumen: 'Quantes persones volen rebre els avisos.',
    grupo: 'dia',
  },
  {
    id: 'visits',
    label: 'Visites',
    ruta: '/ca/admin/visites/',
    resumen: 'Quanta gent entra a la web, sense cookies.',
    grupo: 'dia',
  },
  {
    id: 'chat',
    label: 'Xat',
    ruta: '/ca/admin/xat/',
    resumen: 'Encendre o apagar el xat informatiu.',
    grupo: 'dia',
  },
  {
    id: 'members',
    label: 'Membres del comitè',
    ruta: '/ca/admin/membres/',
    resumen: 'Qui pot entrar i aprovar.',
    grupo: 'ajustos',
  },
  {
    id: 'requirements',
    label: 'Requisits del centre',
    ruta: '/ca/admin/requisits/',
    resumen: 'El text que s’afegeix a cada comunicat.',
    grupo: 'ajustos',
  },
  {
    id: 'config',
    label: 'Configuració',
    ruta: '/ca/admin/configuracio/',
    resumen: 'Què li falta a la web per funcionar.',
    grupo: 'ajustos',
  },
  {
    id: 'migracions',
    label: 'Base de dades',
    ruta: '/ca/admin/migracions/',
    resumen: 'Preparar-la quan està buida o a mitges.',
    grupo: 'ajustos',
  },
  {
    id: 'session',
    label: 'Tancar sessió',
    ruta: '/ca/admin/sessio/',
    resumen: 'Sortir en aquest navegador.',
    grupo: 'ajustos',
  },
] as const;

/* ═══════════════════════════════════════════════════════════════════════════
   EL GUARDIÁN DE ACCESO
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Si no hay sesión, devuelve la respuesta de redirección; si la hay, `null`.
 *
 * ── POR QUÉ NO BASTA CON REDIRIGIR DENTRO DEL COMPONENTE ───────────────────
 *
 * Se probó primero: `return Astro.redirect(...)` dentro del componente del
 * armazón. No funciona. En Astro, un `return` en el frontmatter de un
 * componente solo sale DE ESE COMPONENTE: la página sigue renderizando y
 * sirve un HTML vacío con código 200. Comprobado con curl: 200 y cuerpo de
 * una sola línea.
 *
 * Por eso el guardián vive aquí y lo llama CADA PÁGINA antes de pintar. Sigue
 * siendo una sola función, así que no hay ocho copias de la comprobación; pero
 * el `return` ocurre en la página, que es donde Astro sí lo respeta.
 */
export function guardiaDeAcceso(datos: DatosBase, destino = '/ca/admin/'): Response | null {
  if (!datos.hayQueEntrar) return null;
  return new Response(null, { status: 302, headers: { Location: destino } });
}
