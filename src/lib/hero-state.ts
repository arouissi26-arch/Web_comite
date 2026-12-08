/**
 * Estado del hero — la máquina de estados del cartel.
 *
 * Función PURA y testeada (vitest). Sin DOM, sin `Date.now()` dentro: el
 * instante entra siempre como argumento, para poder congelarlo en un test.
 *
 * Zona horaria: Europe/Madrid explícita, vía `Intl.DateTimeFormat`. El cambio
 * de hora (último domingo de marzo / octubre) es la razón de no hacer cuentas
 * con `new Date(y, m, d)`, que usa la zona del navegador.
 *
 * Resolución de minutos: la cuenta atrás no muestra segundos (evita el
 * parpadeo y el coste de repintar cada segundo).
 */

export const MADRID = "Europe/Madrid";

/** 48 h: el umbral de urgencia (banner global + cartel invertido). */
export const URGENT_MS = 48 * 60 * 60 * 1000;

export type VagaStatus = "convocada" | "en-curs" | "finalitzada" | "cancelada" | "pendent";

/** Lo mínimo que necesita el cálculo. No depende del contenido de Astro. */
export interface VagaInput {
  id: string;
  status: VagaStatus;
  /** Instante de inicio (ISO 8601 con zona). */
  startsAt: string;
  /** Instante de fin, si se conoce. */
  endsAt?: string | undefined;
  /** Qué pasa, una línea informativa. */
  title: string;
  /** Quién convoca. */
  organiser: string;
  /** Dónde. */
  place?: string | undefined;
  /** Cuándo se verificó el dato. */
  verifiedAt: string;
  /** Número de comunicado asociado, si existe. */
  releaseNumber?: number | undefined;
}

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  /** Total de minutos: sirve para ordenar y para tests. */
  totalMinutes: number;
}

export type HeroState =
  | { kind: "sense_convocatoria"; lastUpdated: string }
  | {
      kind: "programada" | "urgent";
      vaga: VagaInput;
      countdown: Countdown;
      /** true si faltan menos de 48 h. */
      urgent: boolean;
    }
  | { kind: "en_curs"; vaga: VagaInput; endsAt?: string | undefined }
  | { kind: "finalitzada"; vaga: VagaInput }
  | { kind: "cancellada"; vaga: VagaInput };

export type HeroKind = HeroState["kind"];

/**
 * Traduce un `HeroState` real a los datos que pinta el cartel. El componente
 * recibe el estado, no una lista de strings: así no puede haber un cartel con
 * cifra y sello que se contradigan.
 */
export function posterModel(s: HeroState) {
  if (s.kind === "sense_convocatoria") {
    return { showFigure: false, figure: "", unit: "", long: false } as const;
  }
  if (s.kind === "programada" || s.kind === "urgent") {
    const f = figureFor(s.countdown);
    return { showFigure: true, figure: f.figure, unit: f.unit, long: f.figure.length > 3 } as const;
  }
  return { showFigure: false, figure: "", unit: "", long: false } as const;
}

/* -------------------------------------------------------------------------- */
/* Tiempo                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Diferencia en minutos enteros, redondeando hacia arriba: a falta de 90 s
 * se muestra «1 minut», nunca «0 minuts» mientras aún no ha llegado.
 */
export function toCountdown(targetMs: number, nowMs: number): Countdown {
  const diff = targetMs - nowMs;
  const totalMinutes = diff <= 0 ? 0 : Math.ceil(diff / 60_000);
  return {
    days: Math.floor(totalMinutes / (60 * 24)),
    hours: Math.floor((totalMinutes % (60 * 24)) / 60),
    minutes: totalMinutes % 60,
    totalMinutes,
  };
}

/** Fecha y hora en Europe/Madrid, independientemente de la zona del proceso. */
export function madridParts(iso: string | number | Date) {
  const d = new Date(iso);
  const fmt = new Intl.DateTimeFormat("es-ES", {
    timeZone: MADRID,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value])) as Record<
    string,
    string
  >;
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour === "24" ? "00" : parts.hour),
    minute: Number(parts.minute),
  };
}

/**
 * «dc. 9 de desembre, 08:00» — la fecha que se subraya con marcador.
 *
 * Se compone a mano en vez de usar `Intl.DateTimeFormat` completo porque el
 * formato combinado de `ca-ES` mete una coma doble («ds., 19 de desembre, a
 * les 08:00») y un «a les» que rompe la línea al lado de la cifra. Un dato de
 * cartel se lee de un tirón: día abreviado, número, mes y hora.
 */
export function formatDateLabel(lang: "ca" | "es", iso: string): string {
  const d = new Date(iso);
  const locale = lang === "ca" ? "ca-ES" : "es-ES";
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone: MADRID,
    weekday: "short",
    day: "numeric",
    month: "long",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  // El catalán devuelve «ds.» y el castellano «sáb»; el mes catalán ya viene
  // con la preposición («de desembre»). Se unifica: «ds. 19 de desembre, 08:00»
  // y «sáb. 19 de diciembre, 08:00», sin «de de».
  const weekday = get("weekday").replace(/\.$/, "");
  const day = get("day");
  const month = get("month");
  const { hour, minute } = madridParts(d);
  const p = (n: number) => String(n).padStart(2, "0");
  const monthClean = month.replace(/^de\s+/, "");
  return `${weekday}. ${day} de ${monthClean}, ${p(hour)}:${p(minute)}`;
}

