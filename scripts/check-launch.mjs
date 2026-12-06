import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const rawSite = process.env.PUBLIC_SITE_URL;
const errors = [];
if (!rawSite) {
  errors.push(
    "PUBLIC_SITE_URL is not set; provide the real HTTPS domain before launch.",
  );
} else {
  try {
    const site = new URL(rawSite);
    if (site.protocol !== "https:")
      errors.push("PUBLIC_SITE_URL must use HTTPS.");
    if (site.hostname === "localhost" || site.hostname.endsWith(".invalid")) {
      errors.push(
        "PUBLIC_SITE_URL must not be localhost or a placeholder domain.",
      );
    }
    if (
      site.username ||
      site.password ||
      site.pathname !== "/" ||
      site.search ||
      site.hash
    ) {
      errors.push(
        "PUBLIC_SITE_URL must be a plain origin, for example https://example.org.",
      );
    }
  } catch {
    errors.push("PUBLIC_SITE_URL is not a valid absolute URL.");
  }
}

for (const path of [
  "dist/ca/index.html",
  "dist/es/index.html",
  "dist/en/index.html",
  "dist/ca/mapa/index.html",
  "dist/es/mapa/index.html",
  "dist/en/map/index.html",
  "dist/ca/xat/index.html",
  "dist/es/chat/index.html",
  "dist/en/chat/index.html",
]) {
  if (!existsSync(resolve(path))) errors.push(`Missing built route: ${path}`);
}

if (existsSync("dist")) {
  for (const path of [
    "dist/ca/comunicats.rss.xml",
    "dist/es/comunicados.rss.xml",
    "dist/en/announcements.rss.xml",
  ]) {
    if (
      existsSync(path) &&
      readFileSync(path, "utf8").includes("example.invalid")
    ) {
      errors.push(`Placeholder domain found in ${path}.`);
    }
  }
}

if (errors.length) {
  console.error("Launch readiness check failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    "Static build routes and PUBLIC_SITE_URL pass the technical launch preflight.",
  );
  console.log(
    "This check does not replace domain/DNS, legal, content or privacy approval.",
  );
}
