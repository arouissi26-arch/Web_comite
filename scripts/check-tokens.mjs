#!/usr/bin/env node
/**
 * check-tokens.mjs — guardián del sistema de diseño.
 *
 * Falla (exit 1) si:
 *  1. Hay colores hex fuera de src/styles/tokens.css
 *     (permitido solo en src/design/tokens.ts, que es un espejo comprobado).
 *  2. src/design/tokens.ts no coincide con tokens.css.
 *  3. Algún par de contraste declarado no cumple su umbral WCAG.
 *
 * Uso: npm run check:tokens
 * Se ejecuta en CI antes del build: npm run lint && npm run check && npm run check:tokens && npm run build
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const TOKENS_CSS = "src/styles/tokens.css";
const TOKENS_TS = "src/design/tokens.ts";

/* ── 1. Lectura de tokens ──────────────────────────────────────────── */

const css = readFileSync(join(ROOT, TOKENS_CSS), "utf8");

/** Extrae --nombre: #hex del bloque :root. */
function readColors(source) {
  const out = {};
  for (const m of source.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\s*;/g)) {
    out[m[1]] = m[2].toLowerCase();
  }
  return out;
}
const colors = readColors(css);

/* ── 2. Hex fuera de tokens.css ────────────────────────────────────── */

const SKIP_DIRS = new Set(["node_modules", "dist", ".git", ".astro", "public"]);
const ALLOWED = new Set([TOKENS_CSS, TOKENS_TS]);
const SCAN_EXT = /\.(astro|css|ts|tsx|js|mjs|md|html)$/;

const offenders = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    const rel = relative(ROOT, full).split("\\").join("/");
    if (statSync(full).isDirectory()) {
      walk(full);
      continue;
    }
    if (!SCAN_EXT.test(name) || ALLOWED.has(rel)) continue;
    const text = readFileSync(full, "utf8");
    text.split("\n").forEach((line, i) => {
      // Ignora comentarios de documentación que solo nombran el token.
      if (/(^|\s)(\/\/|\*|<!--)/.test(line) && !/#[0-9a-fA-F]{3,8}/.test(line.replace(/^[\s*<!/-]+/, "")))
        return;
      for (const m of line.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
        offenders.push(`${rel}:${i + 1}  ${m[0]}`);
      }
    });
  }
})(ROOT);

/* ── 3. Espejo TS ↔ CSS ────────────────────────────────────────────── */

const tsSource = readFileSync(join(ROOT, TOKENS_TS), "utf8");
const mirror = {};
for (const m of tsSource.matchAll(/([a-zA-Z]+)\s*:\s*"(#[0-9a-fA-F]{3,8})"/g)) {
  mirror[m[1]] = m[2].toLowerCase();
}
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const mirrorMismatch = [];
for (const [name, value] of Object.entries(mirror)) {
  const cssName = Object.keys(colors).find((k) => camel(k) === name);
  if (!cssName) {
    mirrorMismatch.push(`tokens.ts "${name}" no existe en tokens.css`);
  } else if (colors[cssName] !== value) {
    mirrorMismatch.push(
      `tokens.ts "${name}"=${value} ≠ tokens.css --${cssName}=${colors[cssName]}`,
    );
  }
}

/* ── 4. Contraste WCAG ─────────────────────────────────────────────── */

function srgbToLinear(c) {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}
function luminance(hex) {
  const h = hex.replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h.slice(0, 6);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}
function ratio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * Pares declarados. min = umbral WCAG.
 * 4.5 = texto normal · 3 = texto grande, componentes de UI y foco.
 */
const PAIRS = [
  // Texto sobre superficies claras
  ["ink", "paper", 4.5, "texto principal"],
  ["ink", "paper-sunk", 4.5, "texto sobre panel/input"],
  ["ink-soft", "paper", 4.5, "texto secundario"],
  ["ink-soft", "paper-sunk", 4.5, "texto secundario sobre panel"],
  ["ink-mute", "paper", 4.5, "metadatos"],
  ["ink-mute", "paper-sunk", 4.5, "metadatos sobre panel"],
  ["alert", "paper", 3, "urgencia como texto grande/UI (nunca cuerpo)"],
  ["alert", "on-alert", 4.5, "urgencia sobre blanco (banner invertido)"],
  // Superficie invertida (tinta)
  ["paper", "ink", 4.5, "texto sobre sección invertida"],
  ["mark", "ink", 4.5, "marcador como relleno/realce sobre tinta"],
  ["ink-mute-on-ink", "ink", 4.5, "metadatos sobre tinta"],
  // Marcador
  ["ink", "mark", 4.5, "dato subrayado con marcador"],
  // Urgencia
  ["on-alert", "alert", 4.5, "texto del cartel urgente"],
  // Foco (≥3:1 contra el fondo adyacente)
  ["ink", "paper", 3, "anillo de foco sobre paper"],
  ["mark", "ink", 3, "anillo de foco sobre tinta"],
  ["on-alert", "alert", 3, "anillo de foco sobre alert"],
];

/** Pares prohibidos: si alguna vez pasan a ser accesibles, revisa el diseño. */
const FORBIDDEN = [
  ["ink", "alert", "tinta sobre --alert: el cartel urgente usa texto blanco"],
  ["on-alert", "mark", "blanco sobre marcador: ilegible"],
];

const failures = [];
const rows = [];

for (const [fg, bg, min, use] of PAIRS) {
  const a = colors[fg];
  const b = colors[bg];
  if (!a || !b) {
    failures.push(`Par ${fg}/${bg}: token inexistente en tokens.css`);
    continue;
  }
  const r = ratio(a, b);
  const ok = r >= min;
  rows.push(
    `${ok ? "✔" : "✘"} ${a} sobre ${b}  ${r.toFixed(2).padStart(6)}:1  (min ${min}:1)  ${use}`,
  );
  if (!ok) failures.push(`${fg}/${bg} = ${r.toFixed(2)}:1 < ${min}:1 — ${use}`);
}

for (const [fg, bg, why] of FORBIDDEN) {
  const a = colors[fg];
  const b = colors[bg];
  if (!a || !b) continue;
  const r = ratio(a, b);
  if (r >= 4.5) failures.push(`Par prohibido ${fg}/${bg} ahora pasa (${r.toFixed(2)}:1): ${why}`);
  else rows.push(`· ${a} sobre ${b}  ${r.toFixed(2).padStart(6)}:1  (prohibido, correcto)  ${why}`);
}

/* ── 5. Informe ────────────────────────────────────────────────────── */

console.log("\nContraste de tokens (WCAG 2.2)\n" + "─".repeat(72));
console.log(rows.join("\n"));

if (mirrorMismatch.length) {
  failures.push(...mirrorMismatch.map((m) => `Espejo TS: ${m}`));
}

if (offenders.length) {
  failures.push(
    `${offenders.length} hex fuera de ${TOKENS_CSS}:\n   ` + offenders.join("\n   "),
  );
}

if (failures.length) {
  console.error("\n✘ check:tokens ha fallado\n" + "─".repeat(72));
  for (const f of failures) console.error("  • " + f);
  console.error("");
  process.exit(1);
}

console.log("\n✔ check:tokens OK: sin hex fuera de tokens.css, espejo TS sincronizado, contrastes válidos.\n");
