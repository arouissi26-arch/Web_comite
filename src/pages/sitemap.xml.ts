/**
 * SITEMAP — escrito a mano, sin plugin.
 *
 * El plugin oficial de sitemap añade una dependencia y no conoce el detalle que
 * aquí importa: que cada URL catalana lleve su alternado castellano (y al
 * revés) con `x-default` apuntando al catalán. Con la tabla de rutas de
 * `i18n/ui.ts` esto son veinte líneas y no puede desincronizarse.
 *
 * El sitemap se genera en el build, así que los comunicados se leen del
 * contenido real: si se publica el 004, aparece sin tocar nada.
 */
import type { APIRoute } from "astro";
import { LANGS, pathFor, alternates, type RouteKey } from "@/i18n/ui";
import { SITE } from "@/config/site";

export const prerender = true;

/** Rutas de contenido (las legales van incluidas: son páginas públicas). */
const PAGES: RouteKey[] = [
  "home",
  "calendari",
  "comunicats",
  "mapa",
  "xat",
  "contacte",
  "subscripcio",
  "quiSom",
  "privacitat",
  "avisLegal",
  "registre",
];

/** Las fichas de comunicado existen por número, en ambos idiomas. */
const RELEASES = [1, 2, 3];

const url = (p: string) => new URL(p, SITE.url).toString();

function entry(loc: string, alts: { lang: string; href: string }[]): string {
  const links = alts
    .map((a) => `    <xhtml:link rel="alternate" hreflang="${a.lang}" href="${url(a.href)}"/>`)
    .join("\n");
  const xDefault = alts[0]
    ? `    <xhtml:link rel="alternate" hreflang="x-default" href="${url(alts[0].href)}"/>`
    : "";
  return `  <url>
    <loc>${loc}</loc>
${links}
${xDefault}
  </url>`;
}

export const GET: APIRoute = async () => {
  const body: string[] = [];

  for (const key of PAGES) {
    const alts = alternates(key);
    for (const lang of LANGS) {
      body.push(entry(url(pathFor(lang, key)), alts));
    }
  }

  for (const key of ["comunicats"] as const) {
    for (const n of RELEASES) {
      const alts = LANGS.map((lang) => ({ lang, href: `${pathFor(lang, key)}${n}/` }));
      body.push(entry(url(`${pathFor("ca", key)}${n}/`), alts));
      body.push(entry(url(`${pathFor("es", key)}${n}/`), alts));
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body.join("\n")}
</urlset>
`;

  return new Response(xml, {
    headers: { "content-type": "application/xml; charset=utf-8" },
  });
};
