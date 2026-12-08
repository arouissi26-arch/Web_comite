#!/usr/bin/env node
/**
 * generate-og — imatge OG tipogràfica 1200×630 per idioma (public/og/).
 * Sense llibreries d'OG: fa servir puppeteer-core ja instal·lat i el
 * mateix sistema visual (fonts autoalojades, tokens, banda de marcador).
 * Verificació de pes: <=300 KB (pressupost del tanda). Executar:
 *   npm run og          (després de npm run build? no cal: només fitxers)
 * La imatge es previsualitza a WhatsApp/Telegram via og:image.
 */
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './chromium.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public', 'og');
mkdirSync(OUT_DIR, { recursive: true });

const archivo = join(
  ROOT,
  'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2',
);
const archivoFont = `file://${archivo}`;

/* Colors LLEGITS de tokens.css (font única de veritat; cap hex al script). */
const tokens = readFileSync(join(ROOT, 'src/styles/tokens.css'), 'utf8');
const token = (name) => {
  const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(tokens);
  if (!m) throw new Error(`Token no trobat: --${name}`);
  return m[1];
};
const PAPER = token('paper');
const INK = token('ink');
const MARK = token('mark');

const COPY = {
  ca: {
    org: 'Comissió de Comunicació de Vagues',
    tag: 'Dates, causes i comunicats — amb número.',
    url: 'ccv.example.org',
  },
  es: {
    org: 'Comisión de Comunicación de Huelgas',
    tag: 'Fechas, causas y comunicados — con número.',
    url: 'ccv.example.org',
  },
};

function htmlFor(lang) {
  const c = COPY[lang];
  return `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'Archivo';
    src: url('${archivoFont}') format('woff2');
    font-weight: 100 900;
    font-stretch: 62% 125%;
    font-display: block;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: 1200px; height: 630px;
    background: ${PAPER};
    color: ${INK};
    font-family: 'Archivo', sans-serif;
    display: flex; flex-direction: column;
    border-top: 14px solid ${INK};
  }
  .pad { padding: 48px 64px 24px; flex: 1; display: flex; flex-direction: column; }
  .mark {
    font-weight: 800; font-size: 44px; letter-spacing: -0.02em;
    font-stretch: 87%;
  }
  .rule { height: 4px; background: ${INK}; margin-top: 16px; }
  .org {
    font-weight: 900; font-stretch: 65%;
    font-size: 76px; line-height: 1.12; letter-spacing: -0.015em;
    margin-top: 24px; max-width: 15ch;
    /* Reserva pels descendents («g») que no toquin la banda. */
    padding-bottom: 28px;
  }
  .band {
    margin-top: auto;
    background: ${MARK};
    display: inline-block; align-self: flex-start;
    padding: 14px 22px;
    font-weight: 700; font-size: 40px; font-stretch: 87%;
    color: ${INK};
  }
  .foot {
    display: flex; justify-content: space-between; align-items: center;
    padding: 22px 64px; border-top: 4px solid ${INK};
    font-weight: 600; font-size: 26px; color: ${INK};
  }
  .ccv { font-weight: 900; font-stretch: 65%; font-size: 34px; }
</style>
</head>
<body>
  <div class="pad">
    <div class="mark">CCV</div>
    <div class="rule"></div>
    <div class="org">${c.org}</div>
    <div class="band">${c.tag}</div>
  </div>
  <div class="foot"><span class="ccv">CCV</span><span>${c.url}</span></div>
</body>
</html>`;
}

const browser = await launchBrowser();
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });

let failed = false;
for (const lang of ['ca', 'es']) {
  await page.setContent(htmlFor(lang), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const out = join(OUT_DIR, `${lang}.png`);
  await page.screenshot({ path: out, type: 'png', clip: { x: 0, y: 0, width: 1200, height: 630 } });
  const kb = Math.round(statSync(out).size / 1024);
  const ok = statSync(out).size <= 300 * 1024;
  if (!ok) failed = true;
  console.log(`${ok ? '✓' : '✗'} og/${lang}.png — ${kb} KB (pressupost 300 KB)`);
}

await browser.close();
if (failed) {
  console.error('Pes OG superior a 300 KB: reduir (menys text o JPG).');
  process.exit(1);
}
