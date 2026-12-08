/**
 * quick-helpers.ts — utilidades de presentación de la home.
 *
 * Están en un módulo aparte para que el componente .astro no mezcle imports de
 * lógica de contenido con los de i18n.
 */
import type { StrikeEdict } from '../../lib/strike';
import type { VagaEntry } from '../../lib/content';

export { getStrikeState } from '../../lib/strike';

/** Convierte una entrada de colección en el edicto que entiende strike.ts. */
export function toEdictSafe(entry: VagaEntry): StrikeEdict {
  return {
    startsAt: entry.data.startsAt,
    endsAt: entry.data.endsAt,
    convenedBy: entry.data.convenedBy,
    verifiedAt: entry.data.verifiedAt,
    confirmed: entry.data.confirmed,
    cancelled: entry.data.cancelled,
    cancelledSource: entry.data.cancelledSource,
  };
}
