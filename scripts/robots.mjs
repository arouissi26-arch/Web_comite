/**
 * robots.txt del build — s'executa DESPRÉS d'`astro build` (package.json).
 *
 * Per què: robots.txt viu a public/ però la línia `Sitemap:` ha de saber
 * l'origen real (PUBLIC_SITE_URL) i el subdirectori de GitHub Pages
 * (BASE_PATH), que només existeixen en l'entorn del deploy.
 * Local/CI sense variables → placeholder, com fins ara.
 */
import { writeFileSync } from 'node:fs';

const origin = process.env.PUBLIC_SITE_URL ?? 'https://ccv.example.org';
const base = (process.env.BASE_PATH ?? '').replace(/\/+$/, ''); // '' o '/Web_comite'

const txt = `# CCV — robots. Els espècimens (_sistema) ja surten noindex al HTML.
User-agent: *
Allow: /
Disallow: ${base}/ca/_sistema/
Disallow: ${base}/og/

Sitemap: ${origin}${base}/sitemap-index.xml
`;

writeFileSync(new URL('../dist/robots.txt', import.meta.url), txt);
console.log(`robots.txt → ${origin}${base}/sitemap-index.xml`);
