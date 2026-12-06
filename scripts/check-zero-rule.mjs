#!/usr/bin/env node
/*
 * Autoverificación de la Regla Zero (sección 1.5).
 * Busca marcadores en el código fuente. Los hallazgos de EXEMPLE/EJEMPLO
 * son ESPERADOS (datos de muestra correctamente marcados); lo que
 * falla el chequeo es: lorem y TODO/FIXME. No valida automáticamente
 * la procedencia: las marcas data-source y data-pending requieren
 * revisión manual, documentada en el informe de fase.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const srcDir = path.join(root, "src");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(srcDir).filter((f) => /\.(astro|ts|css|md)$/.test(f));
let errors = 0;
let examples = 0;

for (const file of files) {
  const text = readFileSync(file, "utf8");
  const rel = path.relative(root, file);
  for (const [i, line] of text.split("\n").entries()) {
    if (/lorem/i.test(line)) {
      console.error(`ERROR lorem en ${rel}:${i + 1}: ${line.trim()}`);
      errors++;
    }
    if (/\b(TODO|FIXME)\b/.test(line)) {
      console.error(`ERROR ${rel}:${i + 1} usa TODO/FIXME: ${line.trim()}`);
      errors++;
    }
    if (/EXEMPLE|EJEMPLO/.test(line)) examples++;
  }
}

console.log(`Marcas EXEMPLE/EJEMPLO encontradas (esperado, datos de muestra): ${examples}`);
if (errors > 0) {
  console.error(`FALLO Regla Zero: ${errors} problema(s).`);
  process.exit(1);
}
console.log("OK Regla Zero: sin lorem ni TODO/FIXME en src/.");
