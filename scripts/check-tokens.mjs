#!/usr/bin/env node
/**
 * check-tokens.mjs — EL GUARDIÁN DEL CONTRATO VISUAL.
 *
 * Hace tres comprobaciones y falla con código 1 si alguna no se cumple:
 *
 *  1. HEX: ningún color hexadecimal puede existir fuera del bloque @palette de
 *     src/styles/tokens.css. Ni en CSS, ni en .astro, ni en .ts, ni en SVG, ni
 *     en el sistema operativo del proyecto (excepto node_modules, dist…).
 *
 *  2. CONTRASTE: todos los pares del bloque @contrast de tokens.css se
 *     recalculan desde el hex canónico. Los pares marcados FORBIDDEN deben
 *     fallar (si pasaran, alguien habría cambiado un color sin revisar).
 *
 *  3. TOKENS MUERTOS: ningún var(--nombre) se usa sin estar definido.
 *
 * Uso:  node scripts/check-tokens.mjs        (npm run check:tokens)
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';

const ROOT = process.cwd();
const TOKENS_FILE = 'src/styles/tokens.css';
const SCAN_DIRS = ['src', 'scripts', 'public', 'docs'];
/* DESIGN.md documenta los hex canónicos a propósito (es el contrato legible):
   su auditoría es el bloque @palette, no el texto del documento. */
const SCAN_ROOT_FILES = ['astro.config.mjs'];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.astro', '.tmp-shot', 'coverage']);

/*
 * EXENCIÓN JUSTIFICADA — plantillas de CORREO.
 *
 * El correo no es una página web: Gmail, Outlook y Apple Mail ignoran
 * `var(--token)` y muchos eliminan el <style>. Los colores tienen que ir
 * literales en el HTML. Esta lista es explícita y cualquier archivo nuevo
 * obliga a editar el script a mano, así que no puede crecer por accidente.
 *
 * La exención se ANUNCIA en cada ejecución: si alguien la amplía sin querer,
 * se ve en el log.
 */
const COLOR_EXEMPT_FILES = new Set([
  'src/lib/server/html-mail.ts',
  'src/lib/server/correo-plantilla.ts',
]);
const TEXT_EXT = new Set([
  '.css',
  '.astro',
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.json',
  '.md',
  '.svg',
  '.html',
  '.yml',
  '.yaml',
]);

const errors = [];
const warnings = [];

/* ────────────────────────────────────────────────────────────────────────────
   0 · Utilidades
   ──────────────────────────────────────────────────────────────────────────── */

function walk(dir, out = []) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (TEXT_EXT.has(extname(name))) out.push(full);
  }
  return out;
}

function readTokens() {
  return readFileSync(join(ROOT, TOKENS_FILE), 'utf8');
}

/** Extrae el bloque entre los marcadores BLOQUE @name / FIN BLOQUE @name */
function extractBlock(css, name) {
  const start = css.indexOf(`BLOQUE @${name}`);
  const end = css.indexOf(`FIN BLOQUE @${name}`);
  if (start === -1 || end === -1) return '';
  return css.slice(start, end);
}

/** Convierte #RGB, #RGBA, #RRGGBB, #RRGGBBAA a {r,g,b,a} 0–255 / 0–1 */
function parseHex(hex) {
  const h = hex.replace('#', '');
  if (![3, 4, 6, 8].includes(h.length)) return null;
  const expand = (s) => (s.length === 1 ? s + s : s);
  const parts = h.length <= 4 ? h.split('').map(expand) : (h.match(/.{2}/g) ?? []);
  if (parts.length < 3) return null;
  return {
    r: parseInt(parts[0], 16),
    g: parseInt(parts[1], 16),
    b: parseInt(parts[2], 16),
    a: parts[3] ? parseInt(parts[3], 16) / 255 : 1,
  };
}

