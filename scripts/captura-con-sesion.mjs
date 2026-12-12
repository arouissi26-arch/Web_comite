/**
 * shot-auth.mjs — captura una pagina CON sesion de administrador.
 *
 * Uso: node shot-auth.mjs <url> <salida> [ancho] [alto] [full]
 * Necesita SESS y CSRF en el entorno (los genera captura.sh).
 *
 * POR QUE SE INTERCEPTA EL DOCUMENTO
 * Con este Chromium headless (el de @sparticuz, sin librerias del sistema) la
 * navegacion no manda la cookie de sesion aunque este puesta en el contexto, y
 * ademas devuelve una copia vieja de la pagina. Interceptar el documento y
 * pedirlo con la sesion puesta devuelve EXACTAMENTE el HTML del servidor, que
 * es lo que se quiere fotografiar.
 *
 * ANTES DE GUARDAR NADA SE COMPRUEBA QUE ES EL PANEL, por el nombre de quien ha
 * entrado. Si no aparece, el script falla: una captura del login titulada
 * «panel» seria mentira.
 */
import { chromium } from 'playwright-core';
const [, , url, out, w = '1280', h = '900', full = 'true'] = process.argv;
const QUERIDO = process.env.QUIEN ?? 'Jordi Puig';

const b = await chromium.launch({
  executablePath: '/tmp/chromium122',
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/lib122/lib' },
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--headless=new'],
});
const ctx = await b.newContext({ viewport: { width: +w, height: +h } });
/* COOKIE, una sola fuente: la cabecera completa que imprime sesion.mjs. */
const cookie = process.env.COOKIE;
if (!cookie) {
  console.error('Falta COOKIE. Usa ./captura.sh, que crea la sesión.');
  process.exit(1);
}
for (const par of cookie.split('; ')) {
  const i = par.indexOf('=');
  await ctx.addCookies([
    {
      name: par.slice(0, i),
      value: par.slice(i + 1),
      domain: '127.0.0.1',
      path: '/',
      secure: false,
      sameSite: 'Lax',
    },
  ]);
}
await ctx.route('**/*', async (route) => {
  const req = route.request();
  if (req.resourceType() !== 'document') return route.continue();
  const resp = await route.fetch({ headers: { ...req.headers(), cookie } });
  const body = await resp.text();
  await route.fulfill({
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
    body,
  });
});

const p = await ctx.newPage();
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.evaluate(() => document.fonts?.ready);
await p.waitForTimeout(400);

/* COMPROBACION: el panel lleva el nombre de quien ha entrado. */
const dentro = await p.evaluate((quien) => document.body.innerText.includes(quien), QUERIDO);
const desborda = await p.evaluate(
  () => document.documentElement.scrollWidth > window.innerWidth + 1,
);

if (!dentro) {
  console.error(
    `FALLO: la pagina no muestra el panel (no aparece «${QUERIDO}»). No se guarda la captura.`,
  );
  await b.close();
  process.exit(1);
}
console.log(`OK panel | desbordamiento horizontal: ${desborda ? 'SI' : 'no'} | ${out}`);
await p.screenshot({ path: out, fullPage: full === 'true' });
await b.close();
