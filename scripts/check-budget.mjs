#!/usr/bin/env node
/**
 * check-budget.mjs — presupuesto de rendimiento, comprobado en el build.
 * Regla del proyecto: JS inicial ≤ 100 KB (aquí nos sobra margen: no hay
 * framework en cliente) y CSS total ≤ 80 KB (se sirve inline).
 */
import { readdirSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIST = join(process.cwd(), 'dist');
const JS_BUDGET = 100 * 1024;
const CSS_BUDGET = 80 * 1024;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

let js = 0;
let cssExternal = 0;
let cssInline = 0;
let specimenCss = 0;
let pages = 0;

/* El espécimen (_sistema) es una página interna de validación: no se publica y
   no debe consumir el presupuesto de las páginas reales. Se mide aparte. */
for (const file of walk(DIST)) {
  if (file.endsWith('.js')) js += statSync(file).size;
  if (file.endsWith('.css')) cssExternal += statSync(file).size;
  if (file.endsWith('.html')) {
    const isSpecimen = file.includes('_sistema');
    if (!isSpecimen) pages++;
    const html = readFileSync(file, 'utf8');
    for (const m of html.matchAll(/<style>([\s\S]*?)<\/style>/g)) {
      const bytes = Buffer.byteLength(m[1] ?? '');
      if (isSpecimen) specimenCss += bytes;
      else cssInline += bytes;
    }
    for (const m of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) {
      if (!isSpecimen) js += Buffer.byteLength(m[1] ?? '');
    }
  }
}

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log(`\n  CCV · presupuesto de rendimiento`);
console.log(`  JS total:   ${kb(js)}  (límite ${kb(JS_BUDGET)})`);
console.log(`  CSS total:  ${kb(cssExternal + cssInline)}  (límite ${kb(CSS_BUDGET)})`);
console.log(`  Páginas:    ${pages}`);
console.log(`  (espécimen, fuera de presupuesto: ${kb(specimenCss)} CSS)\n`);

let fail = false;
if (js > JS_BUDGET) {
  console.error(`  ✗ JS por encima del presupuesto.`);
  fail = true;
}
if (cssExternal + cssInline > CSS_BUDGET) {
  console.error(`  ✗ CSS por encima del presupuesto.`);
  fail = true;
}
if (fail) process.exit(1);
console.log('  ✓ dentro de presupuesto\n');
