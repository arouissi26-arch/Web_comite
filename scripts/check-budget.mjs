#!/usr/bin/env node
/**
 * check-budget.mjs — presupuesto de rendimiento POR PÁGINA, en gzip.
 *
 * La versión anterior sumaba el CSS inline de las 29 páginas y el JS inline de
 * todas juntas: eso mide el sitio entero, no lo que descarga una persona. Con
 * 29 páginas daba «3,2 MB de CSS», que no es un dato: cada una lleva el suyo
 * inline y nadie visita las 29 a la vez.
 *
 * Lo que se comprueba aquí es lo que importa:
 *  · Por cada página: bytes gzip de CSS (inline + hojas externas) y de JS
 *    (inline + módulos externos que carga AL ABRIR, no los que se cargan al
 *    pulsar un botón).
 *  · Se informa de la peor página, que es la que manda.
 *
 * JS de islas diferidas: los scripts con `type="module"` que el HTML referencia
 * con <script src> se cuentan siempre (son el JS inicial). Leaflet del mapa se
 * importa dinámicamente dentro del handler: no aparece como <script src> en el
 * HTML, así que no cuenta como inicial — y ése es justo el diseño.
 *
 * MÓDULOS INLINE: Astro envuelve cada isla en un <script type="module"> inline
 * que importa un chunk externo. Se cuentan los dos, y se leen los `import`
 * estáticos que el inline hace para cobrar el chunk aunque hoy no aparezca como
 * <script src>. Es la forma de que el número sea «lo que descarga al abrir», no
 * «lo que está en el HTML».
 */
import { readdirSync, statSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = join(process.cwd(), 'dist');
const JS_BUDGET = 20 * 1024;
const CSS_BUDGET = 40 * 1024;

const gz = (buf) => gzipSync(buf, { level: 9 }).length;

/** URL pública de un archivo de dist, para resolver imports relativos. */
const fileUrl = (full) => `/${relative(DIST, full).replace(/\\/g, '/')}`;
const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
};

const files = walk(DIST);
const assetCache = new Map();
const sizeOf = (urlPath) => {
  if (assetCache.has(urlPath)) return assetCache.get(urlPath);
  const clean = urlPath.split('?')[0].replace(/^\//, '');
  const full = join(DIST, clean);
  let n;
  try {
    n = gz(readFileSync(full));
  } catch {
    /* Asset no encontrado: lo reporta el propio navegador, no esto. */
    n = 0;
  }
  assetCache.set(urlPath, n);
  return n;
};

const rows = [];

for (const file of files) {
  if (!file.endsWith('.html')) continue;
  const isSpecimen = file.includes('_sistema');
  const html = readFileSync(file, 'utf8');

  let css = 0;
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
    css += gz(Buffer.from(m[1] ?? ''));
  }
  for (const m of html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)) {
    css += sizeOf(m[1]);
  }

  let js = 0;
  const seen = new Set();
  for (const m of html.matchAll(
    /<script(?![^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/g,
  )) {
    const body = m[1] ?? '';
    if (!body.trim()) continue;
    js += gz(Buffer.from(body));
    /* Los imports estáticos del propio inline son JS de arranque. */
    for (const imp of body.matchAll(/import\s*\(?\s*["'](\.\/[^"']+)["']/g)) {
      const target = new URL(imp[1], `https://x${fileUrl(file)}`).pathname;
      if (!seen.has(target)) {
        seen.add(target);
        js += sizeOf(target);
      }
    }
  }
  for (const m of html.matchAll(/<script[^>]+src="([^"]+)"[^>]*>/g)) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    js += sizeOf(m[1]);
  }

  rows.push({
    page: `/${relative(DIST, file)
      .replace(/index\.html$/, '')
      .replace(/\\/g, '/')}`,
    css,
    js,
    isSpecimen,
  });
}

const real = rows.filter((r) => !r.isSpecimen);
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const worstCss = real.reduce((a, b) => (b.css > a.css ? b : a), real[0]);
const worstJs = real.reduce((a, b) => (b.js > a.js ? b : a), real[0]);

console.log(`\n  CCV · presupuesto por página (gzip)`);
console.log(`  Páginas medidas: ${real.length}`);
console.log(
  `  CSS peor página: ${kb(worstCss.css).padStart(8)}  ${worstCss.page}   (límite ${kb(CSS_BUDGET)})`,
);
console.log(
  `  JS  peor página: ${kb(worstJs.js).padStart(8)}  ${worstJs.page}   (límite ${kb(JS_BUDGET)})`,
);

/* Las cinco páginas más pesadas en JS, para ver de dónde sale el gasto. */
const top = [...real].sort((a, b) => b.js - a.js).slice(0, 5);
console.log(`\n  JS inicial por página (las cinco más pesadas):`);
for (const r of top) console.log(`    ${kb(r.js).padStart(8)}  ${r.page}`);

/*
 * CAPA DIFERIDA: GSAP y sonido (src/lib/anim). No es JS inicial —se pide tras
 * `load`, cuando el navegador está libre, y nada espera por ella— pero SÍ se
 * descarga en la primera visita. Se mide aparte para que no crezca a escondidas.
 */
const DEFERRED_BUDGET = 64 * 1024;
const astroDir = join(DIST, '_astro');
let deferred = 0;
try {
  for (const name of readdirSync(astroDir)) {
    if (/^(movimiento|sonido)\.[\w-]+\.js$/.test(name))
      deferred += gz(readFileSync(join(astroDir, name)));
  }
} catch {
  /* sin _astro: no hay JS */
}
console.log(`\n  Capa diferida (GSAP + sonido): ${kb(deferred)}   (límite ${kb(DEFERRED_BUDGET)})`);

let fail = false;
if (deferred > DEFERRED_BUDGET) {
  console.error(`\n  ✗ La capa de movimiento supera su presupuesto diferido`);
  fail = true;
}
if (worstJs.js > JS_BUDGET) {
  console.error(`\n  ✗ JS inicial por encima del presupuesto en ${worstJs.page}`);
  fail = true;
}
if (worstCss.css > CSS_BUDGET) {
  console.error(`  ✗ CSS por encima del presupuesto en ${worstCss.page}`);
  fail = true;
}
if (!fail) console.log(`\n  ✓ dentro de presupuesto\n`);
process.exit(fail ? 1 : 0);
