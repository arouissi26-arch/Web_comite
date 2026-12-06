import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
function keys(locale) {
  const text = readFileSync(path.join(root, `src/i18n/${locale}.ts`), "utf8");
  return new Set([...text.matchAll(/"([a-zA-Z0-9_.]+)"\s*:/g)].map((m) => m[1]));
}
const ca = keys("ca");
let failed = false;
for (const locale of ["es", "en"]) {
  const other = keys(locale);
  const missing = [...ca].filter((key) => !other.has(key));
  const extra = [...other].filter((key) => !ca.has(key));
  if (missing.length || extra.length) {
    console.error(`${locale}: faltan ${missing.join(", ")}; sobran ${extra.join(", ")}`);
    failed = true;
  }
}
if (failed) process.exit(1);
console.log(`OK paridad i18n: ${ca.size} claves en CA, ES y EN.`);
