/**
 * i18n mínimo ca/es — sin librerías.
 *
 * Reglas:
 * - El catalán es el idioma por defecto y la fuente de verdad de los textos.
 * - Cada clave nueva se añade a los DOS idiomas en el mismo cambio; si falta,
 *   TypeScript falla en compilación (el tipo `Dict = typeof ca`).
 * - Las rutas viven en /ca/ y /es/ y se declaran con `pathFor`.
 * - hreflang recíproco se genera en BaseLayout, no a mano en cada página.
 */

export const LANGS = ["ca", "es"] as const;
export type Lang = (typeof LANGS)[number];

export const DEFAULT_LANG: Lang = "ca";

export const ca = {
  meta: {
    siteName: "Comissió de Comunicació de Vagues",
    siteShort: "CCV",
    langName: "Català",
    otherLangName: "Castellano",
  },
  nav: {
    skip: "Salta al contingut",
    label: "Navegació principal",
    items: {
      inici: "Inici",
      calendari: "Calendari de vagues",
      comunicats: "Comunicats de premsa",
      mapa: "Punts de concentració",
      xat: "Xat amb IA",
      contacte: "Contacte",
    },
    open: "Obre el menú",
    close: "Tanca el menú",
    menuLabel: "Menú",
  },
  common: {
    status: "Estat",
    updated: "Actualitzat",
    source: "Font",
    readMore: "Llegeix el comunicat",
    downloadPdf: "Descarrega el PDF",
    toTop: "Torna a dalt",
    viewAll: "Vegeu-ho tot",
    external: "Enllaç extern",
  },
  status: {
    convocada: "Convocada",
    urgent: "Urgent",
    enCurs: "En curs",
    pendent: "Pendent de confirmar",
    finalitzada: "Finalitzada",
    cancelada: "Cancel·lada",
    sense: "Sense convocatòria",
  },
  home: {
    kicker: "Comissió de Comunicació de Vagues",
    countdownLabel: "Temps fins a la convocatòria",
    days: "dies",
    hours: "h",
    minutes: "min",
    seconds: "s",
    noStrike: "Ara mateix no hi ha cap vaga convocada.",
    lastVerified: "Darrera verificació",
    jump: "Accesos ràpids",
  },
  specimen: {
    title: "Espècimen del sistema",
    intro:
      "Aquesta pàgina no és una pàgina del web: és la prova del sistema abans de construir-lo. Tot el que hi veus surt de tokens.css.",
    scale: "Escala tipogràfica",
    palette: "Paleta i contrastos",
    stamps: "Sellos d'estat",
    controls: "Botons i camps",
    mark: "La banda de marcador",
    poster: "El cartell d'estat",
    posterNote:
      "Sis estats del mateix cartell. La composició no canvia: canvien el relleno, el sello i la dada.",
    typeSpecimen:
      "L'alumnat del col·legi paral·lel ha sol·licitat informació veraç sobre la convocatòria de vaga. La comissió enllaça, no persuadeix.",
  },
  print: {
    footer: "Document imprès des del web de la CCV. La versió vàlida és la publicada en línia.",
  },
} as const;

/** Ensancha los literales de `ca` a string para que `es` pueda diferir. */
type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type Dict = Widen<typeof ca>;

export const es: Dict = {
  meta: {
    siteName: "Comisión de Comunicación de Huelgas",
    siteShort: "CCV",
    langName: "Castellano",
    otherLangName: "Català",
  },
  nav: {
    skip: "Salta al contenido",
    label: "Navegación principal",
    items: {
      inici: "Inicio",
      calendari: "Calendario de huelgas",
      comunicats: "Comunicados de prensa",
      mapa: "Puntos de concentración",
      xat: "Chat con IA",
      contacte: "Contacto",
    },
    open: "Abre el menú",
    close: "Cierra el menú",
    menuLabel: "Menú",
  },
  common: {
    status: "Estado",
    updated: "Actualizado",
    source: "Fuente",
    readMore: "Lee el comunicado",
    downloadPdf: "Descarga el PDF",
    toTop: "Volver arriba",
    viewAll: "Verlo todo",
    external: "Enlace externo",
  },
  status: {
    convocada: "Convocada",
    urgent: "Urgente",
    enCurs: "En curso",
    pendent: "Pendiente de confirmar",
    finalitzada: "Finalizada",
    cancelada: "Cancelada",
    sense: "Sin convocatoria",
  },
  home: {
    kicker: "Comisión de Comunicación de Huelgas",
    countdownLabel: "Tiempo hasta la convocatoria",
    days: "días",
    hours: "h",
    minutes: "min",
    seconds: "s",
    noStrike: "Ahora mismo no hay ninguna huelga convocada.",
    lastVerified: "Última verificación",
    jump: "Accesos rápidos",
  },
  specimen: {
    title: "Espécimen del sistema",
    intro:
      "Esta página no es una página del sitio: es la prueba del sistema antes de construirlo. Todo lo que ves sale de tokens.css.",
    scale: "Escala tipográfica",
    palette: "Paleta y contrastes",
    stamps: "Sellos de estado",
    controls: "Botones y campos",
    mark: "La banda de marcador",
    poster: "El cartel de estado",
    posterNote:
      "Seis estados del mismo cartel. La composición no cambia: cambian el relleno, el sello y el dato.",
    typeSpecimen:
      "El alumnado del colegio paralelo ha solicitado información veraz sobre la convocatoria de huelga. La comisión enlaza, no persuade.",
  },
  print: {
    footer:
      "Documento impreso desde el sitio de la CCV. La versión válida es la publicada en línea.",
  },
};

export const DICTS: Record<Lang, Dict> = { ca, es };

export function t(lang: Lang): Dict {
  return DICTS[lang];
}

/** Rutas canónicas del sitio, por idioma. */
export const ROUTES = {
  home: "",
  calendari: "calendari",
  comunicats: "comunicats",
  mapa: "mapa",
  xat: "xat",
  contacte: "contacte",
  especimen: "_sistema",
} as const;

export type RouteKey = keyof typeof ROUTES;

/** Devuelve "/ca/calendari/" etc. Siempre con barra final. */
export function pathFor(lang: Lang, key: RouteKey): string {
  const seg = ROUTES[key];
  return seg ? `/${lang}/${seg}/` : `/${lang}/`;
}

export function otherLang(lang: Lang): Lang {
  return lang === "ca" ? "es" : "ca";
}

/** hreflang completo para <link rel="alternate">. */
export function alternates(key: RouteKey) {
  return LANGS.map((l) => ({ lang: l, href: pathFor(l, key) }));
}