/** «07/12/2026, 18:40» — metadato, no dato de cartel. */
export function formatStamp(iso: string): string {
  const { year, month, day, hour, minute } = madridParts(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(day)}/${p(month)}/${year}, ${p(hour)}:${p(minute)}`;
}

/** ISO corto para <time datetime>. */
export function isoDay(iso: string): string {
  const { year, month, day } = madridParts(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${year}-${p(month)}-${p(day)}`;
}

/* -------------------------------------------------------------------------- */
/* Máquina de estados                                                          */
/* -------------------------------------------------------------------------- */

const byStart = (a: VagaInput, b: VagaInput) => Date.parse(a.startsAt) - Date.parse(b.startsAt);

/** Una vaga «viva»: la que puede ser noticia ahora mismo. */
function isLive(v: VagaInput, nowMs: number): boolean {
  if (v.status === "cancelada") return false;
  const start = Date.parse(v.startsAt);
  const end = v.endsAt ? Date.parse(v.endsAt) : start + 24 * 60 * 60 * 1000;
  return start <= nowMs && nowMs < end;
}

/**
 * Decide qué cartel se enseña. Orden de prioridad (documentado y testeado):
 *
 *  1. EN CURS — hay una vaga en marcha AHORA. Es lo más urgente que puede
 *     pasar: manda sobre cualquier convocatoria futura.
 *  2. URGENT / PROGRAMADA — la próxima convocatoria futura. Si faltan < 48 h,
 *     `urgent: true` (banner global + cartel invertido).
 *  3. FINALITZADA / CANCELLADA — la última que terminó, dentro de la ventana
 *     reciente (30 días por defecto). Fuera de la ventana no es noticia.
 *  4. SENSE CONVOCATÒRIA — nada de lo anterior.
 *
 * Nunca se fabrica una cuenta atrás en el estado 4: si no hay convocatoria,
 * el cartel lo dice y ofrece la subscripción.
 */
export function computeHeroState(
  now: Date | string | number,
  vagues: readonly VagaInput[],
  opts: { recentWindowDays?: number } = {},
): HeroState {
  // `Date.parse` solo vale para strings; un epoch numérico hay que pasarlo tal cual.
  const nowMs =
    now instanceof Date ? now.getTime() : typeof now === "number" ? now : Date.parse(now);
  const recency = (opts.recentWindowDays ?? 30) * 24 * 60 * 60 * 1000;

  const valid = vagues.filter((v) => Number.isFinite(Date.parse(v.startsAt)));

  // 1. Vaga en curso: manda sobre lo que viene después.
  const live = valid.filter((v) => isLive(v, nowMs)).sort(byStart)[0];
  if (live) {
    return { kind: "en_curs", vaga: live, endsAt: live.endsAt };
  }

  // 2. Próxima convocatoria futura, no cancelada.
  const upcoming = valid
    .filter((v) => v.status !== "cancelada" && Date.parse(v.startsAt) > nowMs)
    .sort(byStart)[0];

  if (upcoming) {
    const countdown = toCountdown(Date.parse(upcoming.startsAt), nowMs);
    const urgent = Date.parse(upcoming.startsAt) - nowMs < URGENT_MS;
    return {
      kind: urgent ? "urgent" : "programada",
      vaga: upcoming,
      countdown,
      urgent,
    };
  }

  // 3. La última terminada o cancelada, si es reciente.
  const past = valid
    .filter((v) => {
      const start = Date.parse(v.startsAt);
      if (start > nowMs) return false;
      if (v.status === "cancelada") return v.status === "cancelada" && nowMs - start <= recency;
      return nowMs - start <= recency;
    })
    .sort((a, b) => byStart(b, a));

  const last = past[0];
  if (last) {
    return last.status === "cancelada"
      ? { kind: "cancellada", vaga: last }
      : { kind: "finalitzada", vaga: last };
  }

  // 4. Nada.
  const newest = valid
    .map((v) => Date.parse(v.verifiedAt))
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => b - a)[0];
  return {
    kind: "sense_convocatoria",
    lastUpdated: newest ? new Date(newest).toISOString() : new Date(0).toISOString(),
  };
}

/* -------------------------------------------------------------------------- */
/* Texto accesible                                                             */
/* -------------------------------------------------------------------------- */

/**
 * Texto legible por lector de pantalla. Se recalcula cada minuto, pero NO
 * dentro de un `aria-live`: el lector no debe interrumpir cada 60 s. El
 * usuario que lo necesite lo lee cuando quiere.
 */
export function countdownSentence(c: Countdown, lang: "ca" | "es"): string {
  const ca = lang === "ca";
  const parts: string[] = [];
  if (c.days > 0)
    parts.push(`${c.days} ${ca ? (c.days === 1 ? "dia" : "dies") : c.days === 1 ? "día" : "días"}`);
  if (c.hours > 0)
    parts.push(
      `${c.hours} ${ca ? (c.hours === 1 ? "hora" : "hores") : c.hours === 1 ? "hora" : "horas"}`,
    );
  if (c.days === 0 && c.minutes > 0)
    parts.push(
      `${c.minutes} ${ca ? (c.minutes === 1 ? "minut" : "minuts") : c.minutes === 1 ? "minuto" : "minutos"}`,
    );
  const time = parts.join(ca ? " i " : " y ") || (ca ? "menys d'un minut" : "menos de un minuto");
  return ca ? `Falten ${time}` : `Faltan ${time}`;
}

/** Cifra grande del cartel: días si quedan ≥ 24 h; si no, horas. */
export function figureFor(c: Countdown): { figure: string; unit: "dies" | "h" } {
  if (c.days > 0) return { figure: String(c.days).padStart(2, "0"), unit: "dies" };
  return { figure: String(Math.max(c.hours, 1)).padStart(2, "0"), unit: "h" };
}
