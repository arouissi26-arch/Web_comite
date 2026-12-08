/**
 * i18n/index.ts — utilidades de idioma.
 *
 * Estrategia: rutas /ca/ y /es/ con contenido completo en ambos idiomas (no
 * hay redirección por idioma del navegador: cada URL declara su idioma y el
 * hreflang recíproco lo dice a Google). Català por defecto.
 *
 * `t()` es una función de plantilla: recibe un texto y valores y sustituye
 * `{clave}`. No hay librería de i18n en cliente: todo se resuelve en el build.
 */
import { ca, type Dict } from './ca';
import { es } from './es';

export type Locale = 'ca' | 'es';

export const LOCALES = ['ca', 'es'] as const satisfies readonly Locale[];
export const DEFAULT_LOCALE: Locale = 'ca';

const DICTS: Record<Locale, Dict> = { ca, es };

/** Devuelve el diccionario del idioma. */
export function useTranslations(locale: Locale): Dict {
  return DICTS[locale];
}

/** El "otro" idioma, para el conmutador y el hreflang. */
export function otherLocale(locale: Locale): Locale {
  return locale === 'ca' ? 'es' : 'ca';
}

export interface LangSwitcher {
  /** Prefijo de ruta del idioma alternativo: `/es` */
  readonly href: string;
  /** Etiqueta corta visible: `ES` */
  readonly label: string;
  /** Nombre del idioma en su propia lengua (para aria-label / hreflang) */
  readonly name: string;
  /** Código BCP-47 para hreflang / lang */
  readonly htmlLang: 'ca' | 'es';
}

export function langSwitcher(locale: Locale, path: string): LangSwitcher {
  const other = otherLocale(locale);
  return {
    href: `/${other}${path}`,
    label: other.toUpperCase(),
    name: other === 'ca' ? 'català' : 'castellano',
    htmlLang: other,
  };
}

type Primitive = string | number;

/**
 * Sustitución de marcadores: t("Verificat el {data}", { data: "…" }).
 * Voluntariamente simple: sin plurales automáticos (dos idiomas cercanos no
 * los necesitan) y sin dependencias.
 */
export function t(template: string, values: Record<string, Primitive> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}

/**
 * Ruta localizada con barra final: localePath('ca', '/calendari/') → /ca/calendari/
 * Evita cadenas montadas a mano en cada componente (una fuente de error).
 *
 * Lleva el prefijo de subdirectorio (`BASE_URL`): si el sitio se publica en
 * `/<repo>/` (GitHub Pages), estos enlaces no pueden apuntar a la raíz del
 * dominio. En producción con base «/» la cadena del prefijo es vacía.
 */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export function localePath(locale: Locale, path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${BASE}/${locale}${clean}`;
}

/** Fecha larga localizada. Estable entre servidor y cliente (no depende del navegador). */
export function formatDate(iso: string, locale: Locale, opts?: Intl.DateTimeFormatOptions): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', {
    timeZone: 'Europe/Madrid',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...opts,
  }).format(date);
}

/** Fecha corta numérica: 12/03/2026. Tabular, para tablas y calendario. */
export function formatDateShort(iso: string): string {
  const date = new Date(iso);
  const d = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
  return d;
}

/** Hora: 08:00. */
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

export { ca, es };
export type { Dict };
