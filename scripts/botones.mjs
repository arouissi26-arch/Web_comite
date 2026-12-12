/**
 * botones.mjs — PULSA TODOS LOS BOTONES DEL PANEL, UNO POR UNO.
 *
 * POR QUÉ EXISTE
 * Mirar una captura no prueba que un botón funcione. El botón de la contraseña
 * de emergencia parecía correcto en la captura y no entraba: el servidor
 * respondía `?error=1` y la página no mostraba nada. Esto recorre cada
 * formulario del panel contra el servidor real y comprueba el EFECTO.
 *
 * Criterio: un botón está bien si después de pulsarlo pasa ALGO VISIBLE para
 * quien lo usa (un aviso, un cambio de estado) y no un silencio.
 *
 * Uso: node scripts/botones.mjs
 * Requiere el servidor en :4321 y una sesión (lo hace todo este mismo script).
 */
import { readFileSync } from 'node:fs';

const BASE = 'http://127.0.0.1:4321';

/* Entorno igual que el servidor. */
for (const linea of readFileSync(new URL('../.env.desarrollo', import.meta.url), 'utf8').split(
  '\n',
)) {
  const m = linea.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] ??= m[2];
}
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

let cookies = {};
const cookieHeader = () =>
  Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');

function guardar(res) {
  for (const c of res.headers.getSetCookie?.() ?? []) {
    const [kv] = c.split(';');
    const i = kv.indexOf('=');
    if (i > 0) cookies[kv.slice(0, i)] = kv.slice(i + 1);
  }
}

async function post(path, body, extra = {}) {
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      origin: BASE,
      cookie: cookieHeader(),
      ...extra,
    },
    body: new URLSearchParams(body).toString(),
    redirect: 'manual',
  });
  guardar(res);
  const html = res.status === 303 ? await seguimiento(res) : await res.text();
  return { res, html, location: res.headers.get('location') ?? '' };
}

async function get(path) {
  const res = await fetch(BASE + path, { headers: { cookie: cookieHeader() }, redirect: 'manual' });
  guardar(res);
  return { res, html: await res.text() };
}

/** Sigue un 303 como haría el navegador y devuelve el HTML de destino. */
async function seguimiento(res) {
  const dest = res.headers.get('location');
  if (!dest) return '';
  const r = await fetch(new URL(dest, BASE), { headers: { cookie: cookieHeader() } });
  return r.text();
}

/**
 * Aviso visible para la persona.
 *
 * Se busca en TODO el HTML, no solo en el primer `adm-msg`: el aviso de la
 * contraseña está dentro de un `<details>` (plegado), y el del resultado de
 * crearla usa `?pass=`. Buscar solo el primero daba falsos negativos.
 */
