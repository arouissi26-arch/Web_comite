import { isDeepStrictEqual } from "node:util";
/** Validates changes against the last committed published entry. */
export function checkEditorial(previous, current) {
  if (previous.data.status !== "published") return [];
  if (!current) return ["No se puede borrar un comunicado publicado; debe cancelarse o marcarse desactualizado."];
  const errors = [];
  if (current.data.status !== "published") errors.push("No se puede retirar un comunicado publicado.");
  const oldChanges = previous.data.canvis ?? [];
  const newChanges = current.data.canvis ?? [];
  if (!Array.isArray(newChanges) || !isDeepStrictEqual(oldChanges, newChanges.slice(0, oldChanges.length))) errors.push("No se puede modificar ni borrar el historial de cambios anterior.");
  const oldData = { ...previous.data }; const newData = { ...current.data };
  delete oldData.canvis; delete newData.canvis;
  delete oldData.darreraActualitzacio; delete newData.darreraActualitzacio;
  const changed = !isDeepStrictEqual(oldData, newData) || previous.content !== current.content;
  if (changed && newChanges.length <= oldChanges.length) errors.push("Una edición de contenido requiere añadir una corrección al historial.");
  if ((changed || newChanges.length > oldChanges.length) && (!current.data.darreraActualitzacio || String(current.data.darreraActualitzacio) < String(previous.data.darreraActualitzacio))) errors.push("La fecha de última actualización no puede retroceder.");
  if (changed && String(current.data.darreraActualitzacio) === String(previous.data.darreraActualitzacio) && String(current.data.darreraActualitzacio) < String(previous.data.dataPublicacio)) errors.push("La última actualización no puede preceder a la publicación.");
  return errors;
}
