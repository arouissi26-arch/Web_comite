/**
 * site-config.ts — configuración editorial y de privacidad.
 *
 * Todo lo que depende de la comisión (no del diseño) vive aquí, para que
 * se pueda cambiar sin tocar componentes. Los valores sensibles vienen de
 * variables de entorno; nunca se inventan.
 *
 * Variables de entorno (ver .env.example):
 *  PUBLIC_CONTACT_EMAIL   email genérico de la comisión (footer + contacto)
 *  PUBLIC_SITE_URL        dominio final (canonical, hreflang, sitemap)
 *  PUBLIC_SHOW_MEMBERS    "true" solo si TODO el alumnado ha firmado
 *                         la autorización de publicación de su nombre
 *  PUBLIC_DATA_MODE       "example" (por defecto) | "real"
 *  PUBLIC_LEGAL_REVIEWED  "true" cuando los textos legales estén revisados
 */

const env = import.meta.env;

/** Email genérico. Vacío ⇒ la interfaz muestra «pendent de publicar». */
export const contactEmail: string = (env.PUBLIC_CONTACT_EMAIL ?? "").trim();

/** URL base pública (sin barra final). */
export const siteUrl: string = (
  env.PUBLIC_SITE_URL ?? "https://ccv-institut.example"
).replace(/\/$/, "");

/**
 * Visibilidad de la lista de miembros.
 * Regla de privacidad: menores de edad. La lista SOLO se publica si la
 * comisión confirma que hay autorización de todas las personas listadas.
 * Por defecto: oculta. Nunca se calcula a partir de otra cosa.
 */
export const showMembers: boolean = env.PUBLIC_SHOW_MEMBERS === "true";

/** Modo de datos. "example" muestra el aviso DADES D'EXEMPLE. */
export const dataMode: "example" | "real" =
  env.PUBLIC_DATA_MODE === "real" ? "real" : "example";

export const isExample = dataMode === "example";

/** true cuando los textos legales han pasado revisión humana. */
export const legalReviewed: boolean = env.PUBLIC_LEGAL_REVIEWED === "true";

/**
 * Miembros de la comisión.
 * Formato obligatorio: «Nom + inicial del cognom — curs».
 * Sin foto, sin apellidos completos, sin redes personales.
 * `consented: false` bloquea la publicación de esa persona aunque la
 * visibilidad global esté activada (defensa en profundidad).
 */
export interface Member {
  name: string;
  course: string;
  consented: boolean;
}

export const members: Member[] = [
  { name: "Daniel M.", course: "B1", consented: false },
  { name: "Aina R.", course: "B2", consented: false },
  { name: "Marc T.", course: "4t ESO A", consented: false },
  { name: "Laia P.", course: "4t ESO B", consented: false },
  { name: "Nil S.", course: "2n Batx A", consented: false },
  { name: "Júlia V.", course: "2n Batx B", consented: false },
];

/** Miembros publicables: visibilidad global + consentimiento individual. */
export const publishableMembers: Member[] = showMembers
  ? members.filter((m) => m.consented)
  : [];

/** ¿Se puede mostrar la lista completa? (todas las personas con permiso) */
export const membersListVisible: boolean =
  showMembers && members.length > 0 && members.every((m) => m.consented);
