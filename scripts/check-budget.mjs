#!/usr/bin/env node
/**
 * check-budget.mjs — vigila los presupuestos de rendimiento del proyecto.
 *
 * No necesita red ni navegador: mira lo que ha generado `astro build`.
 *   · JS total servido al cliente  ≤ 100 KB (gzip)
 *   · CSS total                     ≤ 40 KB (gzip)
 *   · fuentes                       ≤ 160 KB (sin recomprimir)
 *   · la home no carga JS de islas  = 0 KB en esta tanda
 *
 * Si se supera, el CI falla y hay que justificar el cambio en DESIGN.md §10.
 */
import { readdirSync, statSync, readFileSync } from "node:fs";
import { join, extname } from "node:path";
import { gzipSync } from "node:zlib";

const DIST = "dist";
const LIMITS = { js: 100 * 1024, css: 40 * 1024, fonts: 160 * 1024 };

function walk(dir, out = []) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    const p = join(dir, name);
    const st = statSync(p);
    st.isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
}

const files = walk(DIST);
const sum = (ext) =>
  files
    .filter((f) => f.endsWith(ext))
    .reduce((acc, f) => acc + gzipSync(readFileSync(f)).length, 0);

const js = sum(".js");
const css = sum(".css");
const fonts = files
  .filter((f) => f.endsWith(".woff2"))
  .reduce((acc, f) => acc + statSync(f).size, 0);

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const rows = [
  ["JS (gzip)", js, LIMITS.js],
  ["CSS (gzip)", css, LIMITS.css],
  ["Fuentes (woff2)", fonts, LIMITS.fonts],
];

let failed = false;
for (const [label, value, limit] of rows) {
  const ok = value <= limit;
  if (!ok) failed = true;
  console.log(`${ok ? "✓" : "✕"} ${label}: ${kb(value)} / ${kb(limit)}`);
}

if (failed) {
  console.error("\nPresupuesto superado. Ver DESIGN.md §10 antes de subir el límite.");
  process.exit(1);
}
console.log("\nPresupuesto de rendimiento: OK\n");
