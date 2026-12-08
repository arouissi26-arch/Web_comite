/**
 * lib/fixtures.ts — datos FIJOS para el espécimen de diseño y los tests.
 *
 * NO son contenido del sitio: el contenido real vive en `src/content/` con
 * validación zod. Estos fixtures existen para que la página /ca/_sistema pueda
 * mostrar los seis estados del cartel de forma reproducible, congelando el
 * reloj. Van separados de `site.ts` justamente para que nadie los importe por
 * error desde una página pública.
 */
import type { StrikeEdict } from './strike';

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

export const PLACEHOLDER_NOW: Record<string, string> = {
  scheduled: '2026-12-07T22:00:00+01:00',
  urgent: '2026-12-07T22:00:00+01:00',
  ongoing: '2026-12-07T10:30:00+01:00',
  pending: '2026-12-07T22:00:00+01:00',
  finished: '2026-12-07T22:00:00+01:00',
  cancelled: '2026-12-07T22:00:00+01:00',
};
