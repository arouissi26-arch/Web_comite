import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const publicSiteUrl = process.env.PUBLIC_SITE_URL?.trim();
const site = publicSiteUrl ? new URL(publicSiteUrl).origin : undefined;
const requestedBase = process.env.PUBLIC_BASE_PATH?.trim() ?? '';
const basePath = requestedBase ? `/${requestedBase.replace(/^\/+|\/+$/g, '')}` : '';
const withBasePath = (path) => `${basePath}${path}`;
const routePairs = [
  ['/ca/', '/es/'],
  ['/ca/calendari/', '/es/calendario/'],
  ['/ca/comunicats/', '/es/comunicados/'],
  ['/ca/mapa/', '/es/mapa/'],
  ['/ca/xat/', '/es/chat/'],
  ['/ca/contacte/', '/es/contacto/'],
  ['/ca/subscripcio/', '/es/suscripcion/'],
  ['/ca/qui-som/', '/es/quienes-somos/'],
  ['/ca/privacitat/', '/es/privacidad/'],
  ['/ca/avis-legal/', '/es/aviso-legal/'],
  ['/ca/registre-canvis/', '/es/registro-cambios/'],
];

// Read only public slug metadata so hreflang remains correct when translations use different slugs.
const releaseSlugs = new Map();
try {
  for (const file of readdirSync(join(process.cwd(), 'src/content/comunicats'))) {
    if (!file.endsWith('.md')) continue;
    const source = readFileSync(join(process.cwd(), 'src/content/comunicats', file), 'utf8');
    const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!match?.[1]) continue;
    const data = parseYaml(match[1]);
    if (typeof data?.translationKey !== 'string' || typeof data?.slug !== 'string' || !['ca', 'es'].includes(data.language)) continue;
    const group = releaseSlugs.get(data.translationKey) ?? {};
    group[data.language] = data.slug;
    releaseSlugs.set(data.translationKey, group);
  }
} catch { /* Content validation reports missing/invalid collection files separately. */ }

const releasePairs = [...releaseSlugs.values()].map((slugs) => {
  const ca = slugs.ca ?? slugs.es;
  const es = slugs.es ?? slugs.ca;
  return ca && es ? [`/ca/comunicats/${ca}/`, `/es/comunicados/${es}/`] : undefined;
}).filter(Boolean);

function localizedPaths(pathname) {
  const route = [...routePairs, ...releasePairs].find(([ca, es]) => pathname === withBasePath(ca) || pathname === withBasePath(es));
  return route?.map(withBasePath);
}

export default defineConfig({
  site,
  base: basePath || '/',
  output: 'static',
  trailingSlash: 'always',
  integrations: site ? [sitemap({
    filter: (page) => new URL(page).pathname !== withBasePath('/')
      && !page.includes('/_sistema/')
      && !page.includes('/404'),
    namespaces: { xhtml: true },
    serialize(item) {
      const paths = localizedPaths(new URL(item.url).pathname);
      if (!paths || !site) return item;
      return {
        ...item,
        links: [
          { lang: 'ca-ES', url: new URL(paths[0], site).href },
          { lang: 'es-ES', url: new URL(paths[1], site).href },
          { lang: 'x-default', url: new URL(withBasePath('/ca/'), site).href },
        ],
      };
    },
  })] : [],
  vite: {
    server: { allowedHosts: ['.e2b.app'] },
  },
});
