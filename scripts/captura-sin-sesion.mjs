/** Captura una página SIN sesión (login, arranque, errores). */
import { chromium } from 'playwright-core';
const [, , url, out, w = '1280', h = '900', full = 'true'] = process.argv;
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
await p.evaluate(() => document.fonts?.ready);
await p.waitForTimeout(400);
const desborda = await p.evaluate(
  () => document.documentElement.scrollWidth > window.innerWidth + 1,
);
const titulo = (await p.locator('h1').first().textContent())?.trim();
console.log(`h1: «${titulo}» | desborda: ${desborda ? 'SI' : 'no'} | ${out}`);
await p.screenshot({ path: out, fullPage: full === 'true' });
await b.close();
