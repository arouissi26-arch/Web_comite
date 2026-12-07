/**
 * scripts/sitemap.mjs — genera dist/sitemap.xml a partir de las páginas
 * públicas de dist/. Reglas del contrato:
 *   · El espécimen (_sistema) NUNCA entra (tampoco en ningún idioma).
 *   · Cada URL lleva sus alternates ca/es/x-default (hreflang recíproco).
 */
import { readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = join(process.cwd(), 'dist');
const ORIGIN = 'https://ccv.example.org';
const LOCALES = ['ca', 'es'];
const EXCLUDE = ['/_sistema'];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.')) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name === 'index.html') out.push(full);
  }
  return out;
}

const pages = walk(DIST)
  .map((f) => '/' + relative(DIST, f).replace(/index\.html$/, ''))
  .map((p) => (p === '/' ? '' : p))
  .filter((p) => !EXCLUDE.some((x) => p.includes(x)))
  .filter((p) => LOCALES.some((l) => p.startsWith('/' + l + '/')))
  // Sólo una entrada por página lógica (la versión catalana) con sus alternates
  .filter((p) => p.startsWith('/ca/'));

const urls = pages
  .map((p) => {
    const rest = p.replace(/^\/ca/, '');
    const alternates = LOCALES.map(
      (l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${ORIGIN}/${l}${rest}"/>`,
    ).join('\n');
    return `  <url>
    <loc>${ORIGIN}/ca${rest}</loc>
${alternates}
    <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}/ca${rest}"/>
  </url>`;
  })
  .join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;

writeFileSync(join(DIST, 'sitemap.xml'), xml);
console.log(`[sitemap] ${pages.length} páginas · _sistema excluido`);
if (!existsSync(join(DIST, 'sitemap.xml'))) process.exit(1);
