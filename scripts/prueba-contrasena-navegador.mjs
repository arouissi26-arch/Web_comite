/**
 * prueba-contrasena-navegador.mjs — CREA LA CONTRASEÑA PULSANDO, COMO UNA PERSONA.
 *
 * Recorre el camino completo en un navegador real: abrir el panel, desplegar
 * «Acceso de emergencia», escribir la contraseña dos veces, pulsar el botón,
 * y después ENTRAR con ella. No hay llamadas a mano: son clics.
 */
import { chromium } from 'playwright-core';

const BASE = 'http://127.0.0.1:4321';
const PASS = 'la-frase-larga-de-prueba';

const b = await chromium.launch({
  executablePath: '/tmp/chromium122',
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/lib122/lib' },
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--headless=new'],
});
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage();

const paso = (n, t) => console.log(`\n${n}. ${t}`);

paso(1, 'Abrir el panel (sin contraseña configurada)');
await p.goto(BASE + '/es/admin/', { waitUntil: 'domcontentloaded' });
await p.click('.adm-fallback summary');
console.log('   aviso:', (await p.locator('.adm-fallback .adm-msg').innerText()).slice(0, 60));

paso(2, 'Escribir la contraseña dos veces y pulsar «Crear»');
await p.fill('#nueva-pass', PASS);
await p.fill('#nueva-pass2', PASS);
await Promise.all([
  p.waitForNavigation({ waitUntil: 'domcontentloaded' }),
  p.click('form[action="/api/admin/contrasenya"] button[type="submit"]'),
]);
console.log('   url:', p.url());
console.log('   aviso:', (await p.locator('.adm-msg').first().innerText()).slice(0, 70));

paso(3, 'Recargar y entrar con ella');
await p.goto(BASE + '/es/admin/', { waitUntil: 'domcontentloaded' });
await p.click('.adm-fallback summary');
await p.fill('#password', PASS);
await Promise.all([
  p.waitForNavigation({ waitUntil: 'domcontentloaded' }),
  p.click('.adm-fallback button[type="submit"]'),
]);
const dentro = (await p.locator('.adm-title').count()) > 0;
const quien = await p.locator('.adm-who').innerText();
console.log('   ¿dentro del panel?', dentro, '|', quien.trim());
await p.screenshot({ path: 'capturas/17-emergencia-es.png', fullPage: true });

await b.close();
if (!dentro) {
  console.error('FALLO: no se ha entrado con la contraseña creada desde el panel');
  process.exit(1);
}
