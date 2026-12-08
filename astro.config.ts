import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { ROUTES, type PageKey } from './src/routes';

/* Parells ca/es per pàgina (hreflang al sitemap).
   L'opció i18n del plugin només emparella suffixos IDÈNTICS; amb slugs
   localitzats (calendari/calendario) cal fer-ho nosaltres amb `serialize`. */
const SITE_URL = 'https://ccv.example.org';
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
  // URLS amb barra final (trailingSlash: 'always') — coherents amb src/routes.ts.
  trailingSlash: 'always',
  redirects: {
    // L'arrel és la versió per defecte (català).
    '/': '/ca/',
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
