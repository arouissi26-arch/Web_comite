#!/usr/bin/env node
/**
 * check:tokens — auditor del contracte visual.
 *   1) FALLA si hi ha `hex` (o funcions de color rgb/hsl/oklch) fora de
 *      src/styles/tokens.css — la font única de veritat.
 *   2) Calcula els contrastos WCAG 2.2 dels parells de rols (PAIRS) i
 *      FALLA si un parell de text baixa de 4.5:1 o un element UI/focus
 *      de 3:1.
 *   3) Imprimeix la taula de parells (mateix contingut que DESIGN.md).
 *
 * Ús: `npm run check:tokens` · enganxat al CI abans de build+lint+typecheck.
 * Zero dependències: node >= 20.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseTokens, contrast, PAIRS } from './color.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const TOKENS_FILE = join(SRC, 'styles', 'tokens.css');

/* ── 1. Cap color literal fora de tokens.css ─────────────────────────── */

const HEX_RE =
  /#[0-9a-fA-F]{8}(?![0-9a-fA-F\w])|#[0-9a-fA-F]{6}(?![0-9a-fA-F\w])|#[0-9a-fA-F]{3}(?![0-9a-fA-F\w])/g;
const COLOR_FN_RE = /\b(?:rgba?|hsla?|oklch|oklab|color-mix)\s*\(/gi;

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, files);
    else if (/\.(css|astro|ts|tsx|js|mjs)$/.test(entry.name)) files.push(p);
  }
  return files;
}

/* Tokens globals (font única) — abans de validar var() al codi.
   parseTokens només llegeix els colors; per a var() cal tot el fitxer. */
const tokensCss = readFileSync(TOKENS_FILE, 'utf8');
const tokens = parseTokens(tokensCss);
const tokensRef = new Set(
  [...tokensCss.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)].map((m) => m[1]),
);

const violations = [];
const files = walk(SRC);

/* 1b) Tota var(--…) ha d'existir com a token (o com a local del fitxer).
      Protegeix errors com --focus-w o --white que deixen CSS invàlid. */
const VAR_RE = /var\(\s*(--[a-zA-Z0-9-]+)/g;
const LOCAL_DEF_RE = /(--[a-zA-Z0-9-]+)\s*:/g;

for (const file of files) {
  if (file === TOKENS_FILE) continue;
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(HEX_RE)) {
    violations.push(`${relative(ROOT, file)}: color literal «${m[0]}» (només tokens.css)`);
  }
  for (const m of src.matchAll(COLOR_FN_RE)) {
    violations.push(`${relative(ROOT, file)}: funció de color «${m[0].trim()}» (només tokens.css)`);
  }

  const locals = new Set([...src.matchAll(LOCAL_DEF_RE)].map((m) => m[1]));
  for (const m of src.matchAll(VAR_RE)) {
    const name = m[1];
    if (!tokensRef.has(name) && !locals.has(name)) {
      violations.push(
        `${relative(ROOT, file)}: var(${name}) no existeix a tokens.css (CSS invàlid)`,
      );
    }
  }
}

/* 1c) --mark mai com a color de text/farcit de text (DESIGN §4: el mark és
      un FARCI darrere la dada clau, mai text — com a text dona 1,27:1).
      Detectat a l'auditoria del 2026-12-08 en5 llocs. */
const MARK_TEXT_RE = /(?:^|[;{])\s*(?:color|fill)\s*:\s*var\(\s*--mark\s*\)/gm;
for (const file of files) {
  if (file === TOKENS_FILE) continue;
  const src = readFileSync(file, 'utf8');
  for (const _ of src.matchAll(MARK_TEXT_RE)) {
    violations.push(
      `${relative(ROOT, file)}: --mark com a color de text (1,27:1) — usa'l com a background darrere la dada`,
    );
  }
}

/* ── 2. Tokens obligatoris i contrastos ──────────────────────────────── */

const REQUIRED = [
  '--paper', '--paper-sunk', '--ink', '--ink-soft', '--ink-mute', '--paper-mute',
  '--mark', '--alert', '--on-alert', '--focus',
];
for (const name of REQUIRED) {
  if (!tokens[name]) violations.push(`tokens.css: falta el token ${name}`);
}

const results = [];
for (const [fg, bg, kind, note] of PAIRS) {
  const a = tokens[fg];
  const b = tokens[bg];
  if (!a || !b) {
    violations.push(`contrast: tokens absents ${fg} / ${bg}`);
    continue;
  }
  const ratio = contrast(a, b);
  const min = kind === 'text' ? 4.5 : kind === 'ui' ? 3 : 0;
  const ok = ratio + 1e-9 >= min;
  if (!ok) {
    violations.push(
      `contrast: ${fg} sobre ${bg} = ${ratio.toFixed(2)}:1 (< ${min}:1) — ${note}`,
    );
  }
  results.push({ fg, bg, ratio, min, kind, note, ok });
}

/* ── 3. Informe ──────────────────────────────────────────────────────── */

console.log('\n## Parells de contrast (WCAG 2.2)\n');
console.log('| Parell | RATIO | Mínim | OK | Ús |');
console.log('|---|---:|---:|:---:|---|');
for (const r of results) {
  const minLabel = r.kind === 'info' ? '—' : `${r.min}:1`;
  console.log(
    `| ${r.fg} on ${r.bg} | ${r.ratio.toFixed(2)}:1 | ${minLabel} | ${r.ok ? '✓' : '✗'} | ${r.note} |`,
  );
}

if (violations.length) {
  console.error('\n✗ check:tokens ha fallat:');
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}
console.log('\n✓ check:tokens: cap hex fora de tokens.css · contrastos OK\n');
