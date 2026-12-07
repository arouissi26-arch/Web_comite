#!/usr/bin/env node
/**
 * content-check.mjs — validación de contenido que zod no puede expresar.
 *
 * Se ejecuta ANTES de `astro build` (ver package.json) y en CI.
 * Falla (exit 1) si:
 *  1. Los comunicados no están numerados 1..N de forma correlativa
 *     (hueco o duplicado).
 *  2. Algún comunicado no tiene registro de cambios.
 *  3. En producción queda algún dato de muestra (`example: true`).
 *
 * Avisa (no falla) si:
 *  · Falta la traducción al castellano de algún campo visible.
 *  · Hay campos pendientes que dependen del centro.
 *
 * Uso:
 *   node scripts/content-check.mjs            # modo desarrollo
 *   node scripts/content-check.mjs --production
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";

const ROOT = process.cwd();
const PROD = process.argv.includes("--production");
const errors = [];
const warnings = [];

/* ── Comunicados ──────────────────────────────────────────────────── */

const dir = join(ROOT, "src/content/comunicats");
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".md")) : [];

const releases = files.map((file) => {
  const raw = readFileSync(join(dir, file), "utf8");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m?.[1]) {
    errors.push(`${file}: frontmatter YAML ausente o mal cerrado`);
    return null;
  }
  try {
    return { file, data: YAML.parse(m[1]) };
  } catch (e) {
    errors.push(`${file}: YAML inválido — ${e.message}`);
    return null;
  }
}).filter(Boolean);

const numbers = releases
  .map((r) => r.data.number)
  .filter((n) => typeof n === "number")
  .sort((a, b) => a - b);

const dupes = numbers.filter((n, i) => numbers.indexOf(n) !== i);
if (dupes.length) errors.push(`Números de comunicado duplicados: ${[...new Set(dupes)].join(", ")}`);

const max = numbers.at(-1) ?? 0;
const missing = [];
for (let n = 1; n <= max; n++) if (!numbers.includes(n)) missing.push(n);
if (missing.length) {
  errors.push(
    `Numeración con huecos (los comunicados son correlativos): falta ${missing
      .map((n) => String(n).padStart(2, "0"))
      .join(", ")}`,
  );
}

for (const r of releases) {
  const { file, data } = r;
  if (!Array.isArray(data.canvis) || data.canvis.length === 0) {
    errors.push(`${file}: sin registro de cambios (un comunicado nunca se edita en silencio)`);
  }
  if (PROD && data.example === true) {
    errors.push(
      `${file}: dato de muestra (example: true) en build de producción. ` +
        `Sustituye el contenido real o publica con datos reales antes de desplegar.`,
    );
  }
  if (!data.title?.es || !data.summary?.es) {
    warnings.push(`${file}: falta traducción al castellano (se mostrará el catalán con aviso)`);
  }
}

/* ── Vagues ───────────────────────────────────────────────────────── */

const vdir = join(ROOT, "src/content/vagues");
const vfiles = existsSync(vdir) ? readdirSync(vdir).filter((f) => f.endsWith(".yaml")) : [];

const vagues = vfiles.map((file) => {
  try {
    return { file, data: YAML.parse(readFileSync(join(vdir, file), "utf8")) };
  } catch (e) {
    errors.push(`${file}: YAML inválido — ${e.message}`);
    return null;
  }
}).filter(Boolean);

for (const { file, data } of vagues) {
  if (PROD && data.example === true) {
    errors.push(`${file}: vaga de ejemplo (example: true) en build de producción.`);
  }
  if (data.centreRequirements?.status === "pending") {
    warnings.push(
      `${file}: requisitos del centre pendientes (depende del centro, no del desarrollo)`,
    );
  }
  if (!data.title?.es) {
    warnings.push(`${file}: falta traducción al castellano del título`);
  }
  if (data.points?.some((p) => !p.name?.es)) {
    warnings.push(`${file}: algún punto de concentración sin traducción al castellano`);
  }
}

/* ── Informe ──────────────────────────────────────────────────────── */

const mode = PROD ? "producción" : "desarrollo";
console.log(
  `\nContenido · modo ${mode} · ${releases.length} comunicat(s), ${vagues.length} vaga(s)\n` +
    "─".repeat(72),
);
if (numbers.length) console.log(`  Numeración: ${numbers.map((n) => String(n).padStart(2, "0")).join(" · ")}`);
if (warnings.length) {
  console.log(`\n  Avisos (${warnings.length}):`);
  for (const w of warnings) console.log("   · " + w);
}
if (errors.length) {
  console.error(`\n✘ content-check ha fallado (${errors.length}):`);
  for (const e of errors) console.error("   • " + e);
  console.error("");
  process.exit(1);
}
console.log("\n✔ content-check OK\n");
