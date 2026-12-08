#!/usr/bin/env node
/**
 * capture-site — captures del LLOC real (fora del CI).
 *   node scripts/capture-site.mjs <baseURL> [grup]
 * Grups: prog urgent sense encurs final cancel menu interiors es print all
 * (per defecte: all)
 *
 * Els estats del cartell es simulen amb el flag de build `CCV_SIM=<estat>`
 * (Astro 7.4.1 no passa query/headers/cookies a pàgines prerenderades):
 *   CCV_SIM=urgent npm run build && node scripts/capture-site.mjs http://… urgent
 * Guarda a tmp/site/ amb noms nous per grup.
 */
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './chromium.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'tmp', 'site');
const BASE = (process.argv[2] ?? 'http://127.0.0.1:4323').replace(/\/$/, '');
const GRUP = process.argv[3] ?? 'all';
mkdirSync(OUT, { recursive: true });

const WIDTHS = [320, 390, 768, 1024, 1440];

const browser = await launchBrowser();
const page = await browser.newPage();

async function shoot(name, { path, width, height = 900, full = true, click, pdf }) {
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  if (click) {
    const el = await page.$(click);
    if (!el) throw new Error(`selector no trobat: ${click}`);
    await el.click();
    await new Promise((r) => setTimeout(r, 350));
  }
  if (pdf) {
    await page.pdf({ path: join(OUT, name), format: 'A4', printBackground: false });
  } else {
    await page.screenshot({ path: join(OUT, name), fullPage: full });
  }
  console.log('✓', name);
}

const grup = (g) => GRUP === 'all' || GRUP === g;

/* Estats del cartell: el build ha de tenir CCV_SIM=<estat>. */
const ESTATS = ['prog', 'urgent', 'sense', 'encurs', 'final', 'cancel'];
const PATH_ESTAT = {
  prog: '/ca/',
  urgent: '/ca/',
  sense: '/ca/',
  encurs: '/ca/',
  final: '/ca/',
  cancel: '/ca/',
};

for (const e of ESTATS) {
  if (!grup(e)) continue;
  for (const w of WIDTHS) {
    await shoot(`home-${e}-${w}.png`, { path: PATH_ESTAT[e], width: w });
  }
}

if (grup('menu')) {
  await shoot('home-menu-390.png', {
    path: '/ca/',
    width: 390,
    full: false,
    click: '[data-menu-open]',
  });
}

if (grup('interiors')) {
  const interiors = [
    ['calendari', '/ca/calendari/'],
    ['comunicat', '/ca/comunicats/003/'],
    ['mapa', '/ca/mapa/'],
    ['xat', '/ca/xat/'],
    ['contacte', '/ca/contacte/'],
    ['subscripcio', '/ca/subscripcio/'],
    ['qui-som', '/ca/qui-som/'],
    ['registre', '/ca/registre-canvis/'],
    ['comunicats-idx', '/ca/comunicats/'],
  ];
  for (const [nom, p] of interiors) {
    await shoot(`${nom}-390.png`, { path: p, width: 390 });
    await shoot(`${nom}-1440.png`, { path: p, width: 1440 });
  }
}

if (grup('es')) {
  await shoot('home-es-1440.png', { path: '/es/', width: 1440 });
  await shoot('home-es-390.png', { path: '/es/', width: 390 });
}

if (grup('print')) {
  await shoot('print-003.pdf', { path: '/ca/comunicats/003/', width: 1024, pdf: true });
}

await browser.close();
console.log('Fet. A tmp/site/');
