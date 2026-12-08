/**
 * Estados de demostración para la página espécimen.
 *
 * AVISO: no son datos reales. Son `HeroState` construidos a mano para probar
 * el cartel en sus seis formas. El contenido real vive en `src/content/`.
 */
import type { HeroState, VagaInput } from "@/lib/hero-state";

const base = (over: Partial<VagaInput>): VagaInput => ({
  id: "demo",
  status: "convocada",
  startsAt: "2026-12-19T08:00:00+01:00",
  endsAt: "2026-12-19T14:30:00+01:00",
  title: "Vaga estudiantil convocada per al 19 de desembre",
  organiser: "Sindicat d'Estudiants",
  place: "Porta principal del centre",
  verifiedAt: "2026-12-07T18:40:00+01:00",
  releaseNumber: 3,
  ...over,
});

export const demoStates: HeroState[] = [
  {
    kind: "sense_convocatoria",
    lastUpdated: "2026-12-07T21:30:00+01:00",
  },
  {
    kind: "programada",
    vaga: base({}),
    countdown: { days: 11, hours: 20, minutes: 0, totalMinutes: 17040 },
    urgent: false,
  },
  {
    kind: "urgent",
    vaga: base({
      startsAt: "2026-12-09T08:00:00+01:00",
      title: "Vaga estudiantil en menys de 48 hores",
      verifiedAt: "2026-12-07T21:10:00+01:00",
    }),
    countdown: { days: 1, hours: 11, minutes: 0, totalMinutes: 2100 },
    urgent: true,
  },
  {
    kind: "en_curs",
    vaga: base({
      status: "en-curs",
      startsAt: "2026-12-07T08:00:00+01:00",
      endsAt: "2026-12-07T13:00:00+01:00",
      title: "La vaga està en curs: el centre manté el servei mínim",
      verifiedAt: "2026-12-07T11:05:00+01:00",
    }),
    endsAt: "2026-12-07T13:00:00+01:00",
  },
  {
    kind: "finalitzada",
    vaga: base({
      status: "finalitzada",
      startsAt: "2026-11-24T08:00:00+01:00",
      endsAt: "2026-11-24T15:00:00+01:00",
      title: "Vaga del 24 de novembre finalitzada",
      verifiedAt: "2026-11-25T09:00:00+01:00",
      releaseNumber: 2,
    }),
  },
  {
    kind: "cancellada",
    vaga: base({
      status: "cancelada",
      startsAt: "2026-12-02T08:00:00+01:00",
      endsAt: undefined,
      title: "Convocatòria del 2 de desembre cancel·lada per l'organització",
      verifiedAt: "2026-12-01T20:15:00+01:00",
      releaseNumber: undefined,
    }),
  },
];

/** Prueba de ancho: tres cifras al límite dentro de un contenedor de 390 px. */
export const wideState: HeroState = {
  kind: "urgent",
  vaga: base({
    startsAt: "2026-12-09T08:00:00+01:00",
    title: "Prova d'amplada: tres xifres al límit",
    verifiedAt: "2026-12-07T21:10:00+01:00",
  }),
  countdown: { days: 100, hours: 0, minutes: 0, totalMinutes: 144000 },
  urgent: true,
};
