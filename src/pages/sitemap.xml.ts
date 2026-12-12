/**
 * sitemap.xml.ts — EL MAPA DEL SITIO QUE `BaseLayout` YA ANUNCIABA.
 *
 * POR QUÉ EXISTE
 * `BaseLayout` incluye desde siempre `<link rel="sitemap" href="/sitemap.xml">`
 * y ese archivo no existía: el enlace del `<head>` daba 404 en producción. Lo
 * detectó el guardián de enlaces internos (`src/lib/enlaces.test.ts`), que
 * recorre `dist/` y comprueba que cada href interno exista de verdad.
 *
 * QUÉ ENTRA Y QUÉ NO
 * Se recorre el MAPA DE RUTAS (`src/lib/routes.ts`), la fuente única de verdad:
 * cada clave tiene su ruta en cada idioma. Nada escrito a mano.
 *
 * El panel (`/ca/admin/`, `/es/admin/`), la página-espécimen `_sistema` y el
 * buscador interno NO entran: son `noindex` y no deben aparecer en un mapa que
 * se entrega a los buscadores.
 *
 * Cada URL lleva su alternativa en el otro idioma con `xhtml:link`, que es lo
 * que ata las dos versiones ante Google. Las traducciones del mapa se declaran
 * con el código de idioma completo (`ca-ES`, `es-ES`), como pide el formato.
 */
import type { APIRoute } from 'astro';
import { ROUTES, type RouteKey } from '../lib/routes';
import { SITE } from '../lib/site';
import { LOCALES, type Locale } from '../i18n';

/** Claves que se publican en el mapa. El resto del sitio es privado. */
const CLAVES: readonly RouteKey[] = [
  'home',
  'calendar',
  'statements',
  'map',
  'chat',
  'contact',
  'subscribe',
  'about',
  'privacy',
  'legal',
  'changelog',
];

/** Código de idioma completo para el atributo `hreflang`. */
const HREFLANG: Record<Locale, string> = { ca: 'ca-ES', es: 'es-ES' };

/** Barra de base, vacía cuando el sitio va en la raíz. */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** URL absoluta de una ruta del sitio. */
function absoluta(ruta: string): string {
  return `${SITE.url}${BASE}/${ruta}`.replace(/(?<!:)\/{2,}/g, '/');
}

/** Escapa lo justo para XML (las rutas son nuestras, pero no se confía). */
function escapar(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const GET: APIRoute = () => {
  const urls: string[] = [];

  for (const clave of CLAVES) {
    for (const locale of LOCALES) {
      const ruta = ROUTES[clave][locale];
      const otra = ROUTES[clave][locale === 'ca' ? 'es' : 'ca'];
      const otroLocale = locale === 'ca' ? 'es' : 'ca';

      urls.push(
        [
          '  <url>',
          `    <loc>${escapar(absoluta(`${locale}${ruta}`))}</loc>`,
          /* La versión de la otra lengua, para que no compitan entre ellas. */
          `    <xhtml:link rel="alternate" hreflang="${HREFLANG[otroLocale]}" href="${escapar(
            absoluta(`${otroLocale}${otra}`),
          )}" />`,
          `    <xhtml:link rel="alternate" hreflang="${HREFLANG[locale]}" href="${escapar(
            absoluta(`${locale}${ruta}`),
          )}" />`,
          '  </url>',
        ].join('\n'),
      );
    }
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
};
