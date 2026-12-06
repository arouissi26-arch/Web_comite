import type { APIContext } from "astro";
import { getCollection } from "astro:content";
import { getDictionary, type Locale } from "../../i18n/ui";
import { SITE } from "../../config/site";
import { canonicalOrigin } from "../../lib/site-url";
export function getStaticPaths() {
  return canonicalOrigin(SITE.siteUrl) ? SITE.locales.map((locale) => ({ params: { locale } })) : [];
}
const xml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
export async function GET(context: APIContext) {
  const locale = context.params.locale as Locale;
  const d = getDictionary(locale);
  const base = canonicalOrigin(SITE.siteUrl);
  if (!base) return new Response(null, { status: 404 });
  const reports = (await getCollection("comunicats")).filter(({data}) => data.idioma === locale && data.status === "published" && data.source === "client");
  const strikes = (await getCollection("vagues")).filter(({data}) => data.idioma === locale && data.status === "published" && data.source === "client" && data.verificatEl && data.fontOficialUrl && data.dataInici);
  const items = [
    ...reports.map(({data}) => ({ title: `${d["reports.number"]} ${data.numero}: ${data.resum}`, description: data.resum, date: `${data.dataPublicacio}T12:00:00Z`, link: `${base}/${locale}/comunicats/${data.slug}/` })),
    ...strikes.map(({data}) => ({ title: data.titol, description: data.motius, date: `${data.verificatEl}T12:00:00Z`, link: `${base}/${locale}/calendari/#${encodeURIComponent(data.slug)}` })),
  ].sort((a,b) => Date.parse(b.date) - Date.parse(a.date));
  const body = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(d["site.name"])}</title><link>${xml(`${base}/${locale}/`)}</link><description>${xml(d["site.tagline"])}</description><language>${locale}</language>${items.map((item) => `<item><title>${xml(item.title)}</title><description>${xml(item.description)}</description><link>${xml(item.link)}</link><guid isPermaLink="true">${xml(item.link)}</guid><pubDate>${new Date(item.date).toUTCString()}</pubDate></item>`).join("")}</channel></rss>`;
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
