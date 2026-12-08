/**
 * lib/routes.ts — MAPA DE RUTAS TIPADO. Fuente única de verdad de la navegación.
 *
 * POR QUÉ EXISTE
 * Con dos idiomas y rutas que NO son traducciones literales (`/ca/calendari` vs
 * `/es/calendario`), es fácil que un enlace interno apunte a la ruta del otro
 * idioma. Eso rompe el hreflang y manda al usuario a un 404. Aquí cada destino
 * tiene una CLAVE interna y las dos rutas; nadie escribe una URL a mano.
 *
 * REGLA: fuera de este archivo no hay cadenas del tipo '/ca/calendari' ni
 * '/es/calendario'.
 */
import type { Locale } from '../i18n';

/** Claves de destino. Añadir una ruta = añadir una clave aquí. */
export type RouteKey =
  | 'home'
  | 'calendar'
  | 'statements'
  | 'map'
  | 'chat'
  | 'contact'
  | 'subscribe'
  | 'about'
  | 'privacy'
  | 'legal'
  | 'changelog';

interface RouteDef {
  /** Ruta sin prefijo de idioma, con barras inicial y final. */
  readonly ca: string;
  readonly es: string;
  /** Número del sistema 01–06. Sólo los seis de la navegación principal. */
  readonly n?: string;
}

export const ROUTES = {
  home: { ca: '/', es: '/', n: '01' },
  calendar: { ca: '/calendari/', es: '/calendario/', n: '02' },
  statements: { ca: '/comunicats/', es: '/comunicados/', n: '03' },
  map: { ca: '/mapa/', es: '/mapa/', n: '04' },
  chat: { ca: '/xat/', es: '/chat/', n: '05' },
  contact: { ca: '/contacte/', es: '/contacto/', n: '06' },
  /* Fuera de la numeración 01–06: no son destinos de la navegación primaria. */
  subscribe: { ca: '/subscripcio/', es: '/suscripcion/' },
  about: { ca: '/quisom/', es: '/quienes-somos/' },
  privacy: { ca: '/privacitat/', es: '/privacidad/' },
  legal: { ca: '/avis-legal/', es: '/aviso-legal/' },
  changelog: { ca: '/registre-de-canvis/', es: '/registro-de-cambios/' },
} as const satisfies Record<RouteKey, RouteDef>;

/** Los seis destinos de la navegación principal, en orden. */
export const NAV_KEYS = [
  'home',
  'calendar',
  'statements',
  'map',
  'chat',
  'contact',
] as const satisfies readonly RouteKey[];

/** Ruta localizada completa: route('ca', 'calendar') → '/ca/calendari/' */
export function route(locale: Locale, key: RouteKey): string {
  return `/${locale}${ROUTES[key][locale]}`;
}

/** La misma página en el otro idioma (para el conmutador y el hreflang). */
export function altRoute(locale: Locale, key: RouteKey): string {
  return `/${locale === 'ca' ? 'es' : 'ca'}${ROUTES[key][locale === 'ca' ? 'es' : 'ca']}`;
}

/**
 * ¿Esta ruta del build corresponde a la clave dada? Lo usa la cabecera para
 * marcar la página actual con aria-current. Se compara por ruta, no por texto.
 */
export function isCurrent(pathname: string, locale: Locale, key: RouteKey): boolean {
  const target = route(locale, key);
  const norm = (p: string) => p.replace(/\/+$/, '') || '/';
  return norm(pathname) === norm(target);
}
