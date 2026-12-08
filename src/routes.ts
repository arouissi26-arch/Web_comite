/**
 * MAPA DE RUTES TIPAT — font única de veritat de URLs ca/es.
 * D'aquí surten: navegació, selector d'idioma, hreflang i sitemap.
 * Si afegeixes una pàgina: abans aquest mapa, després els fitxers de pàgina.
 */
import type { Locale } from './i18n';

/**
 * BASE del lloc: GitHub Pages serveix el repo en un subdirectori
 * (https://usuari.github.io/Web_comite/). `BASE_PATH` el defineix el
 * workflow de deploy (pages.yml); local i CI = '' → rutes a l'arrel.
 * Es cou aquí perquè navegació, hreflang i sitemap surtin d'un sol lloc.
 */
const RAW_BASE =
  (typeof process !== 'undefined' && process.env && process.env.BASE_PATH) || '';
const BASE = RAW_BASE.replace(/\/+$/, ''); // '' o '/Web_comite'
const b = (p: string) => `${BASE}${p}`;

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
  home: { ca: b('/ca/'), es: b('/es/') },
  calendari: { ca: b('/ca/calendari/'), es: b('/es/calendario/') },
  comunicats: { ca: b('/ca/comunicats/'), es: b('/es/comunicados/') },
  mapa: { ca: b('/ca/mapa/'), es: b('/es/mapa/') },
  xat: { ca: b('/ca/xat/'), es: b('/es/chat/') },
  contacte: { ca: b('/ca/contacte/'), es: b('/es/contacto/') },
  subscripcio: { ca: b('/ca/subscripcio/'), es: b('/es/suscripcion/') },
  quiSom: { ca: b('/ca/qui-som/'), es: b('/es/quienes-somos/') },
  privacitat: { ca: b('/ca/privacitat/'), es: b('/es/privacidad/') },
  avisLegal: { ca: b('/ca/avis-legal/'), es: b('/es/aviso-legal/') },
  registreCanvis: { ca: b('/ca/registre-canvis/'), es: b('/es/registro-cambios/') },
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
