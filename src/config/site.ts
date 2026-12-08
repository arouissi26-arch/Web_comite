/**
 * Configuración del sitio.
 *
 * Lo que identifica al proyecto vive aquí; lo que cambia a diario vive en
 * `src/content/`. Nada de datos inventados: si un valor no se conoce, se
 * declara como pendiente y la interfaz lo muestra como pendiente.
 *
 * Variables de entorno (todas opcionales; ninguna credencial va al cliente):
 *   CCV_EMAIL        correo genérico de la comisión (si falta → "pendiente")
 *   CCV_MEMBERS      "on" publica la lista de miembros solo si está autorizada
 *   CCV_STRICT       "1" hace fallar el build si queda contenido de ejemplo
 */
const email = import.meta.env.CCV_EMAIL ?? process.env.CCV_EMAIL ?? "";

/*
 * Origen público del sitio. En local y en CI es el marcador; en GitHub Pages
 * el workflow pasa `PUBLIC_SITE_URL` y aquí llega como `site` de Astro.
 * Se toma de Astro en vez de `process.env` para que los metadatos no puedan
 * discrepar de lo que el build cree que es su origen.
 */
const SITE_URL = (import.meta.env.SITE ?? "https://ccv.example.org").replace(/\/+$/, "");

export const SITE = {
  name: "Comissió de Comunicació de Vagues",
  short: "CCV",
  /** Dominio real al desplegar: canonical, OG, sitemap y robots salen de aquí. */
  url: SITE_URL,
  /** Vacío = no publicado. Se muestra "pendent" en vez de inventar una bula. */
  email,
  emailPending: email === "",
  center: "Institut de secundària de Barcelona",
  og: { width: 1200, height: 630 },

  /**
   * Visibilidad de la lista de miembros. Por defecto NO se publica: hacen
   * falta las autorizaciones de las seis personas. Se activa con CCV_MEMBERS=on.
   */
  showMembers: (import.meta.env.CCV_MEMBERS ?? process.env.CCV_MEMBERS ?? "off") === "on",

  /**
   * Miembros: siempre «Nom + inicial del cognom — curs». Sin apellidos
   * completos, sin fotos, sin cargos. Ver DESIGN.md §2.
   */
  members: [
    { name: "Membre A.", course: "2n de Batxillerat" },
    { name: "Membre B.", course: "2n de Batxillerat" },
    { name: "Membre C.", course: "1r de Batxillerat" },
    { name: "Membre D.", course: "4t d'ESO" },
    { name: "Membre E.", course: "4t d'ESO" },
    { name: "Membre F.", course: "3r d'ESO" },
  ],

  /** Fecha de la última revisión editorial del sitio (se muestra en el pie). */
  lastReviewed: "2026-12-07",
} as const;

/**
 * Ventana en la que una convocatoria ya terminada sigue siendo la noticia
 * principal. Pasado ese plazo el hero vuelve a «sense convocatòria».
 * Es una decisión de producto, no un detalle: ver DESIGN.md §15.
 */
export const RECENT_WINDOW_DAYS = 30;
