/*
 * Configuración central del sitio (Fase 0).
 *
 * PENDENT: dominio real y titular adulto (P1). El cliente respondió
 * que habrá dominio y que lo titulará un adulto de su familia, pero
 * no ha facilitado ni el dominio ni el nombre. No se inventa ninguno:
 * `siteUrl` queda vacío hasta que exista dominio confirmado.
 * Ver PENDENTS.md (PEND-01) y SUPUESTOS.md.
 */

export const SITE = {
  // Nombre oficial: se mantiene en catalán en ambas versiones
  // (decisión documentada en SUPUESTOS.md).
  nameCa: "Comissió de Comunicació de Vagues",
  shortName: "CCV",
  // PENDENT (PEND-01): rellenar con el dominio real cuando exista.
  siteUrl: import.meta.env.SITE_URL?.trim() ?? "",
  defaultLocale: "ca" as const,
  locales: ["ca", "es", "en"] as const,
  timeZone: "Europe/Madrid" as const,
} as const;

export type Locale = (typeof SITE.locales)[number];
