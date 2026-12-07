#!/usr/bin/env node
/**
 * og.mjs — renderiza la imagen OG tipográfica desde public/og/og-template.html
 * a public/og/og-default.png (1200 × 630).
 *
 * Uso: npm run og   (necesita el preview levantado para servir las fuentes)
 */
import { launch } from "./browser.mjs";

const BASE = process.env.CCV_BASE ?? "http://127.0.0.1:4321";
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`${BASE}/og/og-template.html`, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(200);
await page.screenshot({ path: "public/og/og-default.png" });
await browser.close();
console.log("public/og/og-default.png listo (1200 × 630).");
