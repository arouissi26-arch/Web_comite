/**
 * MEMBRES de la comissió — dades personals.
 * REGLA: «Nom + inicial del cognom — curs» (p. ex. «Júlia M. — 2n batxillerat»).
 * Mai fotos. Visibilitat controlada per SITE.membersVisible (config/site.ts).
 *
 * Per a activar la llista:
 *   1) posa SITE.membersVisible = true (o CCV_SHOW_MEMBERS=1 en build)
 *   2) afegeix entrades amb el format tancat d'aquí baix
 * Sense això, la pàgina mostra el bloc pendent (mai noms a mitges).
 */
export interface Membre {
  /** Format tancat: "Nom I. — curs" */
  nom: string;
}

/** Buida = cap membre publicat (estat per defecte: pendent). */
export const MEMBRES: Membre[] = [
  // { nom: 'Júlia M. — 2n batxillerat' },
];
