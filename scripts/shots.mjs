#!/usr/bin/env node
/**
 * shots.mjs — capturas de revisión del espécimen a 390 y 1440.
 *
 * Uso:
 *   1) npm run build && npm run preview   (en otra terminal, puerto 4321)
 *   2) npm run shots
 *
 * Salida: capturas/ (ignorada por git). No forma parte del build: es una
 * herramienta de dirección de arte para comparar antes/después.
 */
import { mkdirSync } from "node:fs";
import { launch } from "./browser.mjs";

const BASE = process.env.CCV_BASE ?? "http://127.0.0.1:4321";
const ROUTE = "/ca/_sistema/";
const OUT = "capturas";

mkdirSync(OUT, { recursive: true });

const browser = await launch();
const sizes = [
  { name: "390", width: 390, height: 844 },
  { name: "1440", width: 1440, height: 900 },
];

for (const size of sizes) {
  const page = await browser.newPage({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: 2,
  });
  await page.goto(BASE + ROUTE, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);

  await page.screenshot({ path: `${OUT}/especimen-${size.name}-full.png`, fullPage: true });

  const posters = await page.locator(".poster").count();
  for (let i = 0; i < posters; i++) {
    await page
      .locator(".poster")
      .nth(i)
      .screenshot({ path: `${OUT}/cartell-${i + 1}-${size.name}.png` });
  }
  await page.close();
}

await browser.close();
console.log(`Capturas en ./${OUT}/ (390 y 1440, cada cartel y la página completa).`);
