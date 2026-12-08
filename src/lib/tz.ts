/**
 * TIME ZONE — tot el que sigui data/hora passa per aquí.
 * Zona explícita: Europe/Madrid (l'hora del centre). Cura amb el canvi
 * d'hora: les conversions fan servir Intl, mai offsets fixos.
 *
 * Les dates del contingut són "naive" (sense offset): 'YYYY-MM-DDTHH:mm'
 * i s'interpreten sempre com a hora de Madrid.
 */
import type { Locale } from '../i18n';

export const TZ = 'Europe/Madrid';

const partsFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  hour12: false,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** Offset (ms) de Madrid per a un instant donat. */
function madridOffsetMs(at: Date): number {
  const parts = Object.fromEntries(
    partsFmt.formatToParts(at).map((p) => [p.type, p.value]),
  ) as Record<string, string>;
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour) % 24,
    Number(parts.minute),
    Number(parts.second),
  );
  return asUtc - at.getTime();
}

/**
 * Converteix una data naive ('YYYY-MM-DDTHH:mm', hora de Madrid) a Date (UTC).
 * Dues iteracions per a resoldre'l correctament al canvi d'hora (DST).
 */
export function zonedToUtc(naive: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(naive.trim());
  if (!m) throw new Error(`Data invàlida (esperat YYYY-MM-DDTHH:mm): «${naive}»`);
  const [, y, mo, d, h, mi] = m;
  let ts = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi));
  for (let i = 0; i < 2; i++) {
    ts = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi)) - madridOffsetMs(new Date(ts));
  }
  return new Date(ts);
}

/** Formatador amb zona fixa (reutilitzable). */
function fmt(locale: Locale, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale === 'ca' ? 'ca-ES' : 'es-ES', {
    timeZone: TZ,
    ...opts,
  });
}

/** «divendres, 12 de desembre» / «viernes, 12 de diciembre» */
export function formatDate(date: Date, locale: Locale): string {
  return fmt(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}

/** «12/12/2026» */
export function formatShortDate(date: Date, locale: Locale): string {
  return fmt(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

/** «09:00 h» (sense segons: resolució de minuts) */
export function formatTime(date: Date, locale: Locale): string {
  const hm = fmt(locale, { hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
  return `${hm} h`;
}

/** «desembre» / «diciembre» (per a la columna del calendari) */
export function formatMonth(date: Date, locale: Locale): string {
  return fmt(locale, { month: 'long' }).format(date);
}

/** Diferència absoluta en minuts (target - now). Resolució: minuts. */
export function minutesUntil(now: Date, target: Date): number {
  return Math.round((target.getTime() - now.getTime()) / 60_000);
}

/**
 * Llegible per a pantalla: «Falten 3 dies i 4 hores» / «Quedan 3 días y 4 horas».
 * Es calcula amb hores absolutas (48 h són 48 h encara que canvi l'hora).
 * `prefix` permet «Falten …» (futur) o «Queden …».
 */
export function formatRemaining(now: Date, target: Date, locale: Locale): string {
  const totalMin = Math.max(0, minutesUntil(now, target));
  const days = Math.floor(totalMin / (60 * 24));
  const hours = Math.floor((totalMin % (60 * 24)) / 60);
  const ca = locale === 'ca';
  if (days > 0) {
    const d = ca
      ? `${days} ${days === 1 ? 'dia' : 'dies'}`
      : `${days} ${days === 1 ? 'día' : 'días'}`;
    const h = ca ? `${hours} ${hours === 1 ? 'hora' : 'hores'}` : `${hours} ${hours === 1 ? 'hora' : 'horas'}`;
    return ca ? `Falten ${d} i ${h}` : `Quedan ${d} y ${h}`;
  }
  if (hours > 0) {
    const h = ca ? `${hours} ${hours === 1 ? 'hora' : 'hores'}` : `${hours} ${hours === 1 ? 'hora' : 'horas'}`;
    const mins = totalMin % 60;
    const m = ca ? `${mins} ${mins === 1 ? 'minut' : 'minuts'}` : `${mins} ${mins === 1 ? 'minuto' : 'minutos'}`;
    return ca ? `Falten ${h} i ${m}` : `Quedan ${h} y ${m}`;
  }
  const m = ca ? `${totalMin} ${totalMin === 1 ? 'minut' : 'minuts'}` : `${totalMin} ${totalMin === 1 ? 'minuto' : 'minutos'}`;
  return ca ? `Falten ${m}` : `Quedan ${m}`;
}
