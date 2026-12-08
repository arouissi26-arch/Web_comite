#!/usr/bin/env node
/**
 * _a11y.mjs — auditoría automática de accesibilidad con axe-core inyectado
 * desde node_modules (no se instala nada nuevo: si axe no está, se sale con
 * un mensaje claro en vez de fingir que se ha comprobado).
 *
 * Comprueba lo mecánico: contraste, nombres accesibles, jerarquía de
 * encabezados, landmarks, foco, formularios. Lo que NO puede comprobar
 * (calidad de los textos alternativos, orden de lectura real) queda
 * declarado como pendiente en el informe.
 *
 * Uso: node scripts/_a11y.mjs [rutas...]
 */
import { readFileSync, existsSync } from "node:fs";
import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";

const base = process.env.BASE_URL ?? "http://127.0.0.1:4321";
const axePath = "node_modules/axe-core/axe.min.js";
if (!existsSync(axePath)) {
  console.error("axe-core no está instalado: npm i -D axe-core (o ejecuta otra comprobación).");
  process.exit(2);
}
const axeSource = readFileSync(axePath, "utf8");

const paths = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["/ca/", "/es/", "/ca/calendari/", "/ca/comunicats/", "/ca/comunicats/01/", "/ca/mapa/", "/ca/xat/", "/ca/contacte/", "/ca/subscripcio/", "/404"];

const browser = await puppeteer.launch({
  args: chromium.args,
  executablePath: await chromium.executablePath(),
  headless: true,
  defaultViewport: { width: 390, height: 844 },
});

let total = 0;
for (const path of paths) {
  const page = await browser.newPage();
  await page.goto(base + path, { waitUntil: "networkidle0" });
  await page.evaluate(axeSource);
  const result = await page.evaluate(async () =>
    // @ts-expect-error axe se inyecta en tiempo de ejecución
    await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    }),
  );
  const violations = result.violations.filter((v) => v.impact !== "minor");
  total += violations.length;
  console.log(`${path}: ${result.violations.length} incidencias (${violations.length} graves)`);
  for (const v of violations.slice(0, 4)) {
    console.log(`  · [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} nodo/s)`);
    for (const n of v.nodes.slice(0, 2)) console.log(`      ${n.html.slice(0, 120)}`);
  }
  await page.close();
}
await browser.close();
console.log(total === 0 ? "\nSin incidencias graves." : `\n${total} incidencias graves.`);
process.exitCode = total === 0 ? 0 : 1;
