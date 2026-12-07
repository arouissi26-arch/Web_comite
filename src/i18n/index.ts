/**
 * i18n mínimo ca/es.
 * - `ca` es el idioma por defecto; `es` es traducción completa, nunca parcial.
 * - Sin librería: un objeto tipado basta para 7 páginas.
 * - Para añadir una cadena: añádela a `ca` y a `es` (TypeScript obliga).
 */

export const languages = ["ca", "es"] as const;
export type Lang = (typeof languages)[number];
export const defaultLang: Lang = "ca";

export const ui = {
  ca: {
    skipToContent: "Salta al contingut",
    siteName: "Comissió de Comunicació de Vagues",
    siteShort: "CCV",
    nav: {
      home: "Inici",
      calendar: "Calendari",
      releases: "Comunicats",
      map: "Mapa",
      chat: "Xat",
      contact: "Contacte",
    },
    common: {
      externalLink: "Enllaç extern, s'obre en una pestanya nova",
      download: "Descarrega",
      openMenu: "Obre el menú",
      closeMenu: "Tanca el menú",
      languageSwitch: "Canvia d'idioma",
      lastUpdated: "Darrera actualització",
    },
    specimen: {
      title: "Sistema de disseny — espècimen intern",
      intro:
        "Pàgina interna de validació. Mostra la tipografia real, la paleta amb contrastos verificats, els sis segells d'estat, els controls i el cartell d'estat en les sis variants. No s'indexa i no apareix al sitemap.",
    },
  },
  es: {
    skipToContent: "Salta al contenido",
    siteName: "Comisión de Comunicación de Huelgas",
    siteShort: "CCV",
    nav: {
      home: "Inicio",
      calendar: "Calendario",
      releases: "Comunicados",
      map: "Mapa",
      chat: "Chat",
      contact: "Contacto",
    },
    common: {
      externalLink: "Enlace externo, se abre en una pestaña nueva",
      download: "Descargar",
      openMenu: "Abrir el menú",
      closeMenu: "Cerrar el menú",
      languageSwitch: "Cambiar de idioma",
      lastUpdated: "Última actualización",
    },
    specimen: {
      title: "Sistema de diseño — espécimen interno",
      intro:
        "Página interna de validación. Muestra la tipografía real, la paleta con contrastes verificados, los seis sellos de estado, los controles y el cartel de estado en sus seis variantes. No se indexa y no aparece en el sitemap.",
    },
  },
} as const satisfies Record<Lang, unknown>;

export type UI = (typeof ui)[Lang];

/** Devuelve las cadenas del idioma pedido (con ca como reserva). */
export function t(lang: Lang): UI {
  return ui[lang] ?? ui[defaultLang];
}

/** Ruta de una sección en un idioma. `path` vacío = portada. */
export function path(lang: Lang, segment = ""): string {
  return segment ? `/${lang}/${segment}/` : `/${lang}/`;
}

/** Idioma alternativo (para el selector y el hreflang recíproco). */
export function otherLang(lang: Lang): Lang {
  return lang === "ca" ? "es" : "ca";
}
