/**
 * lib/countdown.ts — lógica del contador, SIN DOM.
 *
 * Está separada del custom element para poder testearla sin navegador y para
 * que el componente no contenga aritmética de fechas.
 */

/** Minutos restantes hasta `startsAt`, nunca negativo. */
export function minutesLeft(startsAtMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil((startsAtMs - nowMs) / 60_000));
}

/**
 * Texto accesible del contador.
 *
 * Se usa el MISMO formato en servidor y cliente: el texto que pinta el SSR y el
 * que escribe el contador deben ser idénticos para no provocar un salto visual
 * (CLS) ni un cambio de semántica al hidratar.
 */
export interface CountdownLabels {
  readonly day: readonly [string, string];
  readonly hour: readonly [string, string];
  readonly minute: readonly [string, string];
  /** Prefijo: «Falten» / «Faltan» */
  readonly prefix: string;
}

export function formatCountdown(totalMinutes: number, l: CountdownLabels): string {
  const pick = (n: number, [one, many]: readonly [string, string]) =>
    `${n} ${n === 1 ? one : many}`;

  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    const rest = hours > 0 ? ` i ${pick(hours, l.hour)}` : '';
    return `${l.prefix} ${pick(days, l.day)}${rest}`;
  }
  if (hours > 0) {
    const rest = minutes > 0 ? ` i ${pick(minutes, l.minute)}` : '';
    return `${l.prefix} ${pick(hours, l.hour)}${rest}`;
  }
  return `${l.prefix} ${pick(minutes, l.minute)}`;
}
