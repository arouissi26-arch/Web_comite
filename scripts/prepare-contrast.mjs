#!/usr/bin/env node
/**
 * scripts/prepare-contrast.mjs — resuelve los pares de contraste de tokens.css
 * a hex canónicos EN UN ARCHIVO GENERADO (src/styles/contrast.generated.css).
 *
 * Por qué: el bloque @contrast de tokens.css usa NOMBRES de token para ser
 * legible y mantenible, pero un navegador no puede pintar una tabla con ellos.
 * En vez de escribir los hex a mano en la página (prohibido por el contrato),
 * los resolvemos aquí desde el bloque @palette. Si alguien cambia un color,
 * la tabla del espécimen cambia sola en el siguiente build.
 *
 * El CSS generado es la fuente que consume Mapband… perdón, la tabla del
 * espécimen; no duplica ningún valor a mano.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const css = readFileSync(join(ROOT, 'src/styles/tokens.css'), 'utf8');

/* Se resuelven TODOS los tokens declarados en :root (no sólo el bloque
   @palette): --focus, --on-ink, etc. son alias legítimos y la tabla de
   contraste los necesita en hex. */
const palette = new Map();
for (const m of css.matchAll(/(--[\w-]+)\s*:\s*(#[0-9A-Fa-f]{3,8})\s*;/g)) {
  if (m[1] && m[2]) palette.set(m[1], m[2].toUpperCase());
}

function lum(hex) {
  const h = hex.replace('#', '');
  const full =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h.slice(0, 6);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const f = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function ratio(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

const contrastBlock = css.split('BLOQUE @contrast')[1]?.split('FIN BLOQUE')[0] ?? '';
const pairs = [];
for (const line of contrastBlock.split('\n')) {
  const m = line.match(
    /^\s*([\w-]+)\s*\|\s*(--[\w-]+)\s*\|\s*(--[\w-]+)\s*\|\s*(FORBIDDEN|[\d.]+)\s*$/,
  );
  if (m?.[1] && m[2] && m[3] && m[4]) {
    pairs.push({ name: m[1], fg: m[2], bg: m[3], min: m[4] });
  }
}

/* JSON generado: la página-espécimen lo importa y pinta la tabla. Es datos
   derivados, no una segunda fuente: sale de tokens.css en cada build. */
/* Un par FORBIDDEN está "cumpliendo el contrato" cuando su ratio FALLA
   (si pasara, el uso prohibido sería legible y alguien podría colarlo). Por
   eso `ok` no es ratio ≥ mínimo sino la condición de contrato, igual que en
   check-tokens.mjs. Los dos scripts deben contar la misma historia. */
const rows = pairs.map((p) => {
  const fg = palette.get(p.fg);
  const bg = palette.get(p.bg);
  const r = fg && bg ? ratio(fg, bg) : 0;
  const forbidden = p.min === 'FORBIDDEN';
  const min = forbidden ? null : Number(p.min);
  return {
    name: p.name,
    fg: p.fg,
    bg: p.bg,
    fgHex: fg ?? '',
    bgHex: bg ?? '',
    ratio: r,
    min,
    forbidden,
    ok: forbidden ? r < 4.5 : r >= (min ?? 0),
  };
});

mkdirSync(join(ROOT, 'src/data'), { recursive: true });
writeFileSync(
  join(ROOT, 'src/data/contrast.generated.json'),
  JSON.stringify({ generatedFrom: 'src/styles/tokens.css', pairs: rows }, null, 2) + '\n',
);
const unresolved = rows.filter((r) => !r.fgHex || !r.bgHex);
if (unresolved.length > 0) {
  console.error('[contrast] tokens sin resolver:', unresolved.map((r) => r.name).join(', '));
  process.exit(1);
}
console.log(`[contrast] ${rows.length} pares resueltos desde tokens.css`);
