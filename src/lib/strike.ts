/**
 * lib/strike.ts — Máquina de estados de la convocatoria de huelga.
 *
 * POR QUÉ EXISTE ESTE ARCHIVO
 * El hero-cartel y los sellos de estado no son decoración: comunican un hecho
 * jurídico-organizativo. Si la web dijera "EN CURS" cuando aún falta una semana,
 * estaría desinformando. Por eso el estado NO se escribe a mano en cada página:
 * se DERIVA siempre de los datos de la convocatoria.
 *
 * Estados posibles (los seis del sistema visual):
 *   scheduled  → programada (hay convocatoria, falta más de 48 h)
 *   urgent     → urgente (<48 h o ya en curso sin confirmar fin)
 *   ongoing    → en curso (hoy es un día de huelga)
 *   finished   → finalizada (pasó la fecha de fin)
 *   cancelled  → cancel·lada (anulada explícitamente por quien convoca)
 *   none       → sin convocatoria
 */

/** Los seis estados de la máquina. `pending` = fecha anunciada sin confirmar. */
export type StrikeState =
  'scheduled' | 'urgent' | 'ongoing' | 'pending' | 'finished' | 'cancelled' | 'none';

export interface StrikeEdict {
  /** Fecha ISO 8601 del inicio (hora local de Barcelona). */
  readonly startsAt: string;
  /** Fecha ISO 8601 del fin. Puede ser el mismo día. */
  readonly endsAt: string;
  /** Quién convoca. Siempre con nombre propio: nunca "una organización". */
  readonly convenedBy: string;
  /** La comisión NO decide; sólo comunica. Cancelar requiere fuente. */
  readonly cancelled?: boolean;
  /** Fuente de la cancelación (URL o nota). Obligatoria si cancelled = true. */
  readonly cancelledSource?: string;
  /** Última verificación de los datos. Se muestra SIEMPRE. */
  readonly verifiedAt: string;
  /**
   * Si la convocatoria está ratificada por escrito. `false` → estado pendiente.
   * La comisión NO confirma una huelga: sólo reproduce lo que la convocante
   * ha publicado. Por eso por defecto es `true` y se pone a `false` a mano.
   */
  readonly confirmed?: boolean;
}

/** Umbral de urgencia: 48 h (Regla del sistema: modo urgencia = banner global). */
export const URGENCY_MS = 48 * 60 * 60 * 1000;

/**
 * Calcula el estado en el instante `now`.
 * Función pura: mismo input → mismo output. Trivial de testear y de auditar.
 */
export function getStrikeState(edict: StrikeEdict | null, now: Date = new Date()): StrikeState {
  if (!edict) return 'none';
  if (edict.cancelled === true) return 'cancelled';
  // Fecha anunciada por la organización pero AÚN no ratificada/confirmada por
  // escrito: se comunica como pendiente, nunca como convocatoria firme.
  if (edict.confirmed === false) return 'pending';

  const start = Date.parse(edict.startsAt);
  const end = Date.parse(edict.endsAt);
  if (Number.isNaN(start) || Number.isNaN(end)) {
    // Dato corrupto: antes que mentir, se declara pendiente de confirmar.
    return 'none';
  }
  const t = now.getTime();
  if (t > end) return 'finished';
  if (t >= start) return 'ongoing';
  if (start - t <= URGENCY_MS) return 'urgent';
  return 'scheduled';
}

/** Diferencia en ms hasta el inicio. Negativa si ya empezó. */
export function msUntilStart(edict: StrikeEdict, now: Date = new Date()): number {
  return Date.parse(edict.startsAt) - now.getTime();
}

/** ¿La web debe mostrar el banner global de urgencia? */
export function isUrgencyMode(state: StrikeState): boolean {
  return state === 'urgent';
}

export interface CountdownParts {
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
  /** Texto accesible: "2 dies, 14 hores i 3 minuts" o similar. */
  readonly totalSeconds: number;
}

/** Descompone una diferencia en días/horas/minutos/segundos (nunca negativo). */
export function countdownParts(ms: number): CountdownParts {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
    totalSeconds,
  };
}
