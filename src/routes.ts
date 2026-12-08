/**
 * MAPA DE RUTES TIPAT — font única de veritat de URLs ca/es.
 * D'aquí surten: navegació, selector d'idioma, hreflang i sitemap.
 * Si afegeixes una pàgina: abans aquest mapa, després els fitxers de pàgina.
 */
import type { Locale } from './i18n';

export type PageKey =
  | 'home'
  | 'calendari'
  | 'comunicats'
  | 'mapa'
  | 'xat'
  | 'contacte'
  | 'subscripcio'
  | 'quiSom'
  | 'privacitat'
  | 'avisLegal'
  | 'registreCanvis';

/** Paths amb barra final (trailingSlash: 'always'). */
export const ROUTES: Record<PageKey, Record<Locale, string>> = {
  home: { ca: '/ca/', es: '/es/' },
  calendari: { ca: '/ca/calendari/', es: '/es/calendario/' },
  comunicats: { ca: '/ca/comunicats/', es: '/es/comunicados/' },
  mapa: { ca: '/ca/mapa/', es: '/es/mapa/' },
  xat: { ca: '/ca/xat/', es: '/es/chat/' },
  contacte: { ca: '/ca/contacte/', es: '/es/contacto/' },
  subscripcio: { ca: '/ca/subscripcio/', es: '/es/suscripcion/' },
  quiSom: { ca: '/ca/qui-som/', es: '/es/quienes-somos/' },
  privacitat: { ca: '/ca/privacitat/', es: '/es/privacidad/' },
  avisLegal: { ca: '/ca/avis-legal/', es: '/es/aviso-legal/' },
  registreCanvis: { ca: '/ca/registre-canvis/', es: '/es/registro-cambios/' },
};

/** URL (amb idioma) d'una pàgina. */
export function pathFor(page: PageKey, locale: Locale): string {
  return ROUTES[page][locale];
}

/** Pàgina equivalent en l'altre idioma (selector d'idioma). */
export function alternatePath(page: PageKey, locale: Locale): string {
  const other: Locale = locale === 'ca' ? 'es' : 'ca';
  return ROUTES[page][other];
}

/** Detall d'un comunicat: /ca/comunicats/003/ (num sempre amb 3 dígits). */
export function comunicatPath(locale: Locale, num: number): string {
  const base = ROUTES.comunicats[locale];
  return `${base}${String(num).padStart(3, '0')}/`;
}

/** Navegació principal numerada 01–06 (DESIGN.md §10 — assignació fixa). */
export const NAV: readonly { num: string; page: PageKey }[] = [
  { num: '01', page: 'home' },
  { num: '02', page: 'calendari' },
  { num: '03', page: 'comunicats' },
  { num: '04', page: 'mapa' },
  { num: '05', page: 'xat' },
  { num: '06', page: 'contacte' },
] as const;
