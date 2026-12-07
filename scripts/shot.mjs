/**
 * shot.mjs — capturas del espécimen con Chromium headless.
 * Uso: node scripts/shot.mjs [url] [outDir]
 *
 * Usa @sparticuz/chromium (binario servido por npm, sin CDN externo)
 * + puppeteer-core. Solo para desarrollo: no entra en el bundle.
 *
 * Requiere librerías de sistema (libnss3, libnspr4). Si el navegador no
 * arranca con "error while loading shared libraries", apunta LD_LIBRARY_PATH
 * a un directorio que las contenga, o ejecútalo en una máquina con ellas.
 * Las capturas versionadas en screenshots/ se generaron así.
 * Genera: 390-home.png, 390-cartells.png, 1440-home.png, 1440-cartells.png
 */
import { writeFileSync, mkdirSync } from "node:fs";
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";

const url = process.argv[2] ?? "http://127.0.0.1:4321/ca/_sistema/";
const out = process.argv[3] ?? "screenshots";
mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  args: [...chromium.args, "--font-render-hinting=none"],
  defaultViewport: null,
  executablePath: await chromium.executablePath(),
  headless: true,
});

async function shoot(width, height, name, clipSelector) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: "networkidle0", timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 300));

  if (clipSelector) {
    const el = await page.$(clipSelector);
    if (!el) throw new Error(`No encuentro ${clipSelector}`);
    const box = await el.boundingBox();
    const full = await page.evaluate(() => document.documentElement.scrollHeight);
    const h = Math.min(6000, full - box.y);
    await page.screenshot({
      path: `${out}/${name}.png`,
      captureBeyondViewport: true,
      clip: { x: 0, y: box.y, width, height: h },
    });
  } else {
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  }

  // Datos medidos reales para la crítica (no inventados)
  const metrics = await page.evaluate(() => {
    const h1 = document.querySelector(".h-1");
    const root = getComputedStyle(document.documentElement);
    const q = (s) => document.querySelector(s);
    const cs = (el) => (el ? getComputedStyle(el) : null);
    const poster = q(".poster__count");
    const band = q(".poster__band .mark-band");
    const head = q(".poster__head");
    const aside = q(".poster__aside");
    const fontLoaded = document.fonts.check('900 100px "Archivo Variable"');
    return {
      fontLoaded,
      posterFontSize: cs(poster)?.fontSize,
      posterWidth: poster?.getBoundingClientRect().width,
      bandTop: band?.getBoundingClientRect().top,
      headBottom: head?.getBoundingClientRect().bottom,
      asideTop: aside?.getBoundingClientRect().top,
      innerWidth: window.innerWidth,
      h1Font: h1 ? getComputedStyle(h1).fontSize : null,
      step3: root.getPropertyValue("--step-3"),
      docHeight: document.documentElement.scrollHeight,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
  await page.close();
  return metrics;
}

const results = {};
results.mobile = await shoot(390, 844, "390-home");
results.mobilePosters = await shoot(390, 844, "390-cartells", "#cartells");
results.desktop = await shoot(1440, 900, "1440-home");
results.desktopPosters = await shoot(1440, 900, "1440-cartells", "#cartells");

await browser.close();
writeFileSync(`${out}/metrics.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