function relLum({ r, g, b }) {
  const f = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/** Ratio de contraste WCAG con mezcla alfa sobre el fondo (alpha blending). */
function contrast(fg, bg) {
  let f = fg;
  if (fg.a < 1) {
    f = {
      r: fg.r * fg.a + bg.r * (1 - fg.a),
      g: fg.g * fg.a + bg.g * (1 - fg.a),
      b: fg.b * fg.a + bg.b * (1 - fg.a),
      a: 1,
    };
  }
  const L1 = relLum(f);
  const L2 = relLum(bg);
  const [hi, lo] = L1 > L2 ? [L1, L2] : [L2, L1];
  return (hi + 0.05) / (lo + 0.05);
}

/* ────────────────────────────────────────────────────────────────────────────
   1 · PALETA canónica
   ──────────────────────────────────────────────────────────────────────────── */

const tokensCss = readTokens();
const paletteBlock = extractBlock(tokensCss, 'palette');
const palette = new Map();
for (const line of paletteBlock.split('\n')) {
  const m = line.match(/^\s*(--[\w-]+)\s+(#[0-9A-Fa-f]{3,8})\s*$/);
  if (m?.[1] && m[2]) palette.set(m[1], m[2].toUpperCase());
}
if (palette.size === 0) errors.push(`${TOKENS_FILE}: no se ha podido leer el bloque @palette.`);

/** Todos los hex declarados en :root (para resolver alias y semánticos) */
const rootHex = new Map();
for (const m of tokensCss.matchAll(/(--[\w-]+)\s*:\s*(#[0-9A-Fa-f]{3,8})\s*;/g)) {
  rootHex.set(m[1], m[2].toUpperCase());
}

/* ────────────────────────────────────────────────────────────────────────────
   2 · HEX FUERA DE tokens.css
   ──────────────────────────────────────────────────────────────────────────── */

const files = [
  ...SCAN_DIRS.flatMap((d) => walk(join(ROOT, d))),
  ...SCAN_ROOT_FILES.map((f) => join(ROOT, f)).filter((f) => {
    try {
      return statSync(f).isFile();
    } catch {
      return false;
    }
  }),
];

const HEX_RE = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b/g;

/* El propio checker menciona hex en comentarios: no se audita a sí mismo.
   public/og/*.svg lo genera gen-og.mjs desde @palette: es derivado. */
/* Regla de contrato (DESIGN.md §4): las MAYÚSCULAS sólo existen en los sellos
   de estado. Si alguien vuelve a poner `text-transform: uppercase` en otra
   clase, esto falla y le obliga a justificarlo en el contrato. */
const UPPERCASE_ALLOW = new Set(['.stamp', '.mark-band']);
for (const file of files) {
  if (!file.endsWith('.css') && !file.endsWith('.astro')) continue;
  const text = readFileSync(file, 'utf8');
  const re = /\.([a-zA-Z0-9_-]+)[^{]*\{[^}]*text-transform:\s*uppercase/g;
  for (const m of text.matchAll(re)) {
    if (!UPPERCASE_ALLOW.has(`.${m[1]}`)) {
      errors.push(
        `${file}: \`text-transform: uppercase\` en \`.${m[1]}\`. DESIGN.md §4 reserva las mayúsculas a los sellos: usa caja natural o añade la excepción al contrato.`,
      );
    }
  }
}

const GENERATED = new Set([
  'scripts/check-tokens.mjs',
  'public/favicon.svg', // rasterizable por los navegadores; valores de @palette
  'src/data/contrast.generated.json', // generado por prepare-contrast.mjs
]);

const exempted = [];
for (const file of files) {
  const rel = relative(ROOT, file);
  if (rel === TOKENS_FILE) continue;
  if (GENERATED.has(rel)) continue;
  if (COLOR_EXEMPT_FILES.has(rel)) {
    exempted.push(rel);
    continue;
  }
  const text = readFileSync(file, 'utf8');
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    // Ignora anclas de URL (#contingut) y comentarios de markdown con ids
    for (const match of line.matchAll(HEX_RE)) {
      const after = line.slice(
        (match.index ?? 0) + match[0].length,
        (match.index ?? 0) + match[0].length + 1,
      );
      // #abc) o #abc; de un id de ancla no es color; pero pedimos contexto:
      // Descarta anclas: href="#contingut", [id="x"] o "#sistema" al final de línea
      const before = line.slice(Math.max(0, (match.index ?? 0) - 8), match.index ?? 0);
      if (/(href|id)=["']?$/.test(before)) continue;
      // Descarta menciones en prosa dentro de comentarios sin propiedad CSS
      if (/^\s*(\*|\/\/|#)/.test(line) && !/:\s*#|fill=|stroke=|color:/.test(line)) continue;
      const isColourPos = [';', ')', '"', "'"].includes(after) || after === '';
      if (isColourPos) {
        errors.push(
          `${rel}:${i + 1} hex literal ${match[0]} — usa un token de ${TOKENS_FILE}.\n    ${line.trim()}`,
        );
      }
    }
  });
}

if (exempted.length > 0) {
  console.log(
    `[tokens] ${exempted.length} archivo(s) exento(s) de la regla de color (correo HTML, sin var()):`,
  );
  for (const f of exempted) console.log(`  · ${f}`);
}

/* ────────────────────────────────────────────────────────────────────────────
   3 · CONTRASTE
   ──────────────────────────────────────────────────────────────────────────── */

const contrastBlock = extractBlock(tokensCss, 'contrast');
const rows = [];
for (const line of contrastBlock.split('\n')) {
  const m = line.match(
    /^\s*([\w-]+)\s*\|\s*(--[\w-]+)\s*\|\s*(--[\w-]+)\s*\|\s*(FORBIDDEN|[\d.]+)\s*$/,
  );
  if (m?.[1] && m[2] && m[3] && m[4]) rows.push({ name: m[1], fg: m[2], bg: m[3], min: m[4] });
}
if (rows.length === 0) errors.push(`${TOKENS_FILE}: no se ha podido leer el bloque @contrast.`);

function resolveHex(token) {
  const direct = rootHex.get(token) ?? palette.get(token);
  if (!direct) return null;
  return parseHex(direct);
}

const contrastReport = [];
for (const row of rows) {
  const fg = resolveHex(row.fg);
  const bg = resolveHex(row.bg);
  if (!fg || !bg) {
    errors.push(`@contrast "${row.name}": token desconocido (${row.fg} / ${row.bg}).`);
    continue;
  }
  // Los pares con alfa se mezclan sobre blanco para el informe
  const ratio = contrast(fg, bg);
  const rounded = Math.round(ratio * 100) / 100;

  if (row.min === 'FORBIDDEN') {
    // Debe FALLAR: si pasara, el color ha cambiado y hay que revisar el diseño
    const limit = 4.5;
    if (ratio >= limit) {
      errors.push(
        `@contrast "${row.name}" está marcado FORBIDDEN pero ahora pasa (${rounded}:1 ≥ ${limit}). ` +
          `Alguien ha cambiado un color: revisa DESIGN.md antes de quitar la prohibición.`,
      );
    } else {
      contrastReport.push({ ...row, ratio: rounded, ok: true, forbidden: true });
    }
    continue;
  }

  const min = Number(row.min);
  const ok = ratio >= min;
  contrastReport.push({ ...row, ratio: rounded, ok, forbidden: false });
  if (!ok) {
    errors.push(
      `@contrast "${row.name}" (${row.fg} sobre ${row.bg}) = ${rounded}:1 < mínimo ${min}:1`,
    );
  }
}

/* ────────────────────────────────────────────────────────────────────────────
   4 · TOKENS MUERTOS
   ──────────────────────────────────────────────────────────────────────────── */

const defined = new Set([...tokensCss.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));

/** Tokens definidos fuera de tokens.css (los de los componentes) */
for (const file of files.filter((f) => f.endsWith('.css') || f.endsWith('.astro'))) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/(--[\w-]+)\s*:/g)) {
    if (m[1]) defined.add(m[1]);
  }
}

const used = new Set();
for (const file of files) {
  const rel = relative(ROOT, file);
  if (GENERATED.has(rel)) continue;
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/var\(\s*(--[\w-]+)/g)) {
    if (m[1]) used.add(m[1]);
  }
}
used.delete('--token'); // aparece en la documentación como ejemplo de sintaxis

for (const token of used) {
  if (!defined.has(token)) {
    errors.push(`var(${token}) se usa pero no está definido en ${TOKENS_FILE}.`);
  }
}

/* Tokens de tokens.css que nadie usa: aviso, no error (pueden ser del kit) */
const unused = [...defined].filter((t) => !used.has(t) && t.startsWith('--'));
if (unused.length > 0) {
  warnings.push(
    `${unused.length} tokens sin uso: ${unused.slice(0, 12).join(', ')}${unused.length > 12 ? '…' : ''}`,
  );
}

/* ────────────────────────────────────────────────────────────────────────────
   5 · INFORME
   ──────────────────────────────────────────────────────────────────────────── */

const pad = (s, n) => String(s).padEnd(n);
console.log('\n  CCV · check:tokens\n');
console.log('  ' + pad('PAR DE CONTRASTE', 26) + pad('RATIO', 10) + pad('MÍN', 6) + 'ESTADO');
console.log('  ' + '─'.repeat(58));
for (const r of contrastReport) {
  const state = r.forbidden ? 'prohibido (ok)' : r.ok ? 'AA' : 'FALLA';
  console.log(
    '  ' + pad(r.name, 26) + pad(`${r.ratio}:1`, 10) + pad(r.forbidden ? '—' : r.min, 6) + state,
  );
}
console.log('');

if (warnings.length) {
  for (const w of warnings) console.log(`  aviso: ${w}`);
  console.log('');
}

if (errors.length) {
  console.error(`  ✗ ${errors.length} error(es):\n`);
  for (const e of errors) console.error(`   · ${e}`);
  console.error('');
  process.exit(1);
}

console.log(
  `  ✓ ${files.length} archivos revisados · ${palette.size} colores canónicos · ${rows.length} pares de contraste · 0 hex fuera de tokens.css\n`,
);
