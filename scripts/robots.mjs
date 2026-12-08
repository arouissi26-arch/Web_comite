/**
 * scripts/robots.mjs — genera dist/robots.txt con el origen REAL del build.
 *
 * POR QUÉ NO ESTÁ EN public/
 * En `public/` sería un archivo estático con el dominio de ejemplo clavado:
 * una demo publicada en GitHub Pages anunciaría un sitemap de
 * `ccv.example.org`, que no existe para Google. Aquí se deriva del mismo
 * `PUBLIC_SITE_URL` que usa el sitio, y si no hay variable se comporta como
 * antes (contrato).
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const site = (process.env.PUBLIC_SITE_URL ?? 'https://ccv.example.org').replace(/\/+$/, '');
const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const body = `# CCV · Comissió de Comunicació de Vagues
User-agent: *
Allow: /
# El espécimen de diseño no se indexa (además lleva noindex en el HTML)
Disallow: ${base === '' ? '' : base}/ca/_sistema/
Disallow: ${base === '' ? '' : base}/es/_sistema/

Sitemap: ${site}${base}/sitemap.xml
`;
mkdirSync('dist', { recursive: true });
writeFileSync(join('dist', 'robots.txt'), body);
console.log(`robots.txt → ${site}${base}/sitemap.xml`);
