#!/usr/bin/env node
/**
 * Captures dels espècimens (eina manual, FORA del CI — el CI no té browser).
 *   node scripts/screenshot.mjs [baseURL]
 * Requereix: npm i -D puppeteer-core @sparticuz/chromium
 * Guarda PNG a tmp/ (gitignorat).
 */
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './chromium.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'tmp');
const BASE = process.argv[2] ?? 'http://127.0.0.1:4321';
mkdirSync(OUT, { recursive: true });

// Workaround AL2023 → veure scripts/chromium.mjs
const browser = await launchBrowser();

const page = await browser.newPage();

async function shoot(name, { width, height, dpr = 1, full = false, selector, scrollY }) {
  await page.setViewport({ width, height, deviceScaleFactor: dpr });
  await page.goto(`${BASE}/ca/_sistema/`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  if (scrollY) await page.evaluate((y) => window.scrollTo(0, y), scrollY);
  if (selector) {
    const el = await page.$(selector);
    if (!el) throw new Error(`selector no trobat: ${selector}`);
    await el.screenshot({ path: join(OUT, name) });
  } else {
    await page.screenshot({ path: join(OUT, name), fullPage: full });
  }
  console.log('✓', name);
}

// 1. Pàgina sencera a 390 i a 1440 (vista d'ensemble)
await shoot('especimen-390.png', { width: 390, height: 844, full: true });
await shoot('especimen-1440.png', { width: 1440, height: 900, full: true });

// 2. Detalls del cartell (marcs) a ambdues amplades
const states = ['programada', 'urgent', 'encurs', 'finalitzada', 'cancelada', 'sense'];
await page.setViewport({ width: 1440, height: 900 });
for (const s of states) {
  await shoot(`poster-${s}-390.png`, { width: 1440, height: 900, selector: `.frame--390 .poster--${s}` });
  await shoot(`poster-${s}-1440.png`, { width: 1440, height: 900, selector: `.frame--1440 .poster--${s}` });
}

// 3. Capçalera + tipografia a 390 (el que veu qui arriba del mòbil)
await shoot('especimen-390-header.png', { width: 390, height: 844, scrollY: 0 });

await browser.close();
console.log('Fet. PNGs a tmp/');
