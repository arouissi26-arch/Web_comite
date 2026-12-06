import { getCollection } from "astro:content";
import { getCopy, type Locale } from "../i18n";

export type FeedKind = "comunicats" | "vagues";
export type FeedFormat = "rss" | "atom";

type FeedItem = {
  slug: string;
  title: string;
  summary: string;
  published: Date;
  updated: Date;
};

const statusKey = {
  convocada: "calendar.status.convocada",
  confirmada: "calendar.status.confirmada",
  "cancel·lada": "calendar.status.cancel·lada",
  finalitzada: "calendar.status.finalitzada",
} as const;

const routes = {
  ca: {
    comunicats: "/ca/comunicats/",
    vagues: "/ca/calendari/",
    comunicatsRss: "/ca/comunicats.rss.xml",
    comunicatsAtom: "/ca/comunicats.atom.xml",
    vaguesRss: "/ca/vagues.rss.xml",
    vaguesAtom: "/ca/vagues.atom.xml",
  },
  es: {
    comunicats: "/es/comunicados/",
    vagues: "/es/calendario/",
    comunicatsRss: "/es/comunicados.rss.xml",
    comunicatsAtom: "/es/comunicados.atom.xml",
    vaguesRss: "/es/huelgas.rss.xml",
    vaguesAtom: "/es/huelgas.atom.xml",
  },
  en: {
    comunicats: "/en/announcements/",
    vagues: "/en/calendar/",
    comunicatsRss: "/en/announcements.rss.xml",
    comunicatsAtom: "/en/announcements.atom.xml",
    vaguesRss: "/en/strikes.rss.xml",
    vaguesAtom: "/en/strikes.atom.xml",
  },
} as const;

function asDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

function xml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function absoluteOrRelative(path: string, site?: URL): string {
  return site ? new URL(path, site).href : path;
}

async function readItems(locale: Locale, kind: FeedKind): Promise<FeedItem[]> {
  if (kind === "comunicats") {
    const entries = await getCollection(
      "comunicats",
      ({ data }) => data.status === "published" && data.idioma === locale,
    );
    return entries.map((entry) => ({
      slug: entry.data.slug,
      title: `${entry.data.source === "generated" ? (locale === "ca" ? "[EXEMPLE] " : locale === "es" ? "[EJEMPLO] " : "[SAMPLE] ") : ""}${entry.data.numero} — ${entry.data.titol}`,
      summary:
        entry.data.estat === "publicat"
          ? entry.data.resum
          : `${entry.data.estat === "cancel·lat" ? getCopy(locale)["communicates.status.cancelled"] : getCopy(locale)["communicates.status.outdated"]}${entry.data.notaEstat ? `: ${entry.data.notaEstat}` : ""} — ${entry.data.resum}`,
      published: asDate(entry.data.dataPublicacio),
      updated: asDate(entry.data.darreraActualitzacio),
    }));
  }

  const entries = await getCollection(
    "vagues",
    ({ data }) =>
      data.status === "published" &&
      Boolean(data.verificatEl && data.fontOficialUrl) &&
      data.idioma === locale,
  );
  return entries.map((entry) => ({
    slug: entry.data.slug,
    title: `${entry.data.source === "generated" ? (locale === "ca" ? "[EXEMPLE] " : locale === "es" ? "[EJEMPLO] " : "[SAMPLE] ") : ""}${entry.data.titol}`,
    summary: getCopy(locale)[statusKey[entry.data.estat]],
    published: asDate(entry.data.verificatEl ?? new Date()),
    updated: asDate(entry.data.verificatEl ?? new Date()),
  }));
}

export async function makeFeedResponse(
  locale: Locale,
  kind: FeedKind,
  format: FeedFormat,
  site?: URL,
): Promise<Response> {
  const copy = getCopy(locale);
  const items = await readItems(locale, kind);
  const feedPath =
    routes[locale][
      kind === "comunicats"
        ? format === "rss"
          ? "comunicatsRss"
          : "comunicatsAtom"
        : format === "rss"
          ? "vaguesRss"
          : "vaguesAtom"
    ];
  const canonicalPath = routes[locale][kind];
  const feedUrl = absoluteOrRelative(feedPath, site);
  const canonicalUrl = absoluteOrRelative(canonicalPath, site);
  const feedTitle =
    kind === "comunicats" ? copy["feed.communicates"] : copy["feed.strikes"];
  const feedId = `urn:ccv:feed:${locale}:${kind}`;
  const latestUpdate = items.reduce(
    (latest, item) => Math.max(latest, item.updated.getTime()),
    0,
  );
  const updated = new Date(latestUpdate || Date.now()).toISOString();
  const pendingDomain = site
    ? ""
    : "<!-- PENDENT: substituir els enllaços relatius per URL absolutes quan s'aporti el domini real. -->\n";

  if (format === "rss") {
    const itemXml = items
      .map((item) => {
        const route =
          kind === "comunicats"
            ? `${routes[locale].comunicats}${encodeURIComponent(item.slug)}/`
            : `${routes[locale].vagues}#${encodeURIComponent(item.slug)}`;
        const itemUrl = absoluteOrRelative(route, site);
        const id = `urn:ccv:${locale}:${kind}:${encodeURIComponent(item.slug)}`;
        return `
      <item>
        <title>${xml(item.title)}</title>
        <link>${xml(itemUrl)}</link>
        <guid isPermaLink="false">${xml(id)}</guid>
        <description>${xml(item.summary)}</description>
        <pubDate>${item.published.toUTCString()}</pubDate>
      </item>`;
      })
      .join("");
    const output = `<?xml version="1.0" encoding="UTF-8"?>
${pendingDomain}<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(feedTitle)}</title>
    <link>${xml(canonicalUrl)}</link>
    <description>${xml(copy["feed.updated"])}</description>
    <language>${locale === "ca" ? "ca-ES" : locale === "es" ? "es-ES" : "en-GB"}</language>
    <atom:link href="${xml(feedUrl)}" rel="self" type="application/rss+xml" />
    ${itemXml}
  </channel>
</rss>`;
    return new Response(output, {
      headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
    });
  }

  const entriesXml = items
    .map((item) => {
      const route =
        kind === "comunicats"
          ? `${routes[locale].comunicats}${encodeURIComponent(item.slug)}/`
          : `${routes[locale].vagues}#${encodeURIComponent(item.slug)}`;
      const id = `urn:ccv:${locale}:${kind}:${encodeURIComponent(item.slug)}`;
      return `
  <entry>
    <title>${xml(item.title)}</title>
    <id>${xml(id)}</id>
    <link href="${xml(absoluteOrRelative(route, site))}" />
    <published>${item.published.toISOString()}</published>
    <updated>${item.updated.toISOString()}</updated>
    <summary>${xml(item.summary)}</summary>
  </entry>`;
    })
    .join("");
  const output = `<?xml version="1.0" encoding="UTF-8"?>
${pendingDomain}<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${locale}">
  <title>${xml(feedTitle)}</title>
  <id>${xml(feedId)}</id>
  <updated>${updated}</updated>
  <link rel="self" href="${xml(feedUrl)}" />
  <link href="${xml(canonicalUrl)}" />
  <subtitle>${xml(copy["feed.updated"])}</subtitle>
  ${entriesXml}
</feed>`;
  return new Response(output, {
    headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
  });
}
