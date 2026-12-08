/**
 * CONFIGURACIÓ DEL LLOC — variables d'entorn i ajustos de visibilitat.
 * Res d'aquí inventa dades: el que falta, queda null i es marca com a pendent.
 *
 * Variables d'entorn (veure .env.example):
 *   CCV_EMAIL        — correu genèfic de la comissió (sense inventar-lo)
 *   CCV_SIM          — força l'estat del cartell en un build de demo
 *                      (exemple: CCV_SIM=urgent npm run build). Mai a CI/prod.
 *   CCV_STRICT       —1 = el build FALLA si queda algun contingut example:true
 *                      (activar quan entri el contingut real)
 *   CCV_SHOW_MEMBERS — '1' = mostra la llista de membres (cal autorització)
 */

const env = import.meta.env;

export const SITE = {
  /** Correu genèfic. null → la web mostra «pendent», mai un inventat. */
  email: typeof env.CCV_EMAIL === 'string' && env.CCV_EMAIL.length > 0 ? env.CCV_EMAIL : null,

  /**
   * Simulació d'estats del cartell: variable CCV_SIM=<estat>
   * (dev o build de demo). Motiu: en output static, Astro 7.4.1 no passa
   * query/headers/cookies a les pàgines prerenderades (verificat) → env.
   * Producció (CI, `npm run build` sense variables): DESACTIVAT.
   */
  simEnabled:
    env.DEV === true ||
    (typeof env.CCV_SIM === 'string' && env.CCV_SIM.length > 0),
  simState:
    typeof env.CCV_SIM === 'string' && env.CCV_SIM.length > 0 ? env.CCV_SIM : null,

  /** Build estricte: falla si queda contingut example:true. */
  strictExamples: env.CCV_STRICT === '1',

  /** Llista de membres visible només amb autorització explícita. */
  membersVisible: env.CCV_SHOW_MEMBERS === '1',
} as const;

/** Domini pendent (placeholder reservat per a documents).
 *  PUBLIC_SITE_URL el defineix el deploy a Pages; sense ell, el placeholder. */
export const SITE_ORIGIN =
  (typeof import.meta.env.PUBLIC_SITE_URL === 'string' &&
    import.meta.env.PUBLIC_SITE_URL) ||
  'https://ccv.example.org';