function aviso(html) {
  const todos = [...html.matchAll(/class="adm-msg[^"]*"[^>]*>([\s\S]{0,220}?)</g)]
    .map((m) =>
      m[1]
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter((t) => t.length > 3);
  return todos.length ? todos[0].slice(0, 110) : null;
}

const resultados = [];
function apuntar(nombre, ok, detalle) {
  resultados.push({ nombre, ok, detalle });
  console.log(`${ok ? '  OK ' : '  ✗  '} ${nombre} — ${detalle}`);
}

console.log('\n═══ BOTONES DEL PANEL ═══\n');

/* ── 0. Partir de cero: sin contraseña de emergencia ───────────────────── */
const db0 = await import('../src/lib/server/db.ts').then((m) => m.getDb());
await db0.execute("DELETE FROM settings WHERE key = 'admin_password_hash'");
await db0.execute('DELETE FROM admin_sessions');
/*
 * También el contador de intentos: este script prueba el login varias veces
 * seguidas y el límite (5 cada 15 min, que está BIEN puesto) lo bloqueaba.
 * En producción ese límite no se toca.
 */
await db0.execute("DELETE FROM rate_limits WHERE scope = 'admin_login'");

/* ── 1. Crear la contraseña de emergencia desde el panel ───────────────── */
console.log('1. Crear la contraseña de emergencia (sin terminal)');
{
  /* Sin sesión: es la primera vez. Se necesita el token CSRF de la cookie. */
  const pagina = await get('/ca/admin/');
  const csrf = cookies['admin_csrf'] ?? '';
  const hayFormulario = pagina.html.includes('/api/admin/contrasenya');

  const corta = await post('/api/admin/contrasenya', {
    csrf,
    lang: 'ca',
    password: 'corta',
    password2: 'corta',
  });
  const avisoCorta = aviso(corta.html);
  apuntar(
    'rechaza contraseña corta',
    Boolean(avisoCorta),
    avisoCorta ? `sale «${avisoCorta}»` : `fue a ${corta.location} sin aviso`,
  );

  const distintas = await post('/api/admin/contrasenya', {
    csrf,
    lang: 'ca',
    password: 'una-contrasena-larga',
    password2: 'otra-contrasena-larga',
  });
  apuntar(
    'rechaza si no coinciden',
    distintas.location.includes('pass=mismatch'),
    distintas.location.includes('pass=mismatch') ? 'avisa' : `fue a ${distintas.location}`,
  );

  const sinCsrf = await post('/api/admin/contrasenya', {
    lang: 'ca',
    password: 'contrasena-de-prueba-1',
    password2: 'contrasena-de-prueba-1',
  });
  apuntar('exige CSRF en la primera vez', sinCsrf.res.status === 403, `HTTP ${sinCsrf.res.status}`);

  const bien = await post('/api/admin/contrasenya', {
    csrf,
    lang: 'ca',
    password: 'contrasena-de-prueba-1',
    password2: 'contrasena-de-prueba-1',
  });
  apuntar(
    'crea la contraseña',
    bien.location.includes('pass=ok') && hayFormulario,
    `formulario visible: ${hayFormulario ? 'sí' : 'NO'} · → ${bien.location}`,
  );
}

/* ── 2. Entrar con ella, y con una mala ────────────────────────────────── */
console.log('2. Entrar con la contraseña de emergencia');
{
  const mal = await post('/api/admin/login', { password: 'no-es-esta', lang: 'ca' });
  if (mal.res.status === 429) {
    apuntar('login', false, 'HTTP 429: el límite de intentos de la prueba. Vacía rate_limits.');
  }
  const visible = aviso(mal.html);
  apuntar(
    'contraseña mal → avisa (no silencio)',
    Boolean(visible),
    visible ? `sale «${visible}»` : `redirige a ${mal.location} y la página NO dice nada`,
  );

  const bien = await post('/api/admin/login', {
    password: 'contrasena-de-prueba-1',
    lang: 'es',
  });
  /* Lo que prueba que ha entrado: la página trae el panel, no el formulario. */
  /*
   * OJO: buscar `adm-login__title` en el HTML NO sirve. Esa cadena también
   * aparece en el <style> de la misma página, así que la condición daba
   * «no ha entrado» incluso entrando. Se busca el CONTENIDO del panel. Si se
   * entra en castellano, el texto es el otro.
   */
  const dentro =
    bien.html.includes('adm-title') &&
    (bien.html.includes('Sessió d’emergència') || bien.html.includes('Sesión de emergencia'));
  apuntar(
    'contraseña bien → entra',
    dentro,
    dentro ? `dentro · → ${bien.location}` : `NO entró · → ${bien.location}`,
  );
  apuntar('respeta el idioma de origen', bien.location.startsWith('/es/'), `→ ${bien.location}`);
}

/* ── 3. Sesión real para el resto de botones ───────────────────────────── */
const { getDb } = await import('../src/lib/server/db.ts');
const { createSessionForMember } = await import('../src/lib/server/admin-auth.ts');
const db = getDb();
const miembro = await db.execute(
  "SELECT id FROM committee_members WHERE email = 'jordi@example.org'",
);
if (!miembro.rows.length) {
  console.error('No hay miembro de prueba. Ejecuta antes scripts/flujo.mjs.');
  process.exit(1);
}
const sesion = await createSessionForMember(db, String(miembro.rows[0]['id']));
cookies = { [sesion.name]: sesion.value, [sesion.csrfCookieName]: sesion.csrfToken };

console.log('\n(con sesión de administrador)\n');

/* ── 4. Interruptor del chat ───────────────────────────────────────────── */
console.log('3. Interruptor del chat');
{
  const r = await post('/api/admin/toggle', {
    csrf: cookies['admin_csrf'],
    key: 'chat_enabled',
    value: '0',
  });
  const val = await db.execute("SELECT value FROM settings WHERE key = 'chat_enabled'");
  /*
   * Se comprueba TAMBIÉN a dónde vuelve. Con el panel partido en páginas, si
   * actuar en el interruptor devolviera al índice, habría que buscar el
   * resultado dos veces. Este detalle se rompe sin que nadie mire.
   */
  apuntar(
    'apagar el chat',
    r.res.status === 303 && r.location === '/ca/admin/xat/',
    `HTTP ${r.res.status} → ${r.location ?? '(sin destino)'} · en la base: ${val.rows[0]?.['value'] ?? '(sin fila)'}`,
  );
  const r2 = await post('/api/admin/toggle', {
    csrf: cookies['admin_csrf'],
    key: 'chat_enabled',
    value: '1',
  });
  const val2 = await db.execute("SELECT value FROM settings WHERE key = 'chat_enabled'");
  apuntar(
    'encender el chat',
    r2.res.status === 303,
    `HTTP ${r2.res.status} · en la base: ${val2.rows[0]?.['value'] ?? '(sin fila)'}`,
  );
}

/* ── 5. Añadir un miembro ──────────────────────────────────────────────── */
console.log('4. Añadir un miembro');
{
  const email = `prueba-${Date.now()}@example.org`;
  const r = await post('/api/admin/members', {
    csrf: cookies['admin_csrf'],
    action: 'add',
    name: 'Membre de Prova',
    email,
    role: 'member',
  });
  const fila = await db.execute({
    sql: 'SELECT name FROM committee_members WHERE email = ?',
    args: [email],
  });
  apuntar(
    'añadir miembro',
    fila.rows.length === 1,
    fila.rows.length
      ? `creado «${fila.rows[0]['name']}» · aviso: ${aviso(r.html) ?? '(sin aviso)'}`
      : 'NO se creó',
  );

  /* ── 6. Dar de baja y reactivar ─────────────────────────────────────── */
  console.log('5. Dar de baja y reactivar');
  const id = String(
    (await db.execute({ sql: 'SELECT id FROM committee_members WHERE email = ?', args: [email] }))
      .rows[0]['id'],
  );
  const baja = await post('/api/admin/members', {
    csrf: cookies['admin_csrf'],
    action: 'revoke',
    id,
  });
  const revocado = await db.execute({
    sql: 'SELECT revoked_at FROM committee_members WHERE id = ?',
    args: [id],
  });
  apuntar(
    'dar de baja',
    Boolean(revocado.rows[0]?.['revoked_at']),
    revocado.rows[0]?.['revoked_at'] ? `marcado · aviso: ${aviso(baja.html)}` : 'NO se marcó',
  );

  const alta = await post('/api/admin/members', {
    csrf: cookies['admin_csrf'],
    action: 'reactivate',
    id,
  });
  const reactivado = await db.execute({
    sql: 'SELECT revoked_at FROM committee_members WHERE id = ?',
    args: [id],
  });
  apuntar(
    'reactivar',
    reactivado.rows[0]?.['revoked_at'] === null,
    reactivado.rows[0]?.['revoked_at'] === null
      ? `limpio · aviso: ${aviso(alta.html)}`
      : 'SIGUE de baja',
  );

  await db.execute({ sql: 'DELETE FROM committee_members WHERE id = ?', args: [id] });
}

/* ── 7. Migraciones ────────────────────────────────────────────────────── */
console.log('6. Migraciones');
{
  const r = await post('/api/admin/migrate', { csrf: cookies['admin_csrf'] });
  apuntar('aplicar migraciones', r.res.status === 303, `HTTP ${r.res.status} → ${r.location}`);
}

/* ── 8. Login sin CSRF (debe rechazar) ─────────────────────────────────── */
console.log('7. CSRF: una petición sin token debe rechazarse');
{
  const r = await post('/api/admin/toggle', { key: 'chat_enabled', value: '0' });
  apuntar('toggle sin csrf', r.res.status === 403, `HTTP ${r.res.status} (esperado 403)`);
}

/* ── 8-bis. Cada sección tiene su página y responde ────────────────────── */
console.log('7-bis. Las páginas del panel');
{
  /*
   * El menú anuncia ocho secciones y cada una tiene su página propia. Aquí se
   * pide cada una con sesión y se comprueba que NO redirige al índice: si una
   * página perdiera la sesión por un error, volvería al formulario y esta
   * prueba lo vería.
   */
  const secciones = [
    'esborranys',
    'subscriptors',
    'xat',
    'requisits',
    'membres',
    'migracions',
    'sessio',
  ];
  let bien = 0;
  const malas = [];
  for (const ruta of secciones) {
    const r = await get(`/ca/admin/${ruta}/`);
    const esSuya = r.res.status === 200 && !r.html.includes('adm-login__title');
    if (esSuya) bien++;
    else malas.push(`${ruta} (${r.res.status})`);
  }
  apuntar(
    'páginas del panel',
    bien === secciones.length,
    malas.length === 0
      ? `${bien}/${secciones.length} cargan con sesión`
      : `fallan: ${malas.join(', ')}`,
  );
}

/* ── 8-ter. La página de miembros dice la verdad ───────────────────────── */
console.log('7-ter. La página de miembros no miente');
{
  /*
   * Con la contraseña de emergencia (que es la sesión de este script) NO se
   * puede dar de alta a nadie, porque un alta abre el panel a una persona y
   * tiene que llevar nombre. Lo que NO puede pasar es lo que pasaba: el texto
   * decía «afegeix-los aquí sota» y debajo no había ningún formulario.
   */
  const r = await get('/ca/admin/membres/');
  const prometeFormulario = r.html.includes('aquí sota');
  const explicaPorQue = r.html.includes('Com es surt d’aquí');
  const hayFormulario = r.html.includes('Afegir el membre');
  /*
   * Hay DOS caminos buenos y este script usa el de ADMINISTRADOR (la sesión se
   * crea con un miembro de verdad):
   *   · con administrador → aparece el formulario de alta;
   *   · con contraseña de emergencia → NO hay formulario y se explica cómo salir.
   * Lo que nunca puede pasar es decir «afegeix aquí sota» sin nada debajo.
   */
  const coherente = hayFormulario ? !explicaPorQue : explicaPorQue;
  apuntar(
    'miembros: lo que dice es lo que hay',
    r.res.status === 200 && !prometeFormulario && coherente,
    prometeFormulario
      ? 'SIGUE diciendo «aquí sota» sin formulario'
      : hayFormulario
        ? 'con administrador: formulario presente'
        : 'sin cuenta: explica por qué y cómo salir',
  );
}

/* ── 9. Cerrar sesión ──────────────────────────────────────────────────── */
console.log('8. Cerrar sesión');
{
  await post('/api/admin/logout', { csrf: cookies['admin_csrf'] });
  const despues = await get('/ca/admin/');
  const fuera = despues.html.includes('adm-login__title');
  apuntar('cerrar sesión', fuera, fuera ? 'vuelve al formulario' : 'SIGUE dentro del panel');
}

/* ── Resumen ───────────────────────────────────────────────────────────── */
const fallos = resultados.filter((r) => !r.ok);
console.log(`\n═══ ${resultados.length - fallos.length}/${resultados.length} correctos ═══`);
if (fallos.length) {
  console.log('\nFALLAN:');
  for (const f of fallos) console.log(` · ${f.nombre}: ${f.detalle}`);
  process.exit(1);
}
