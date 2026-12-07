/**
 * Configuración del sitio. Lo que cambia con el tiempo vive en src/data/,
 * no aquí. Aquí solo está lo que identifica al proyecto.
 */
export const SITE = {
  name: "Comissió de Comunicació de Vagues",
  short: "CCV",
  /** Cambiar por el dominio real al desplegar. Astro lo usa para canonical/OG. */
  url: "https://ccv.example.org",
  email: "comissio@example.org",
  center: "Institut de secundària de Barcelona",
  /** Ancho de la imagen OG tipográfica. */
  og: { width: 1200, height: 630 },
} as const;
