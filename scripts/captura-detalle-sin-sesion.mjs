/** Captura un elemento de una página SIN sesión (login, arranque). */
import { chromium } from 'playwright-core';
const [, , url, selector, out, w = '1280', h = '900'] = process.argv;
const b = await chromium.launch({
  executablePath: '/tmp/chromium122',
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/lib122/lib' },
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--headless=new'],
});
const ctx = await b.newContext({ viewport: { width: +w, height: +h } });
await ctx.route('**/*', (route) =>
  route.request().resourceType() === 'script' ? route.abort() : route.continue(),
);
const p = await ctx.newPage();
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(400);
/* Si el detalle está en un <details>, se abre para que se vea. */
await p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
await p.waitForTimeout(200);
const el = p.locator(selector).first();
await el.screenshot({ path: out });
console.log('texto:', (await el.innerText()).replace(/\n+/g, ' | ').slice(0, 150));
await b.close();
