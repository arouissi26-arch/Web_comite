import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { ROUTES, type PageKey } from './src/routes';

/* Parells ca/es per pàgina (hreflang al sitemap).
   L'opció i18n del plugin només emparella suffixos IDÈNTICS; amb slugs
   localitzats (calendari/calendario) cal fer-ho nosaltres amb `serialize`. */
/* Origen i base: pages.yml (GitHub Pages) passa PUBLIC_SITE_URL i BASE_PATH;
   local/CI sense variables → placeholder i arrel (com sempre). */
const SITE_URL = process.env.PUBLIC_SITE_URL ?? 'https://ccv.example.org';
const BASE = `${(process.env.BASE_PATH ?? '').replace(/\/+$/, '')}/`;
const pairells = new Map<string, { ca: string; es: string }>();
for (const key of Object.keys(ROUTES) as PageKey[]) {
  const ca = new URL(ROUTES[key].ca, SITE_URL).href;
  const es = new URL(ROUTES[key].es, SITE_URL).href;
  pairells.set(ca, { ca, es });
  pairells.set(es, { ca, es });
}

// https://astro.build/config
export default defineConfig({
  // Placeholder: quan hi hagi domini real, canvia'l aquí (i SITE_ORIGIN).
  site: SITE_URL,
  // '' → '/'; en deploy a Pages → '/Web_comite/' (actius i href amb prefix).
  base: BASE,
  // URLS amb barra final (trailingSlash: 'always') — coherents amb src/routes.ts.
  trailingSlash: 'always',
  redirects: {
    // L'arrel és la versió per defecte (català).
    // Astro NO prefixa els redirects amb `base` → l'afegim nosaltres:
    // local → '/ca/'; Pages → '/Web_comite/ca/'.
    '/': `${BASE}ca/`,
  },
  integrations: [
    sitemap({
      filter: (page: string) =>
        !page.includes('/_sistema/') && !page.includes('/og/'),
      serialize(item) {
        const parella = pairells.get(item.url);
        if (parella) {
          item.links = [
            { url: parella.ca, lang: 'ca' },
            { url: parella.es, lang: 'es' },
            // x-default: versió per defecte (català) de la mateixa pàgina.
            { url: parella.ca, lang: 'x-default' },
          ];
        }
        return item;
      },
    }),
  ],
  server: {
    // Els dominis de preview d'Arena canvien; accepta-los (dev i preview).
    allowedHosts: true,
  },
});
