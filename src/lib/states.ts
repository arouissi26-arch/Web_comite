/**
 * lib/states.ts — Metadatos de presentación de los 6 estados de huelga.
 *
 * Separar los DATOS (strike.ts) de la PRESENTACIÓN (este archivo) permite
 * cambiar las etiquetas en ambos idiomas sin tocar la lógica ni el CSS.
 * Cada estado tiene una forma visual distinta (ver components.css .stamp--*):
 * el color refuerza, pero la FORMA comunica.
 */
import type { StrikeState } from './strike';

/** Los seis estados oficiales del sistema (sin contar `none`). */
export const SIX_STATES = [
  'scheduled',
  'urgent',
  'ongoing',
  'pending',
  'finished',
  'cancelled',
] as const;

export type SixState = (typeof SIX_STATES)[number];

/** El hero también tiene un séptimo estado: no hay convocatoria. */
export type HeroState = SixState | 'none';

/** Clase de sello por estado. La clase vive en components.css. */
export function stampClass(state: StrikeState): string {
  switch (state) {
    case 'scheduled':
      return 'stamp stamp--scheduled';
    case 'urgent':
      return 'stamp stamp--urgent';
    case 'ongoing':
      return 'stamp stamp--ongoing';
    case 'pending':
      return 'stamp stamp--pending';
    case 'finished':
      return 'stamp stamp--finished';
    case 'cancelled':
      return 'stamp stamp--cancelled';
    case 'none':
      return 'stamp';
  }
}
