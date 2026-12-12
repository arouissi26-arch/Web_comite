/**
 * flujo.mjs — recorre el panel como una persona, contra el servidor REAL.
 * Hace las mismas peticiones que el navegador: sin atajos ni simulaciones.
 */
const BASE = 'http://127.0.0.1:4321';

let cookies = {};
const cookieHeader = () => Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ');
function guardar(res) {
  for (const c of res.headers.getSetCookie?.() ?? []) {
    const [kv] = c.split(';');
    const i = kv.indexOf('=');
    cookies[kv.slice(0, i)] = kv.slice(i + 1);
  }
}
async function post(path, body, extra = {}) {
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', origin: BASE, cookie: cookieHeader(), ...extra },
    body: new URLSearchParams(body).toString(),
    redirect: 'manual',
  });
  guardar(res);
  return res;
}
async function get(path) {
  const res = await fetch(BASE + path, { headers: { cookie: cookieHeader() }, redirect: 'manual' });
  guardar(res);
  return res;
}
const paso = (n, txt) => console.log(`\n${n}. ${txt}`);

/* ── 1. Panel sin sesión, sin tablas ───────────────────────────────────── */
paso(1, 'Abrir el panel por primera vez (sin tablas)');
let r = await get('/ca/admin/');
let html = await r.text();
const csrfPagina = html.match(/name="csrf" value="([^"]+)"/)?.[1] ?? '';
console.log('   HTTP', r.status, '| ofrece crear tablas:', html.includes('Crear les taules'));
console.log('   cookie CSRF:', cookies['admin_csrf'] ? 'sí' : 'NO');

/* ── 2. Crear las tablas ───────────────────────────────────────────────── */
paso(2, 'Pulsar «Crear les taules»');
r = await post('/api/admin/migrate', { csrf: cookies['admin_csrf'] ?? '' });
console.log('   →', r.status, r.headers.get('location'));

/* ── 3. ¿Ya hay tablas? ────────────────────────────────────────────────── */
paso(3, 'Recargar el panel');
r = await get('/ca/admin/');
html = await r.text();
console.log('   ofrece crear tablas:', html.includes('Crear les taules'), '(debe ser false)');
console.log('   muestra «Primer administrador»:', html.includes('Primer administrador'));

/* ── 4. Crear el primer admin ──────────────────────────────────────────── */
paso(4, 'Crear el primer administrador');
r = await post('/api/admin/seed', { name: 'Jordi Puig', email: 'jordi@example.org', password: '' });
console.log('   →', r.status, r.headers.get('location'));

/* ── 5. Pedir el enlace (Brevo NO configurado) ─────────────────────────── */
paso(5, 'Pedir el enlace de acceso (sin Brevo)');
r = await post('/api/admin/request-link', { email: 'jordi@example.org' });
console.log('   →', r.status, (await r.text()).slice(0, 80));

/* ── 6. Panel otra vez ─────────────────────────────────────────────────── */
paso(6, 'Recargar: ya no debe ofrecer crear admin');
r = await get('/ca/admin/');
html = await r.text();
console.log('   «Primer administrador»:', html.includes('Primer administrador'), '(debe ser false)');
