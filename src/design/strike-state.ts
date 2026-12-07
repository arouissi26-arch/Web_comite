/**
 * strike-state.ts — estados del ciclo de vida de una convocatoria.
 *
 * Fuente de verdad del TIPO y del orden. El esquema de contenido
 * (`src/content.config.ts`) importa esta lista, y StatusStamp recibe
 * exactamente estos valores. Añadir un estado obliga a tocar:
 *   1. este archivo,
 *   2. el CSS de `.stamp--*` (components.css),
 *   3. el mapa de etiquetas i18n (`common.strikeStates`).
 */
export const strikeStates = [
  "convocada",
  "pendent",
  "urgent",
  "en_curs",
  "finalitzada",
  "cancelada",
] as const;

export type StrikeState = (typeof strikeStates)[number];

/** Estados que llevan banda de marcador (dato vigente y confirmado). */
export const MARKED_STATES: readonly StrikeState[] = ["convocada", "urgent", "en_curs"];

/** ¿Lleva marcador el dato de este estado? */
export function isMarked(state: StrikeState): boolean {
  return MARKED_STATES.includes(state);
}

/** Estados en los que la cifra gigante tiene sentido (hay cuenta atrás). */
export function hasCountdown(state: StrikeState): boolean {
  return state === "convocada" || state === "urgent";
}
