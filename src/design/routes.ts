/**
 * routes.ts — mapa tipado de rutas por idioma.
 *
 * Cada sección tiene un slug distinto en catalán y en castellano
 * (/ca/calendari ↔ /es/calendario), así que el slug no se puede derivar
 * del nombre del archivo: se declara aquí y esta es la única fuente.
 *
 * Reglas:
 * - Todo enlace interno del sitio pasa por `route()` / `localePath()`.
 * - `es` tiene SIEMPRE una entrada por cada sección de `ca` (TypeScript
 *   obliga: el tipo `Section` es la clave del mapa).
 * - `/` redirige a `/ca/` (ver src/pages/index.astro).
 */

import type { Lang } from "../i18n";

export const sections = [
  "home",
  "calendar",
  "releases",
  "map",
  "chat",
  "contact",
  "subscribe",
  "who",
  "privacy",
  "legal",
  "changelog",
] as const;

export type Section = (typeof sections)[number];

/** Slugs por idioma. `home` es la raíz del idioma. */
export const slugs: Record<Section, { ca: string; es: string }> = {
  home: { ca: "", es: "" },
  calendar: { ca: "calendari", es: "calendario" },
  releases: { ca: "comunicats", es: "comunicados" },
  map: { ca: "mapa", es: "mapa" },
  chat: { ca: "xat", es: "chat" },
  contact: { ca: "contacte", es: "contacto" },
  subscribe: { ca: "subscripcio", es: "suscripcion" },
  who: { ca: "qui-som", es: "quienes-somos" },
  privacy: { ca: "privacitat", es: "privacidad" },
  legal: { ca: "avis-legal", es: "aviso-legal" },
  changelog: { ca: "registre-de-canvis", es: "registro-de-cambios" },
};

/**
 * Secciones que tienen ficha de detalle y por tanto subrutas:
 * /ca/comunicats/03/ y /ca/calendari/#id (ancla, no ruta).
 */
export const detailSections = ["releases"] as const;
export type DetailSection = (typeof detailSections)[number];

/** Ruta de una sección. Siempre devuelve barra final (URL canónica). */
export function route(lang: Lang, section: Section): string {
  const slug = slugs[section][lang];
  return slug ? `/${lang}/${slug}/` : `/${lang}/`;
}

/** URL absoluta, para canonical y hreflang. */
export function absolute(lang: Lang, section: Section, base: URL): string {
  return new URL(route(lang, section), base).href;
}

/** Ficha de un comunicado: /ca/comunicats/03/ */
export function releasePath(lang: Lang, number: number): string {
  return `${route(lang, "releases")}${String(number).padStart(2, "0")}/`;
}

/** Los seis apartados numerados del menú (01–06) + subscripción aparte. */
export const menuSections: Section[] = [
  "home",
  "calendar",
  "releases",
  "map",
  "chat",
  "contact",
];

/** Número de orden mostrado (01–06). La subscripción no lleva número. */
export function menuIndex(section: Section): string | null {
  const i = menuSections.indexOf(section);
  return i === -1 ? null : String(i + 1).padStart(2, "0");
}

/**
 * Sección a partir de un slug de URL, o null si no existe en ese idioma.
 * Lo usa el despachador de rutas: /es/calendario/ → "calendar", y
 * /es/calendari/ → null (404, no una página catalana con URL castellana).
 */
export function sectionFromSlug(lang: Lang, slug: string): Section | null {
  const clean = slug.replace(/^\/+|\/+$/g, "");
  if (!clean) return "home";
  for (const section of sections) {
    if (slugs[section][lang] === clean) return section;
  }
  return null;
}
