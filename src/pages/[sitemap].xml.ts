import { getCollection } from "astro:content";
import { SITE } from "../config/site";
import { canonicalOrigin } from "../lib/site-url";
export function getStaticPaths() {
  return canonicalOrigin(SITE.siteUrl) && import.meta.env.SITE_PUBLIC === "true" ? [{params:{sitemap:"sitemap"}}] : [];
}
const xml = (s:string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
export async function GET() {
  const base = canonicalOrigin(SITE.siteUrl);
  if (!base) return new Response(null,{status:404});
  const sections = ["", "calendari/", "comunicats/", "mapa/", "xat/", "contacte/", "marc-legal/", "subscripcio/"];
  const urls = SITE.locales.flatMap((locale) => sections.map((section) => `${base}/${locale}/${section}`));
  const reports = await getCollection("comunicats", ({data}) => data.status === "published" && data.source === "client");
  for (const {data} of reports) urls.push(`${base}/${data.idioma}/comunicats/${data.slug}/`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${xml(url)}</loc></url>`).join("")}</urlset>`,{headers:{"Content-Type":"application/xml; charset=utf-8"}});
}
