import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { parse } from "yaml";
import { checkEditorial } from "./editorial-rules.mjs";
function entry(text) {
  const match = /^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n([\s\S]*)$/.exec(text);
  if (!match) throw new Error("Frontmatter no encontrado");
  return { data: parse(match[1]), content: match[2] };
}
const base = process.env.EDITORIAL_BASE || "HEAD";
if (base !== "HEAD" && !/^[0-9a-f]{40}$/i.test(base)) throw new Error("EDITORIAL_BASE debe ser HEAD o un hash Git completo.");
let names;
try { names = execFileSync("git", ["ls-tree", "-r", "--name-only", base, "--", "src/content/comunicats"], { encoding:"utf8" }).trim().split("\n").filter(Boolean); }
catch { console.error("No se puede comprobar el historial editorial en Git."); process.exit(1); }
let failed = false;
for (const name of names.filter((file) => file.endsWith(".md"))) {
  const previous = entry(execFileSync("git", ["show", `${base}:${name}`], {encoding:"utf8"}));
  const current = existsSync(name) ? entry(readFileSync(name, "utf8")) : undefined;
  for (const error of checkEditorial(previous, current)) { console.error(`${name}: ${error}`); failed = true; }
}
if (failed) process.exit(1);
console.log("OK historial editorial frente al commit base (entradas publicadas ya versionadas).");
