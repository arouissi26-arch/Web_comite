/**
 * hero-state.ts — máquina de estados del cartel del hero.
 *
 * Función PURA y testeada (`src/lib/hero-state.test.ts`). No toca el DOM,
 * no lee la hora del sistema: recibe `now` como parámetro. Así se puede
 * razonar sobre cualquier instante, incluido el cambio de hora.
 *
 * Decisiones que conviene no volver a discutir:
 * - Zona horaria SIEMPRE explícita (Europe/Madrid). El offset del dato
 *   manda: no se reconstruye la fecha con `new Date(año, mes, día)`, que
 *   usaría la zona del visitante y rompería el día del cambio de hora.
 * - Resolución de MINUTOS: no hay segundos en ninguna cuenta atrás.
 *   El servidor y el cliente calculan lo mismo, así que no hay parpadeo.
 * - El número final se muestra de inmediato: la cifra existe en el HTML
 *   desde el primer render; la isla solo la actualiza.
 * - Ventana de urgencia: <48 h antes del inicio. En cuanto la huelga
 *   empieza, el estado pasa a `en_curs` (la urgencia ya no informa).
 */

import type { StrikeState } from "../design/strike-state";

/** Vaga en la forma mínima que necesita el cálculo. */
export interface VagaLike {
  id: string;
  /** Texto ya resuelto en el idioma de la página. */
  title: string;
  state: StrikeState;
  /** ISO 8601 con offset, p. ej. 2026-12-17T08:00:00+01:00 */
  startsAt: string;
  endsAt?: string;
  convocant: string;
  /** Primer punto de concentración, ya resuelto a texto (opcional). */
  place?: string;
}

export type HeroState =
  /** Sin convocatoria publicada. NO se fabrica cuenta atrás. */
  | { kind: "sense_convocatoria"; lastUpdated: string }
  /** Hay convocatoria pero el centro no la ha confirmado. */
  | { kind: "pendent"; vaga: VagaLike; msLeft: number }
  /** Cuenta atrás normal. */
  | {
      kind: "programada";
      vaga: VagaLike;
      msLeft: number;
      days: number;
      hours: number;
    }
  /** <48 h. Mismo cálculo, superficie alert. */
  | {
      kind: "urgent";
      vaga: VagaLike;
      msLeft: number;
      days: number;
      hours: number;
    }
  /** Entre inicio y fin comunicados. */
  | { kind: "en_curs"; vaga: VagaLike; endsAt?: string }
  /** Pasada. */
  | { kind: "finalitzada"; vaga: VagaLike }
  /** Anulada por la entidad convocante. */
  | { kind: "cancellada"; vaga: VagaLike };

/** Milisegundos en una hora. */
const HOUR = 3_600_000;
/** Ventana de urgencia: 48 h. */
export const URGENT_WINDOW_MS = 48 * HOUR;

/** Parsea el instante exacto de un dato ISO con offset. */
function instant(iso: string): number {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) throw new Error(`Fecha inválida: ${iso}`);
  return t;
}

/**
 * Días y horas restantes con resolución de minutos.
 * Se trunca a minutos ANTES de dividir: así `days` y `hours` son los que
 * se muestran y no cambian de valor en el último segundo de la hora.
 */
export function splitRemaining(msLeft: number): { days: number; hours: number } {
  const minutes = Math.max(0, Math.floor(msLeft / 60_000));
  const days = Math.floor(minutes / (24 * 60));
  const hours = Math.floor((minutes % (24 * 60)) / 60);
  return { days, hours };
}

/**
 * Estado del cartel.
 *
 * `now` se inyecta (Date) para que la función sea determinista.
 * `vagues` puede venir en cualquier orden.
 */
export function computeHeroState(now: Date, vagues: readonly VagaLike[]): HeroState {
  const t = now.getTime();

  // Solo interesan las vigentes hacia adelante o en curso.
  const sorted = [...vagues].sort((a, b) => instant(a.startsAt) - instant(b.startsAt));

  // 1. En curso: ya empezó y (no hay fin o no ha terminado).
  const current = sorted.find((v) => {
    const start = instant(v.startsAt);
    const end = v.endsAt ? instant(v.endsAt) : start + 24 * HOUR;
    return t >= start && t < end && v.state !== "cancelada";
  });
  if (current) return { kind: "en_curs", vaga: current, endsAt: current.endsAt };

  // 2. Cancelada la más próxima ⇒ se informa de la cancelación, no se
  //    inventa la siguiente: el dato relevante es que se ha anulado.
  const cancelled = sorted.find(
    (v) => v.state === "cancelada" && instant(v.startsAt) > t,
  );

  // 3. Próxima convocatoria futura.
  const next = sorted.find(
    (v) => instant(v.startsAt) > t && v.state !== "cancelada",
  );
  if (next) {
    const msLeft = instant(next.startsAt) - t;
    if (next.state === "pendent") return { kind: "pendent", vaga: next, msLeft };
    const { days, hours } = splitRemaining(msLeft);
    if (msLeft <= URGENT_WINDOW_MS) {
      return { kind: "urgent", vaga: next, msLeft, days, hours };
    }
    return { kind: "programada", vaga: next, msLeft, days, hours };
  }

  if (cancelled) return { kind: "cancellada", vaga: cancelled };

  // 4. Nada futuro: ¿la última ya pasó?
  const last = sorted.at(-1);
  if (last) {
    const end = last.endsAt ? instant(last.endsAt) : instant(last.startsAt) + 24 * HOUR;
    if (t >= end) return { kind: "finalitzada", vaga: last };
  }

  // 5. Sin convocatoria. `lastUpdated` lo pone la capa de datos.
  return { kind: "sense_convocatoria", lastUpdated: now.toISOString() };
}

/** Mapea el estado del hero al sello visible del cartel. */
export function stampFor(state: HeroState): StrikeState {
  switch (state.kind) {
    case "programada":
      return "convocada";
    case "urgent":
      return "urgent";
    case "en_curs":
      return "en_curs";
    case "pendent":
      return "pendent";
    case "finalitzada":
      return "finalitzada";
    case "cancellada":
      return "cancelada";
    case "sense_convocatoria":
      return "convocada"; // no se usa: se renderiza sin sello
  }
}

/**
 * Fecha formateada SIEMPRE en Europe/Madrid, independientemente de la
 * zona del visitante. Sin esto, alguien en Canarias o de viaje vería
 * otro día para la misma convocatoria.
 */
export function formatDate(iso: string, lang: "ca" | "es"): string {
  return new Intl.DateTimeFormat(lang === "ca" ? "ca-ES" : "es-ES", {
    timeZone: "Europe/Madrid",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

/** Hora HH:MM en Europe/Madrid. */
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("ca-ES", {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

/** Texto accesible de la cuenta atrás («Falten 3 dies i 4 hores»). */
export function countdownLabel(
  state: HeroState,
  t: {
    days: (n: number) => string;
    inHours: (n: number) => string;
    daysHours: (d: number, h: number) => string;
  },
): string {
  if (state.kind === "programada" || state.kind === "urgent") {
    if (state.days === 0) return t.inHours(state.hours);
    return t.daysHours(state.days, state.hours);
  }
  return "";
}
