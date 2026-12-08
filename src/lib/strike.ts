/**
 * lib/strike.ts — Máquina de estados de la convocatoria (pura y testeada).
 *
 * POR QUÉ EXISTE
 * El hero-cartel y los sellos no son decoración: comunican un hecho
 * organizativo. Si la web dijera «EN CURS» cuando aún falta una semana, estaría
 * desinformando. Por eso el estado NUNCA se escribe a mano en una página: se
 * DERIVA de los datos. Este archivo es la única fuente de esa derivación.
 *
 * ZONA HORARIA (la parte que casi siempre se hace mal)
 * Una convocatoria «el 9 de diciembre a las 08:00» significa 08:00 en Barcelona,
 * no en el reloj del servidor ni en el del navegador. Y en Cataluña hay dos
 * husos al año: CEST (+02:00) y CET (+01:00). Comparar milisegundos absolutos es
 * correcto SÓLO si las fechas de los datos llevan su desfase explícito (lo
 * validan los Content Collections con `withOffset`). Aquí, además, todo cálculo
 * de «qué día es» se hace con un formateador anclado a Europe/Madrid, nunca con
 * `getDate()` del objeto Date local.
 *
 * FUNCIÓN PURA
 * Mismo input → mismo output. Sin `Date.now()` escondido: `now` se pasa siempre.
 * Eso permite testear los seis estados y el cambio de hora con vitest.
 */

/** Los estados de una convocatoria. `pending` = fecha anunciada sin ratificar. */
export type StrikeState =
  'scheduled' | 'urgent' | 'ongoing' | 'pending' | 'finished' | 'cancelled' | 'none';

/** Unión discriminada: cada estado lleva los datos que su render necesita. */
export type HeroState =
  | { readonly kind: 'none'; readonly verifiedAt: string | null }
  | {
      readonly kind: 'scheduled' | 'urgent' | 'ongoing' | 'pending';
      readonly startsAt: string;
      readonly endsAt: string;
      readonly convenedBy: string;
      readonly verifiedAt: string;
      readonly msRemaining: number;
    }
  | {
      readonly kind: 'finished';
      readonly startsAt: string;
      readonly endsAt: string;
      readonly convenedBy: string;
      readonly verifiedAt: string;
    }
  | {
      readonly kind: 'cancelled';
      readonly startsAt: string;
      readonly convenedBy: string;
      readonly verifiedAt: string;
      readonly cancelledSource: string;
    };

export interface StrikeEdict {
  /** ISO 8601 CON desfase explícito: 2027-03-11T08:00:00+01:00 */
  readonly startsAt: string;
  readonly endsAt: string;
  /** Quién convoca. Nunca «una organización»: nombre propio o nada. */
  readonly convenedBy: string;
  /** Última verificación de los datos. Se muestra SIEMPRE. */
  readonly verifiedAt: string;
  /** Anular exige fuente: sin ella el estado no puede ser `cancelled`. */
  readonly cancelled?: boolean;
  readonly cancelledSource?: string;
  /** Fecha anunciada pero no ratificada por escrito → `pending`. */
  readonly confirmed?: boolean;
}

/** Umbral de urgencia: 48 h. */
export const URGENCY_MS = 48 * 60 * 60 * 1000;

/** Zona horaria de referencia del centro. Explícita, nunca la del sistema. */
export const TIME_ZONE = 'Europe/Madrid';

/**
 * Día civil (YYYY-MM-DD) en Europe/Madrid para un instante dado.
 *
 * `Intl.DateTimeFormat` con locale `en-CA` produce ISO (YYYY-MM-DD), que es
 * comparable como cadena. Se usa esto en vez de `toISOString().slice(0,10)`
 * porque `toISOString` devuelve UTC: a las 23:30 de Madrid ya es el día
 * siguiente en UTC y el estado «en curs» se adelantaría una noche entera.
 */
