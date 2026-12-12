/** Captura el panel entrando con la contraseña de emergencia. */
import { chromium } from 'playwright-core';
const [, , out = 'capturas/15-emergencia.png'] = process.argv;
const BASE = 'http://127.0.0.1:4321';
const b = await chromium.launch({
  executablePath: '/tmp/chromium122',
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/lib122/lib' },
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--headless=new'],
});
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage();
await p.goto(BASE + '/es/admin/', { waitUntil: 'domcontentloaded' });
/* El formulario está dentro de un <details>: hay que abrirlo antes. */
await p.click('.adm-fallback summary');
await p.fill('#password', 'contrasena-de-prueba-1');
await Promise.all([
  p.waitForNavigation({ waitUntil: 'domcontentloaded' }),
  p.click('.adm-fallback button[type="submit"]'),
]);
await p.waitForTimeout(500);
console.log('url:', p.url());
console.log(
  'panel:',
  await p.locator('.adm-title').count(),
  '| login:',
  await p.locator('.adm-login__title').count(),
);
await p.screenshot({ path: out, fullPage: true });
await b.close();
