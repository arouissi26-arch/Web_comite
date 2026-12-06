import ts from "typescript";
import { readFileSync } from "node:fs";

const localeFiles = ["src/i18n/ca.ts", "src/i18n/es.ts", "src/i18n/en.ts"];

function readKeys(filePath) {
  const source = ts.createSourceFile(
    filePath,
    readFileSync(filePath, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const keys = new Set();

  function visit(node) {
    if (
      (ts.isVariableDeclaration(node) && node.name.getText(source) === "ca") ||
      (ts.isVariableDeclaration(node) && node.name.getText(source) === "es") ||
      (ts.isVariableDeclaration(node) && node.name.getText(source) === "en")
    ) {
      let initializer = node.initializer;
      while (
        initializer &&
        (ts.isAsExpression(initializer) ||
          ts.isSatisfiesExpression(initializer) ||
          ts.isParenthesizedExpression(initializer))
      ) {
        initializer = initializer.expression;
      }
      if (!initializer || !ts.isObjectLiteralExpression(initializer)) {
        throw new Error(`${filePath}: locale export must be an object literal`);
      }
      for (const property of initializer.properties) {
        if (!ts.isPropertyAssignment(property)) continue;
        const key = property.name.getText(source).replace(/^['"]|['"]$/g, "");
        keys.add(key);
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(source);
  return keys;
}

const [basePath, ...translatedPaths] = localeFiles;
const baseKeys = readKeys(basePath);
let failed = false;
for (const translatedPath of translatedPaths) {
  const translatedKeys = readKeys(translatedPath);
  const missingInTranslation = [...baseKeys].filter(
    (key) => !translatedKeys.has(key),
  );
  const missingInBase = [...translatedKeys].filter((key) => !baseKeys.has(key));
  if (missingInTranslation.length || missingInBase.length) {
    failed = true;
    console.error(`i18n key parity failed: ${translatedPath}`);
    if (missingInTranslation.length)
      console.error(`Missing: ${missingInTranslation.join(", ")}`);
    if (missingInBase.length)
      console.error(`Unexpected: ${missingInBase.join(", ")}`);
  }
}
if (failed) process.exitCode = 1;
else console.log(`i18n parity OK: ${baseKeys.size} keys in ca/es/en`);
