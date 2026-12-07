/**
 * Dades de demostració per a l'espècimen.
 *
 * AVÍS PER A QUI MANTINGUI EL WEB: això NO és informació real. És material
 * de prova per validar el sistema de disseny. Les dades reals viuran a
 * src/data/convocatories.ts (propera tanda) amb data de verificació i font.
 */

import type { PosterState } from "@/components/poster/StatusPoster.astro";
import type { StrikeStatus } from "@/components/ui/StatusStamp.astro";

export interface DemoPoster {
  state: PosterState;
  stamp: StrikeStatus;
  figure: string;
  unit: string;
  dateISO: string;
  dateLabel: string;
  headline: string;
  place: string;
  source: string;
  verified: string;
  endsAt?: string;
}

export const demoPosters: DemoPoster[] = [
  {
    state: "programada",
    stamp: "convocada",
    figure: "12",
    unit: "dies",
    dateISO: "2026-12-19T08:00:00+01:00",
    dateLabel: "dv. 19 de desembre, 08:00",
    headline: "Vaga estudiantil convocada per al 19 de desembre",
    place: "Porta principal del centre",
    source: "Sindicat d'Estudiants",
    verified: "07/12/2026, 18:40",
  },
  {
    state: "urgent",
    stamp: "urgent",
    figure: "31",
    unit: "h",
    dateISO: "2026-12-09T08:00:00+01:00",
    dateLabel: "dc. 9 de desembre, 08:00",
    headline: "Vaga estudiantil en menys de 48 hores",
    place: "Porta principal del centre",
    source: "Sindicat d'Estudiants",
    verified: "07/12/2026, 21:10",
  },
  {
    state: "en-curs",
    stamp: "en-curs",
    figure: "13:00",
    unit: "finalitza",
    dateISO: "2026-12-07T08:00:00+01:00",
    dateLabel: "avui, 7 de desembre",
    headline: "La vaga està en curs: el centre manté el servei mínim",
    place: "Porta principal del centre",
    source: "Sindicat d'Estudiants",
    verified: "07/12/2026, 11:05",
    endsAt: "13:00",
  },
  {
    state: "finalitzada",
    stamp: "finalitzada",
    figure: "00",
    unit: "Data de la convocatòria",
    dateISO: "2026-11-24T08:00:00+01:00",
    dateLabel: "dt. 24 de novembre, 08:00",
    headline: "Vaga del 24 de novembre finalitzada",
    place: "Porta principal del centre",
    source: "Sindicat d'Estudiants",
    verified: "25/11/2026, 09:00",
  },
  {
    state: "cancelada",
    stamp: "cancelada",
    figure: "00",
    unit: "Data cancel·lada",
    dateISO: "2026-12-02T08:00:00+01:00",
    dateLabel: "dc. 2 de desembre, 08:00",
    headline: "Convocatòria del 2 de desembre cancel·lada per l'organització",
    place: "",
    source: "Sindicat d'Estudiants",
    verified: "01/12/2026, 20:15",
  },
  {
    state: "sense",
    stamp: "finalitzada",
    figure: "—",
    unit: "",
    dateISO: "2026-12-07T00:00:00+01:00",
    dateLabel: "",
    headline: "Ara mateix no hi ha cap vaga convocada",
    place: "",
    source: "",
    verified: "07/12/2026, 21:30",
  },
];
