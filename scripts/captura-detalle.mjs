/**
 * captura-detalle.mjs — captura UN elemento concreto de una página CON sesión.
 * Uso: node scripts/captura-detalle.mjs <url> <selector> <salida>
 * Sirve para revisar de cerca un detalle (una celda, un botón, un aviso).
 */
import { chromium } from 'playwright-core';
const [, , url, selector, out] = process.argv;
const b = await chromium.launch({
  executablePath: '/tmp/chromium122',
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/lib122/lib' },
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--headless=new'],
});
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
await ctx.route('**/*', async (route) => {
  const req = route.request();
  if (req.resourceType() !== 'document') return route.continue();
  const resp = await route.fetch({ headers: { ...req.headers(), cookie: process.env.COOKIE } });
  await route.fulfill({
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
    body: await resp.text(),
  });
});
const p = await ctx.newPage();
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(400);
const el = p.locator(selector).first();
console.log('texto:', (await el.innerText()).replace(/\n/g, ' | '));
await el.screenshot({ path: out });
console.log('detalle →', out);
await b.close();
