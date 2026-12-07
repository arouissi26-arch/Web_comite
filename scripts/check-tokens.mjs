#!/usr/bin/env node
/**
 * check-tokens.mjs — el guardián del sistema de diseño.
 *
 * Qué comprueba:
 *  1. HEX FUERA DE LUGAR: ningún hex literal (#rrggbb / #rgb) puede aparecer
 *     en CSS o componentes fuera de src/styles/tokens.css.
 *     Excepciones declaradas (con motivo) en ALLOWED: theme-color del <meta>,
 *     el propio DESIGN.md y esta lista.
 *  2. TOKENS HUÉRFANOS: avisa si un token definido en tokens.css no se usa
 *     en ningún sitio (permite detectar restos de decisiones muertas).
 *  3. CONTRASTE: recalcula con la fórmula WCAG 2.2 los pares declarados en
 *     CONTRAST_PAIRS (los mismos que documenta DESIGN.md) y falla si alguno
 *     queda por debajo del mínimo de su categoría.
 *
 * Uso:
 *   npm run check:tokens            → todo
 *   npm run test:css               → solo CSS/hex
 *
 * Salida: código 0 si todo pasa, 1 si algo falla. Pensado para CI.
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, extname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TOKENS_FILE = join(ROOT, "src/styles/tokens.css");
const SCAN_DIRS = ["src", "public"];
const SCAN_EXT = new Set([".css", ".astro", ".ts", ".js", ".mjs", ".html", ".svg", ".md"]);

/** Hex que están permitidos fuera de tokens.css, cada uno con su motivo. */
const ALLOWED = new Map([
  ["src/layouts/BaseLayout.astro", "theme-color del navegador: no admite var() en el atributo"],
  ["src/data/demo.ts", "material de demostración del espécimen (no es UI)"],
  [
    "public/favicon.svg",
    "un favicon no puede leer variables CSS: replica los valores de tokens.css",
  ],
  [
    "public/og/og-template.html",
    "plantilla de la imagen OG: se renderiza fuera del navegador, sin CSS del sitio",
  ],
  ["DESIGN.md", "documentación: la tabla de tokens es su razón de ser"],
]);

const CONTRAST_PAIRS = [
  // [etiqueta, primer plano, fondo, mínimo]
  ["tinta sobre papel", "--ink", "--paper", 4.5],
  ["tinta suave sobre papel", "--ink-soft", "--paper", 4.5],
  ["tinta atenuada sobre papel", "--ink-mute", "--paper", 4.5],
  ["tinta atenuada sobre panel", "--ink-mute", "--paper-sunk", 4.5],
  ["papel sobre tinta (invertido)", "--on-ink", "--ink", 4.5],
  ["blanco sobre alerta", "--on-alert", "--alert", 4.5],
  ["tinta sobre marcador", "--on-mark", "--mark", 4.5],
  ["alerta profunda sobre papel", "--alert-deep", "--paper", 4.5],
  ["alerta profunda sobre panel", "--alert-deep", "--paper-sunk", 4.5],
  ["marcador sobre tinta (acento invertido)", "--mark", "--ink", 4.5],
  ["foco sobre papel (UI)", "--focus-on-paper", "--paper", 3],
  ["foco sobre tinta (UI)", "--focus-on-ink", "--ink", 3],
  ["regla fuerte sobre papel (UI)", "--ink", "--paper", 3],
  ["hairline sobre papel (decorativo)", "--line-soft", "--paper", 1.8],
  ["borde de campo sobre panel (UI)", "--border-input", "--paper-sunk", 3],
];

/* ------------------------------------------------------------------ utils */

function walk(dir, out = []) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    if (name === "node_modules" || name === "dist" || name === ".astro") continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (SCAN_EXT.has(extname(p))) out.push(p);
  }
  return out;
}

function rel(p) {
  return relative(ROOT, p).replaceAll("\\", "/");
}

function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

function parseHexColors() {
  const src = readFileSync(TOKENS_FILE, "utf8");
  const map = new Map();
  const re = /--([\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8})\b/g;
  let m;
  while ((m = re.exec(src))) map.set(`--${m[1]}`, m[2].toLowerCase());
  // resolve var() aliases like --on-mark: var(--ink)
  const aliasRe = /--([\w-]+)\s*:\s*var\(--([\w-]+)\)/g;
  while ((m = aliasRe.exec(src))) {
    if (map.has(`--${m[2]}`)) map.set(`--${m[1]}`, map.get(`--${m[2]}`));
  }
  return map;
}

const toRgb = (hex) => {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};

const channel = (c) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex) => {
  const [r, g, b] = toRgb(hex).map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a, b) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

/* ----------------------------------------------------------------- checks */

const errors = [];
const notes = [];

/* 1. hex fuera de tokens.css */
const files = SCAN_DIRS.flatMap((d) => walk(join(ROOT, d)));
files.push(join(ROOT, "DESIGN.md"), join(ROOT, "CLAUDE.md"), join(ROOT, "AGENTS.md"));
const hexRe = /#[0-9a-fA-F]{3,8}\b/g;
let hexCount = 0;

