#!/usr/bin/env node
/**
 * og.mjs — renderiza las imágenes OG tipográficas (1200 × 630) desde
 * public/og/og-template.html, una por idioma.
 *
 * Uso: npm run og   (necesita un servidor sirviendo /public con las fuentes)
 *   CCV_BASE=http://localhost:4321 npm run og
 *
 * Por qué no una librería de OG: la imagen es tipografía + reglas + una banda
 * de marcador, que es exactamente lo que el navegador ya sabe hacer. Una
 * librería añadiría dependencias y no mejoraría el resultado.
 */
import { launch } from "./browser.mjs";

const BASE = process.env.CCV_BASE ?? "http://127.0.0.1:4321";
const browser = await launch();

for (const lang of ["ca", "es"]) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`${BASE}/og/og-template.html?lang=${lang}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  const out = `public/og/og-${lang}.png`;
  await page.screenshot({ path: out });
  await page.close();
  console.log(`${out} listo (1200 × 630).`);
}

await browser.close();
