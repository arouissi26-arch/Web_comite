/*
 * Acceso tipado a los diccionarios y utilidades de idioma (Fase 0).
 * - Fechas siempre con Intl.DateTimeFormat y timeZone Europe/Madrid.
 * - El idioma del navegador SOLO sugiere (banner en Fase 1), nunca
 *   redirige automáticamente.
 */
import { ca, type Dictionary } from "./ca";
import { en } from "./en";
import { es } from "./es";
import { SITE, type Locale } from "../config/site";

export type { Locale };
export type { Dictionary };

const dictionaries: Record<Locale, Dictionary> = { ca, es, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export function isLocale(value: string): value is Locale {
  return (SITE.locales as readonly string[]).includes(value);
}

/** Formatea una fecha/hora en Europe/Madrid, en el idioma de la página. */
export function formatDate(
  locale: Locale,
  date: Date | string,
  options: Intl.DateTimeFormatOptions = {},
): string {
  const tag = locale === "ca" ? "ca-ES" : locale === "es" ? "es-ES" : "en-GB";
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(tag, {
    ...options,
    timeZone: SITE.timeZone,
  }).format(value);
}

/** Ruta localizada: localizedPath("es", "calendari") -> "/es/calendari" */
export function localizedPath(locale: Locale, path = ""): string {
  const clean = path.replace(/^\/+/, "");
  return clean ? `/${locale}/${clean}` : `/${locale}/`;
}
