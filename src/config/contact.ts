/*
 * Contacto público de la comisión (Fase 0).
 *
 * REGLA (sección 2.3): el contacto público es SIEMPRE un formulario o
 * un email genérico de la comisión, nunca el contacto de un miembro.
 *
 * PENDENT: email genérico y quién lo gestiona (P3). El cliente cree
 * que será con dominio propio, pero no lo asegura. Por eso el valor
 * está vacío a propósito: ningún componente debe mostrar un email
 * inventado. Cuando exista, se rellena SOLO aquí y toda la web lo
 * refleja. Ver PENDENTS.md (PEND-03) y SUPUESTOS.md.
 */

export const CONTACT = {
  // PENDENT (PEND-03): p. ej. comissiovagues@[dominio] cuando exista.
  genericEmail: "",
  // PENDENT (PEND-10): URLs reales de redes oficiales; vacío = no se
  // muestra ningún enlace social en la web (nunca se inventan handles).
  social: {
    instagram: "",
    telegram: "",
    tiktok: "",
  },
} as const;
