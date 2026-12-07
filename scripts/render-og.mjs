/**
 * scripts/render-og.mjs — rasteriza public/og/ccv-og.svg a PNG 1200×630.
 *
 * NO se ejecuta en CI ni en `npm run build`: necesita un navegador, y el
 * hosting es estático y gratuito. El PNG resultante es un **asset versionado**
 * (cambia pocas veces y pesa ~40 KB). Lo que sí se verifica en cada build es
 * que el PNG no esté desfasado respecto a la paleta: para eso está
 * `scripts/check-og.mjs`, enganchado al prebuild.
 *
 * Uso (sólo al cambiar la paleta o el diseño de la tarjeta):
 *   CHROME_PATH=/ruta/a/chromium node scripts/render-og.mjs
 *   npm run render:og        # si playwright-core está instalado
 *
 * Requiere `playwright-core`, declarado en optionalDependencies: CI hace
 * `npm ci` y no necesita navegador para verificar el sitio. Sólo se instala en
 * la máquina de quien regenera la imagen.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildOgSvg, paletteFrom, paletteVersion } from './lib/og-svg.mjs';

const root = resolve(import.meta.dirname, '..');
const pngPath = resolve(root, 'public/og/ccv-og.png');
const fontPath = resolve(root, 'public/fonts/archivo-variable-wdth-latin.woff2');

let chromium;
try {
  ({ chromium } = await import('playwright-core'));
} catch {
  console.error(
    '[og] Falta playwright-core. Instálalo sólo para esta tarea:\n' +
      '     npm i -D playwright-core && npx playwright-core install chromium\n',
  );
  process.exit(1);
}

const tokensCss = readFileSync(resolve(root, 'src/styles/tokens.css'), 'utf8');
const svg = buildOgSvg(paletteFrom(tokensCss));
const font = readFileSync(fontPath).toString('base64');

/* El SVG se incrusta EN LÍNEA (no como <img>): un SVG cargado mediante <img>
   vive en un documento aislado y no puede resolver el @font-face de esta
   página, así que saldría con la fuente de reserva. En línea hereda la fuente
   real y la imagen sale con la tipografía del proyecto. */
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face{
    font-family:'Archivo';
    src:url(data:font/woff2;base64,${font}) format('woff2');
    font-weight:600 900;
    font-stretch:62% 100%;
    font-display:block;
  }
  *{margin:0;padding:0}
  html,body{width:1200px;height:630px;overflow:hidden;background:#fff}
  svg{display:block;width:1200px;height:630px}
</style></head><body>
  ${svg.replace(/<\?xml[^>]*\?>/, '')}
</body></html>`;

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-color-profile=srgb'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  const loaded = await page.evaluate(() => document.fonts.check('900 100px Archivo'));
  if (!loaded) throw new Error('la fuente Archivo no se cargó: el PNG saldría con fallback');
  await page.screenshot({ path: pngPath });
  /* El sello de versión lo escribe SÓLO este script: es el único que produce
     el PNG. Si lo escribiera el prebuild, `check-og` compararía la paleta
     contra sí misma y nunca detectaría una tarjeta desfasada (fallo real que
     tuvo este guardia en su primera versión). */
  writeFileSync(
    resolve(root, 'public/og/og-version.json'),
    `${JSON.stringify({ paletteHash: paletteVersion(tokensCss), generator: 'scripts/render-og.mjs' }, null, 2)}\n`,
  );
  console.log(
    `[og] ${pathToFileURL(pngPath).pathname} generado (1200×630, paleta ${paletteVersion(tokensCss)})`,
  );
} finally {
  await browser.close();
}
