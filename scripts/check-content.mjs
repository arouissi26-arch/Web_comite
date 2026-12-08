#!/usr/bin/env node
/**
 * check-content.mjs — la regla editorial, comprobada por máquina.
 *
 * Tres cosas que no pueden quedar a la memoria:
 *  1. NUMERACIÓN CORRELATIVA. Los comunicados van 001, 002, 003… sin huecos y
 *     sin repetidos. Un salto es un error de publicación, no una decisión.
 *  2. REGISTRO DE CAMBIOS. Todo comunicado con `version > 1` tiene que tener su
 *     entrada de cambio con fecha y motivo. No se edita en silencio.
 *  3. DATOS DE EJEMPLO. `example: true` es legítimo en desarrollo; en un build
 *     de producción es un aviso, y con `CCV_STRICT=1` hace fallar el build,
 *     para que nadie publique «DADES D'EXEMPLE» por descuido.
 *
 * Además: cada comunicado necesita su versión en cada idioma, o la web mostrará
 * una página con el aviso de «no traducido» (permitido, pero se avisa).
 *
 * Uso: node scripts/check-content.mjs
 * Salida: 0 si todo pasa, 1 si algo falla.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = "src/content/comunicats";
const STRICT =
  process.env.CCV_STRICT === "1" ||
  (process.env.NODE_ENV === "production" && process.env.CCV_STRICT === "1");
const PROD = process.env.CCV_PROD === "1";
/**
 * Publicación de la demostración: los datos ficticios están permitidos y la
 * web los señala en pantalla. Sin esta variable, un build de producción con
 * contenido de ejemplo sólo emite aviso (no rompe el build).
 */
const ALLOW_EXAMPLES = process.env.CCV_ALLOW_EXAMPLES === "1";

const errors = [];
const warnings = [];

/** Frontmatter YAML muy simple: solo lo que usan estos archivos. */
function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (!kv) continue;
    const [, key, raw] = kv;
    let value = raw.trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    out[key] = value;
  }
  return out;
}

let files = [];
try {
  files = readdirSync(DIR).filter((f) => f.endsWith(".md"));
} catch {
  console.log("· No hay carpeta de comunicados todavía.");
  process.exit(0);
}

const entries = files.map((f) => ({
  file: f,
  data: frontmatter(readFileSync(join(DIR, f), "utf8")),
}));
const valid = entries.filter((e) => e.data && e.data.number);

// 1 · correlatividad por grupo de idioma
for (const lang of ["ca", "es"]) {
  const nums = valid
    .filter((e) => e.data.lang === lang)
    .map((e) => Number(e.data.number))
    .sort((a, b) => a - b);
  if (nums.length === 0) continue;
  const expected = Array.from({ length: nums.length }, (_, i) => i + 1);
  const missing = expected.filter((n) => !nums.includes(n));
  const dupes = nums.filter((n, i) => nums.indexOf(n) !== i);
  if (missing.length) errors.push(`[${lang}] numeración con huecos: falta ${missing.join(", ")}`);
  if (dupes.length) errors.push(`[${lang}] números repetidos: ${[...new Set(dupes)].join(", ")}`);
}

// 2 · registro de cambios y versiones
for (const e of valid) {
  const version = Number(e.data.version ?? 1);
  const body = readFileSync(join(DIR, e.file), "utf8");
  const hasChanges = /^\s*changes:/m.test(body);
  if (version > 1 && !hasChanges) {
    errors.push(`[${e.file}] versión ${version} sin bloque \`changes\` (edición silenciosa)`);
  }
  if (!e.data.publishedAt) errors.push(`[${e.file}] falta \`publishedAt\``);
  if (!e.data.title) errors.push(`[${e.file}] falta \`title\``);
  if (!e.data.signedBy) errors.push(`[${e.file}] falta \`signedBy\``);
}

// 3 · traducciones
const byNumber = new Map();
for (const e of valid) {
  const n = Number(e.data.number);
  byNumber.set(n, new Set([...(byNumber.get(n) ?? []), e.data.lang]));
}
for (const [n, langs] of byNumber) {
  if (langs.size < 2)
    warnings.push(
      `comunicado ${n} solo existe en: ${[...langs].join(", ")} (se mostrará el aviso de no traducido)`,
    );
}

// 4 · datos de ejemplo
const examples = valid.filter((e) => String(e.data.example) === "true").map((e) => e.file);
if (examples.length > 0) {
  const label = `contenido marcado \`example: true\`: ${examples.length} archivo(s)`;
  if ((PROD || STRICT) && !(ALLOW_EXAMPLES && !STRICT)) {
    (STRICT ? errors : warnings).push(
      `${label}. En producción debe sustituirse por contenido real.`,
    );
  } else {
    warnings.push(label);
  }
}

// 5 · cifras plausibles
for (const e of valid) {
  if (e.data.publishedAt && Number.isNaN(Date.parse(e.data.publishedAt))) {
    errors.push(`[${e.file}] \`publishedAt\` no es una fecha válida: ${e.data.publishedAt}`);
  }
  if (e.data.number && Number(e.data.number) > 999) {
    errors.push(`[${e.file}] número fuera de rango (001–999)`);
  }
}

for (const w of warnings) console.log(`⚠ ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`✕ ${e}`);
  console.error(`\n${errors.length} error(es) de contenido.`);
  process.exit(1);
}
console.log(
  `✓ Contenido: ${valid.length} comunicados, numeración correlativa, registro de cambios presente.`,
);
