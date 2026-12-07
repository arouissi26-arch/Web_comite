/**
 * lib/site.ts — Configuración del sitio y datos de ejemplo.
 *
 * IMPORTANTE PARA MANTENIMIENTO: aquí es donde un estudiante cambia los datos
 * reales (fechas de huelga, comunicados, puntos del mapa). No hay CMS ni base
 * de datos: todo es TypeScript tipado, versionado en git y fácil de auditar.
 *
 * Los datos de abajo son de EJEMPLO para el espécimen de diseño (tanda 1).
 * Están marcados con `isPlaceholder: true` y la web no debe publicarse así.
 */
import type { StrikeEdict } from './strike';

export const SITE = {
  name: 'Comissió de Comunicació de Vagues',
  shortName: 'CCV',
  email: 'comissio@ccv.example.org',
  institute: 'Institut de Secundària de Barcelona',
  url: 'https://ccv.example.org',
  repo: 'https://github.com/arouissi26-arch/Web_comite',
} as const;

/** Navegación principal. La numeración 01–06 es el motivo del sistema. */
export const NAV = [
  { n: '01', key: 'home', path: '/' },
  { n: '02', key: 'calendar', path: '/calendari/' },
  { n: '03', key: 'statements', path: '/comunicats/' },
  { n: '04', key: 'map', path: '/mapa/' },
  { n: '05', key: 'chat', path: '/xat/' },
  { n: '06', key: 'contact', path: '/contacte/' },
] as const;

/**
 * Convocatorias de ejemplo. Se usan en el espécimen para probar los seis
 * estados visuales. En producción se sustituyen por las reales.
 */
export const PLACEHOLDER_EDICTS: Record<string, StrikeEdict> = {
  scheduled: {
    startsAt: '2027-03-11T08:00:00+01:00',
    endsAt: '2027-03-11T23:59:00+01:00',
    convenedBy: "Sindicat d'Estudiants dels Països Catalans",
    verifiedAt: '2026-12-01T10:00:00+01:00',
  },
  urgent: {
    startsAt: '2026-12-09T08:00:00+01:00',
    endsAt: '2026-12-09T23:59:00+01:00',
    convenedBy: "Sindicat d'Estudiants dels Països Catalans",
    verifiedAt: '2026-12-07T18:00:00+01:00',
  },
  ongoing: {
    startsAt: '2026-12-07T08:00:00+01:00',
    endsAt: '2026-12-07T23:59:00+01:00',
    convenedBy: "Sindicat d'Estudiants dels Països Catalans",
    verifiedAt: '2026-12-07T07:00:00+01:00',
  },
  pending: {
    startsAt: '2027-01-28T08:00:00+01:00',
    endsAt: '2027-01-28T23:59:00+01:00',
    convenedBy: "Sindicat d'Estudiants dels Països Catalans",
    verifiedAt: '2026-12-05T12:00:00+01:00',
    confirmed: false,
  },
  finished: {
    startsAt: '2026-11-12T08:00:00+01:00',
    endsAt: '2026-11-12T23:59:00+01:00',
    convenedBy: "Sindicat d'Estudiants dels Països Catalans",
    verifiedAt: '2026-11-13T09:00:00+01:00',
  },
  cancelled: {
    startsAt: '2026-10-22T08:00:00+02:00',
    endsAt: '2026-10-22T23:59:00+02:00',
    convenedBy: "Sindicat d'Estudiants dels Països Catalans",
    verifiedAt: '2026-10-20T16:00:00+02:00',
    cancelled: true,
    cancelledSource: 'https://sindicatestudiants.example.org/comunicat/2026-10-19',
  },
};

/** Momentos fijos para el espécimen: así los seis estados son reproducibles. */
export const PLACEHOLDER_NOW: Record<string, string> = {
  scheduled: '2026-12-07T22:00:00+01:00',
  urgent: '2026-12-07T22:00:00+01:00',
  ongoing: '2026-12-07T10:30:00+01:00',
  pending: '2026-12-07T22:00:00+01:00',
  finished: '2026-12-07T22:00:00+01:00',
  cancelled: '2026-12-07T22:00:00+01:00',
};
