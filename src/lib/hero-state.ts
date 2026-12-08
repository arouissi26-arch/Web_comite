/**
 * MÀQUINA D'ESTATS DEL HERO — funció PURA i testeada (vitest).
 * Rep `now` com a Date i entrades mínimes (no depèn d'Astro ni del DOM).
 *
 * Estats (union discriminada, noms de DESIGN.md §9):
 *   sense | programada | urgent | encurs | finalitzada | cancelada
 * («pendent de confirmar» és estat de calendari, no de cartell: una vaga
 * pendent no és «convocada», així que no ergeix el cartell.)
 *
 * Regles:
 *  - Triem la vaga rellevant: la primera (per inici) encara no acabada.
 *  - cancelada → 'cancelada' (el dada també informa).
 *  - en curs (inici ≤ now < fi) → 'encurs'.
 *  - futura a ≤48 h → 'urgent'; si no → 'programada'.
 *  - només pents (cap confirmada) → 'sense' (res convocat encara).
 *  - tot passat → 'finalitzada' (l'última). Cap vaga → 'sense'.
 * 48 h = 48 h absolutes (el canvi d'hora no allarga ni escurça l'urgència).
 */
import { zonedToUtc, minutesUntil } from './tz';

export type HeroState =
  | 'sense'
  | 'programada'
  | 'urgent'
  | 'encurs'
  | 'finalitzada'
  | 'cancelada';

/** Entrada mínima que rep la funció (en forma naive, hora de Madrid). */
export interface VagaInput {
  id: string;
  inici: string; // 'YYYY-MM-DDTHH:mm'
  fi: string; //   'YYYY-MM-DDTHH:mm'
  cancelada?: boolean;
  pendent?: boolean;
}

export interface HeroComputed {
  state: HeroState;
  /** Vaga de la qual penja l'estat (si n'hi ha). */
  vaga: VagaInput | null;
  /** Inici en UTC (per al compte enrere). */
  targetUtc: Date | null;
  /** Minuts fins l'inici (null si no aplica). */
  minutesLeft: number | null;
  /** true només per a 'urgent' (<48 h) → banner global. */
  urgent: boolean;
}

const URGENT_MINUTES = 48 * 60;

export function computeHeroState(now: Date, vagues: VagaInput[]): HeroComputed {
  interface Row {
    v: VagaInput;
    inici: Date;
    fi: Date;
  }
  const rows: Row[] = vagues
    .map((v) => ({ v, inici: zonedToUtc(v.inici), fi: zonedToUtc(v.fi) }))
    .sort((a, b) => a.inici.getTime() - b.inici.getTime());

  const empty: HeroComputed = {
    state: 'sense',
    vaga: null,
    targetUtc: null,
    minutesLeft: null,
    urgent: false,
  };
  if (rows.length === 0) return empty;

  // Encara no acabades (futures o en curs), per ordre d'inici.
  const active = rows.filter((r) => r.fi.getTime() > now.getTime());
  const nowMs = now.getTime();

  if (active.length > 0) {
    const confirmed = active.filter((r) => !r.v.cancelada && !r.v.pendent);
    const cancelled = active.filter((r) => r.v.cancelada);
    // Sense convocada confirmada ni cancelada → només hi ha pents:
    // «sense» (mai fabricar compte enrere d'una pendent de confirmar).
    const pick = confirmed[0] ?? cancelled[0];
    if (!pick) return empty;

    if (pick.v.cancelada) {
      return { state: 'cancelada', vaga: pick.v, targetUtc: pick.inici, minutesLeft: null, urgent: false };
    }
    if (pick.inici.getTime() <= nowMs) {
      // En curs (el fi > now per construcció).
      return { state: 'encurs', vaga: pick.v, targetUtc: pick.inici, minutesLeft: 0, urgent: false };
    }
    const mins = minutesUntil(now, pick.inici);
    if (mins <= URGENT_MINUTES) {
      return { state: 'urgent', vaga: pick.v, targetUtc: pick.inici, minutesLeft: mins, urgent: true };
    }
    return { state: 'programada', vaga: pick.v, targetUtc: pick.inici, minutesLeft: mins, urgent: false };
  }

  // Tot passat → finalitzada amb l'última; si només hi ha pents passats…
  const past = rows.filter((r) => !r.v.cancelada && !r.v.pendent);
  const last = past[past.length - 1] ?? rows[rows.length - 1];
  if (!last) return empty;
  return {
    state: 'finalitzada',
    vaga: last.v,
    targetUtc: last.inici,
    minutesLeft: null,
    urgent: false,
  };
}
