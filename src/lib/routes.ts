import type { Locale } from '../i18n';
export const routes = {
  home: { ca: '/ca/', es: '/es/' }, calendar: { ca: '/ca/calendari', es: '/es/calendario' },
  statements: { ca: '/ca/comunicats', es: '/es/comunicados' }, map: { ca: '/ca/mapa', es: '/es/mapa' },
  chat: { ca: '/ca/xat', es: '/es/chat' }, contact: { ca: '/ca/contacte', es: '/es/contacto' },
  subscription: { ca: '/ca/subscripcio', es: '/es/suscripcion' }, about: { ca: '/ca/qui-som', es: '/es/quienes-somos' },
  privacy: { ca: '/ca/privacitat', es: '/es/privacidad' }, legal: { ca: '/ca/avis-legal', es: '/es/aviso-legal' },
  changes: { ca: '/ca/registre-de-canvis', es: '/es/registro-de-cambios' },
} as const satisfies Record<string, Record<Locale, string>>;
export type PageKey = keyof typeof routes;
export const labels: Record<Locale, Record<PageKey, string>> = {
 ca: {home:'Inici',calendar:'Calendari de vagues',statements:'Comunicats de premsa',map:'Mapa de concentracions',chat:'Xat amb IA',contact:'Contacte',subscription:'Subscripció',about:'Qui som',privacy:'Privacitat',legal:'Avís legal',changes:'Registre de canvis'},
 es: {home:'Inicio',calendar:'Calendario de huelgas',statements:'Comunicados de prensa',map:'Mapa de concentraciones',chat:'Chat con IA',contact:'Contacto',subscription:'Suscripción',about:'Quiénes somos',privacy:'Privacidad',legal:'Aviso legal',changes:'Registro de cambios'},
};
export const mainPages: PageKey[] = ['home','calendar','statements','map','chat','contact'];
