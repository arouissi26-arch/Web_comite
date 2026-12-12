/**
 * Captura la página de configuración: qué le falta a la web.
 *
 * Se entra con la cuenta de emergencia creándola antes desde el panel, igual
 * que una persona: si el flujo no funciona para ella, tampoco para nadie.
 */
import { chromium } from 'playwright-core';

const out = process.argv[2] ?? 'capturas/23-config-sin-sesion.png';
const BASE = 'http://127.0.0.1:4321';
const b = await chromium.launch({
  executablePath: '/tmp/chromium122',
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/lib122/lib' },
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--headless=new'],
});
const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 } });
const p = await ctx.newPage();

// 1. SIN sesión: la página no puede enseñar nada.
await p.goto(`${BASE}/ca/admin/config/`, { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(400);
const sinSesion = (await p.locator('h2', { hasText: 'Hace falta entrar' }).count()) > 0;
const tablas = await p.locator('.cfg-table').count();
console.log('sin sesión → aviso:', sinSesion, '| tablas:', tablas, '(debe ser 1 y 0)');
await p.screenshot({ path: out, fullPage: true });

// 2. CON sesión: entrar por la contraseña de emergencia.
await p.goto(`${BASE}/ca/admin/`, { waitUntil: 'domcontentloaded' });
await p.click('.adm-fallback summary');

/*
 * DOS ESTADOS POSIBLES, y hay que atender a los dos: si ya existe contraseña,
 * el campo se llama #password; si no existe, el panel pide CREARLA y los campos
 * son #nueva-pass / #nueva-pass2. Suponer uno solo fue lo que rompió este
 * script la primera vez.
 */
const crear = (await p.locator('#nueva-pass').count()) > 0;
if (crear) {
  console.log('el panel pide CREAR la contraseña (primera vez)');
  await p.fill('#nueva-pass', 'contrasena-de-prueba-1');
  await p.fill('#nueva-pass2', 'contrasena-de-prueba-1');
} else {
  console.log('el panel pide la contraseña ya existente');
  await p.fill('#password', 'contrasena-de-prueba-1');
}
await Promise.all([
  p.waitForNavigation({ waitUntil: 'domcontentloaded' }),
  p.click('.adm-fallback button[type="submit"]'),
]);

await p.goto(`${BASE}/ca/admin/config/`, { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(500);

const filas = await p.locator('table tbody tr').count();
const faltan = await p.locator('.cfg-row-bad').count();
const resumen = await p
  .locator('p')
  .filter({ hasText: /Faltan \d+ de las|variables imprescindibles están puestas/ })
  .first()
  .innerText()
  .then((t) => t.replace(/\s+/g, ' '));
console.log(`con sesión → filas: ${filas} | marcadas FALTA: ${faltan}`);
console.log('resumen:', resumen.slice(0, 200));

// ¿Se ha colado algún valor secreto? Se busca un patrón de secreto largo.
const html = await p.content();
const sospecha = /(?:sk|pk|key)-[A-Za-z0-9]{16,}/.test(html);
console.log('¿se filtró algún valor con pinta de clave?', sospecha ? 'SÍ (mal)' : 'no');

await p.screenshot({ path: 'capturas/24-config-con-sesion.png', fullPage: false });
await b.close();
