export type VagaStatus = 'pending' | 'called' | 'cancelled';

export interface VagaForState {
  id: string;
  status: VagaStatus;
  startAt: string;
  endAt: string;
  updatedAt: string;
}

export type HeroState =
  | { type: 'sense_convocatoria'; lastUpdated?: string }
  | { type: 'programada'; vaga: VagaForState; remainingMinutes: number }
  | { type: 'urgent'; vaga: VagaForState; remainingMinutes: number }
  | { type: 'en_curs'; vaga: VagaForState }
  | { type: 'finalitzada'; vaga: VagaForState }
  | { type: 'cancellada'; vaga: VagaForState };

const MINUTE_MS = 60_000;
const URGENT_WINDOW_MINUTES = 48 * 60;

/** Pure state resolver. Timestamps must carry Z or a numeric UTC offset. */
export function computeHeroState(now: Date, vagues: readonly VagaForState[]): HeroState {
  const nowMs = now.getTime();
  const valid = vagues.filter((vaga) => Number.isFinite(Date.parse(vaga.startAt)) && Number.isFinite(Date.parse(vaga.endAt)));
  const active = valid
    .filter((vaga) => vaga.status === 'called' && Date.parse(vaga.startAt) <= nowMs && Date.parse(vaga.endAt) > nowMs)
    .sort((a, b) => Date.parse(a.endAt) - Date.parse(b.endAt))[0];
  if (active) return { type: 'en_curs', vaga: active };

  const upcoming = valid
    .filter((vaga) => vaga.status === 'called' && Date.parse(vaga.startAt) > nowMs)
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))[0];
  if (upcoming) {
    const remainingMinutes = Math.max(0, Math.floor((Date.parse(upcoming.startAt) - nowMs) / MINUTE_MS));
    return remainingMinutes < URGENT_WINDOW_MINUTES
      ? { type: 'urgent', vaga: upcoming, remainingMinutes }
      : { type: 'programada', vaga: upcoming, remainingMinutes };
  }

  const terminal = valid
    .filter((vaga) => vaga.status === 'cancelled' || (vaga.status === 'called' && Date.parse(vaga.endAt) <= nowMs))
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];
  if (terminal) {
    return terminal.status === 'cancelled'
      ? { type: 'cancellada', vaga: terminal }
      : { type: 'finalitzada', vaga: terminal };
  }

  const lastUpdated = valid.map((vaga) => vaga.updatedAt).sort().at(-1);
  return lastUpdated ? { type: 'sense_convocatoria', lastUpdated } : { type: 'sense_convocatoria' };
}

export function countdownParts(remainingMinutes: number): { days: number; hours: number; minutes: number } {
  const safeMinutes = Math.max(0, Math.floor(remainingMinutes));
  const days = Math.floor(safeMinutes / (24 * 60));
  const hours = Math.floor((safeMinutes % (24 * 60)) / 60);
  const minutes = safeMinutes % 60;
  return { days, hours, minutes };
}

export function formatCountdownText(
  remainingMinutes: number,
  copy: {
    timeLeft: string; conjunction: string;
    day: string; days: string; hour: string; hours: string; minute: string; minutes: string;
  },
): string {
  const parts = countdownParts(remainingMinutes);
  const pieces: string[] = [];
  if (parts.days > 0) pieces.push(`${parts.days} ${parts.days === 1 ? copy.day : copy.days}`);
  if (parts.hours > 0) pieces.push(`${parts.hours} ${parts.hours === 1 ? copy.hour : copy.hours}`);
  if (parts.days === 0 && parts.hours > 0 && parts.minutes > 0) {
    pieces.push(`${parts.minutes} ${parts.minutes === 1 ? copy.minute : copy.minutes}`);
  }
  if (pieces.length === 0) {
    const minutes = Math.max(1, parts.minutes);
    pieces.push(`${minutes} ${minutes === 1 ? copy.minute : copy.minutes}`);
  }
  const last = pieces.pop();
  const readable = pieces.length ? `${pieces.join(', ')} ${copy.conjunction} ${last}` : last;
  return `${copy.timeLeft} ${readable}`;
}

/** Formatting is deliberately pinned to the centre's timezone, including DST transitions. */
export function formatMadridDateOnly(value: string, locale: 'ca' | 'es'): string {
  return new Intl.DateTimeFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', {
    timeZone: 'Europe/Madrid', day: '2-digit', month: 'long', year: 'numeric',
  }).format(new Date(value));
}

export function formatMadridDate(value: string, locale: 'ca' | 'es', options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', {
    timeZone: 'Europe/Madrid',
    day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit',
    ...options,
  }).format(new Date(value));
}