for (const file of files) {
  let src;
  try {
    src = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  if (file === TOKENS_FILE) continue;
  const key = rel(file);
  if (ALLOWED.has(key)) continue;

  // En SVG los id de filtro/clip pueden contener hex; aquí no hay SVG complejos.
  const lines = stripComments(src).split("\n");
  lines.forEach((line, i) => {
    const found = line.match(hexRe);
    if (!found) return;
    // ignora fragmentos de URL (#main, #poster-title) y entidades numéricas
    const real = found.filter((h) => /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(h));
    if (real.length === 0) return;
    hexCount += real.length;
    errors.push(
      `${key}:${i + 1} → hex literal fuera de tokens.css: ${real.join(", ")}. ` +
        `Añádelo a tokens.css y usa var(--token).`,
    );
  });
}

/* 2. tokens huérfanos (solo informativo) */
const tokensSrc = readFileSync(TOKENS_FILE, "utf8");
/* Un token marcado con "@reserved" está declarado a propósito para una
   tanda posterior: no cuenta como huérfano. */
const defined = [...tokensSrc.matchAll(/^\s*(--[\w-]+)\s*:[^\n]*$/gm)]
  .filter((m) => !m[0].includes("@reserved"))
  .map((m) => m[1]);
const allSource = files
  .map((f) => {
    try {
      return readFileSync(f, "utf8");
    } catch {
      return "";
    }
  })
  .join("\n");
const orphans = [...new Set(defined)].filter((tok) => {
  const uses = allSource.split(tok).length - 1;
  return uses <= 1; // solo su definición
});
if (orphans.length) {
  notes.push(
    `${orphans.length} token(s) definidos y no usados todavía: ${orphans.join(", ")}. ` +
      `Si es intencionado (reservado para la siguiente tanda), déjalo; si no, bórralo.`,
  );
}

/* 3. contraste */
if (!process.argv.includes("--only-css")) {
  const colors = parseHexColors();
  const rows = [];
  for (const [label, fg, bg, min] of CONTRAST_PAIRS) {
    const a = colors.get(fg);
    const b = colors.get(bg);
    if (!a || !b) {
      errors.push(`Contraste: no encuentro ${!a ? fg : bg} como hex en tokens.css.`);
      continue;
    }
    const ratio = contrast(a, b);
    const ok = ratio >= min;
    rows.push({ label, fg, bg, a, b, ratio, min, ok });
    if (!ok) {
      errors.push(
        `Contraste insuficiente: ${label} (${fg} ${a} / ${bg} ${b}) = ` +
          `${ratio.toFixed(2)}:1, mínimo ${min}:1.`,
      );
    }
  }
  // Pares que deben FALLAR (documentados como prohibidos).
  const forbidden = [
    ["tinta sobre alerta (prohibido)", "--ink", "--alert", 4.5],
    ["marcador sobre papel (prohibido como texto)", "--mark", "--paper", 4.5],
  ];
  for (const [label, fg, bg] of forbidden) {
    const a = colors.get(fg);
    const b = colors.get(bg);
    if (!a || !b) continue;
    const ratio = contrast(a, b);
    if (ratio >= 4.5) {
      errors.push(
        `${label}: ahora pasa (${ratio.toFixed(2)}:1). Revisa la documentación: ` +
          `la regla de uso ha cambiado y DESIGN.md debe actualizarse.`,
      );
    } else {
      rows.push({ label, fg, bg, a, b, ratio, min: 4.5, ok: false, expected: true });
    }
  }

  await writeContrastReport(rows);
}

/* ---------------------------------------------------------------- informes */

async function writeContrastReport(rows) {
  const lines = [
    "# Tabla de contrastes (generada)",
    "",
    "> No editar a mano: la genera `npm run check:tokens` con la fórmula WCAG 2.2.",
    "> Si un par cambia, el script falla antes de que llegue a producción.",
    "",
    "| Par | Primer plano | Fondo | Ratio | Mínimo | Resultado |",
    "| --- | --- | --- | ---: | ---: | --- |",
    ...rows.map(
      (r) =>
        `| ${r.label} | \`${r.fg}\` ${r.a} | \`${r.bg}\` ${r.b} | ${r.ratio.toFixed(2)}:1 | ${r.min}:1 | ${
          r.expected ? "prohibido (correcto)" : r.ok ? "pasa" : "FALLA"
        } |`,
    ),
    "",
  ];
  try {
    const { writeFileSync, mkdirSync } = await import("node:fs");
    mkdirSync(join(ROOT, "docs"), { recursive: true });
    writeFileSync(join(ROOT, "docs/sistema-contraste.md"), lines.join("\n"));
  } catch (e) {
    notes.push(`No pude escribir docs/sistema-contraste.md: ${String(e)}`);
  }
}

/* ------------------------------------------------------------------ salida */

const brand = "CCV · check:tokens";
if (notes.length) {
  console.log(`\n${brand} — avisos`);
  for (const n of notes) console.log(`  · ${n}`);
}

if (errors.length) {
  console.error(`\n${brand} — ${errors.length} error(es)`);
  for (const e of errors) console.error(`  ✕ ${e}`);
  console.error("\nCorrige los errores antes de seguir. Ver DESIGN.md.\n");
  process.exit(1);
}

console.log(
  `\n${brand} — OK · hex fuera de tokens.css: ${hexCount} · ` +
    `pares de contraste: ${process.argv.includes("--only-css") ? "omitidos" : "verificados"}\n`,
);