export function madridDay(instant: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

/** Estado de una convocatoria en el instante `now`. Función pura. */
export function getStrikeState(edict: StrikeEdict | null, now: Date): StrikeState {
  if (!edict) return 'none';

  /* Cancelada exige fuente: una anulación sin fuente no se publica. Si falta,
     se trata como convocatoria normal en vez de inventar una anulación. */
  if (edict.cancelled === true && edict.cancelledSource) return 'cancelled';

  /* Fecha anunciada sin ratificar: se comunica como pendiente, nunca como
     convocatoria firme. Tiene prioridad sobre el cálculo temporal porque lo
     relevante es que NO está confirmada. */
  if (edict.confirmed === false) return 'pending';

  const start = Date.parse(edict.startsAt);
  const end = Date.parse(edict.endsAt);
  /* Dato corrupto: antes que mentir, «sin convocatoria». */
  if (Number.isNaN(start) || Number.isNaN(end)) return 'none';

  const t = now.getTime();
  if (t > end) return 'finished';

  /* «En curso» se decide por DÍA CIVIL de Madrid, no por instante exacto: una
     huelga de un día entero está en curso desde las 00:00, no desde las 08:00.
     Así la web no dice «faltan 8 h» a las 7 de la mañana del mismo día. */
  const today = madridDay(now);
  const startDay = madridDay(new Date(start));
  const endDay = madridDay(new Date(end));
  if (today >= startDay && today <= endDay && t >= start - 24 * 3600 * 1000) return 'ongoing';

  if (start - t <= URGENCY_MS) return 'urgent';
  return 'scheduled';
}

/** Milisegundos hasta el inicio. Negativo si ya empezó. */
export function msUntilStart(edict: StrikeEdict, now: Date): number {
  return Date.parse(edict.startsAt) - now.getTime();
}

/** ¿Hay que enseñar el aviso global de urgencia? */
export function isUrgencyMode(state: StrikeState): boolean {
  return state === 'urgent';
}

/** Construye la unión discriminada que consume el hero. */
export function computeHeroState(edict: StrikeEdict | null, now: Date): HeroState {
  const kind = getStrikeState(edict, now);
  if (kind === 'none' || !edict) {
    return { kind: 'none', verifiedAt: edict?.verifiedAt ?? null };
  }
  if (kind === 'cancelled') {
    return {
      kind: 'cancelled',
      startsAt: edict.startsAt,
      convenedBy: edict.convenedBy,
      verifiedAt: edict.verifiedAt,
      /* El tipo garantiza fuente: si no la hubiera, getStrikeState no habría
         devuelto 'cancelled'. El `??` evita un `!` mentiroso. */
      cancelledSource: edict.cancelledSource ?? '',
    };
  }
  if (kind === 'finished') {
    return {
      kind: 'finished',
      startsAt: edict.startsAt,
      endsAt: edict.endsAt,
      convenedBy: edict.convenedBy,
      verifiedAt: edict.verifiedAt,
    };
  }
  return {
    kind,
    startsAt: edict.startsAt,
    endsAt: edict.endsAt,
    convenedBy: edict.convenedBy,
    verifiedAt: edict.verifiedAt,
    msRemaining: msUntilStart(edict, now),
  };
}

export interface CountdownParts {
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly totalSeconds: number;
}

/**
 * Descompone una diferencia en días/horas/minutos. SIN SEGUNDOS a propósito:
 * un contador que parpadea cada segundo pide atención permanente y este dato no
 * es una emergencia. Se redondea hacia arriba en minutos para que «0 min» no
 * aparezca mientras aún falta tiempo.
 */
export function countdownParts(ms: number): CountdownParts {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.ceil(totalSeconds / 60);
  return {
    days: Math.floor(minutes / 1440),
    hours: Math.floor((minutes % 1440) / 60),
    minutes: minutes % 60,
    totalSeconds,
  };
}

/**
 * Texto accesible del contador, en unidades completas y sin jerga.
 * Ej.: «Falten 3 dies i 4 hores». Singular/plural resuelto aquí, no en el
 * componente, para que los dos idiomas no dupliquen la lógica.
 */
export function countdownText(
  parts: CountdownParts,
  t: { day: [string, string]; hour: [string, string]; minute: [string, string] },
): string {
  const pick = (n: number, [one, many]: [string, string]) => `${n} ${n === 1 ? one : many}`;
  if (parts.days > 0) {
    const rest = parts.hours > 0 ? ` i ${pick(parts.hours, t.hour)}` : '';
    return `${pick(parts.days, t.day)}${rest}`;
  }
  if (parts.hours > 0) {
    const rest = parts.minutes > 0 ? ` i ${pick(parts.minutes, t.minute)}` : '';
    return `${pick(parts.hours, t.hour)}${rest}`;
  }
  return pick(parts.minutes, t.minute);
}

/**
 * Cifra del cartel cuando hay cuenta atrás.
 *
 * POR QUÉ NO BASTA `countdownParts().days`
 * `days` cuenta días COMPLETOS. A 20 h del inicio vale 0, y el cartel
 * anunciaba «0 dies» justo cuando el dato más se mira (estado urgente). Bajo
 * 24 h se cuenta en horas y se devuelve la unidad que corresponde, para que el
 * número y la etiqueta no puedan desincronizarse.
 */
export interface CountdownFigure {
  readonly text: string;
  readonly digits: number;
  readonly unit: 'day' | 'hour';
}

export function countdownFigure(parts: CountdownParts): CountdownFigure {
  if (parts.days === 0) {
    const hours = String(parts.hours);
    return { text: hours, digits: hours.length, unit: 'hour' };
  }
  const days = String(parts.days);
  return { text: days, digits: days.length, unit: 'day' };
}
