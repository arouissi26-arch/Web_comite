/**
 * Textos legales — ESBORRANY.
 *
 * No son texto legal definitivo: describen lo que el sitio hace HOY (que es
 * verificable) y marcan con `pending: true` lo que no puede escribirse sin
 * datos del centro. Se revisan antes de publicar; ver DESIGN.md §13.
 */
import type { Lang } from "@/i18n/ui";

export interface LegalSection {
  title: string;
  body: string[];
  pending?: boolean;
}

export const LEGAL: Record<
  Lang,
  { privacitat: LegalSection[]; avis: LegalSection[]; siteChanges: { at: string; text: string }[] }
> = {
  ca: {
    privacitat: [
      {
        title: "Què fa aquest web amb les teves dades",
        body: [
          "Aquesta versió del web no té analítica, no té cookies de seguiment i no té cap formulari connectat: el de contacte i el de subscripció són simulacions i no envien res.",
          "Les fonts tipogràfiques se serveixen des d'aquest domini, no des de servidors de tercers. No hi ha cap píxel de xarxes socials ni cap mapa carregat fins que obreix la pàgina del mapa.",
        ],
      },
      {
        title: "Quan el formulari es connecti",
        body: [
          "Caldrà indicar la base legal, el termini de conservació i el responsable del tractament abans de connectar cap servei. Aquest apartat queda buit a propòsit fins que ho estigui.",
        ],
        pending: true,
      },
      {
        title: "El mapa",
        body: [
          "La pàgina del mapa carrega teseles d'OpenStreetMap. En fer-ho, el navegador fa una petició a un servidor extern que rep la teva IP, com qualsevol mapa. Ho ha d'esmentar aquesta política quan el mapa passi a producció.",
        ],
      },
      {
        title: "El xat",
        body: [
          "El xat respon amb un assistent automàtic. En aquesta versió és simulat: les respostes són guions locals i no surten del navegador. Quan es connecti un servei real, caldrà dir qui tracta les converses i quant de temps les guarda.",
        ],
        pending: true,
      },
    ],
    avis: [
      {
        title: "Titularitat",
        body: [
          "Aquest web el manté la Comissió de Comunicació de Vagues d'un institut de secundària de Barcelona. No és un mitjà de comunicació ni una organització sindical.",
          "Falten dades obligatòries per a l'avís legal definitiu: denominació del centre, adreça i correu de la persona responsable.",
        ],
        pending: true,
      },
      {
        title: "Continguts de tercers",
        body: [
          "Els comunicats de les organitzacions convocants es reprodueixen citant-ne la font. La responsabilitat del contingut original és de qui els ha emès.",
        ],
      },
      {
        title: "Errors i correccions",
        body: [
          "Si una dada publicada és incorrecta, es corregeix i es fa constar al registre de canvis del comunicat corresponent. No s'esborra la versió anterior.",
        ],
      },
    ],
    siteChanges: [
      {
        at: "2026-12-07",
        text: "Primera versió pública: portada, calendari, comunicats, mapa, xat, contacte i subscripció.",
      },
    ],
  },
  es: {
    privacitat: [
      {
        title: "Qué hace este sitio con tus datos",
        body: [
          "Esta versión del sitio no tiene analítica, no tiene cookies de seguimiento y no tiene ningún formulario conectado: el de contacto y el de suscripción son simulaciones y no envían nada.",
          "Las fuentes tipográficas se sirven desde este dominio, no desde servidores de terceros. No hay ningún píxel de redes sociales ni ningún mapa cargado hasta que se abre la página del mapa.",
        ],
      },
      {
        title: "Cuando el formulario se conecte",
        body: [
          "Habrá que indicar la base legal, el plazo de conservación y el responsable del tratamiento antes de conectar ningún servicio. Este apartado queda vacío a propósito hasta que lo esté.",
        ],
        pending: true,
      },
      {
        title: "El mapa",
        body: [
          "La página del mapa carga teselas de OpenStreetMap. Al hacerlo, el navegador hace una petición a un servidor externo que recibe tu IP, como cualquier mapa. Esta política debe mencionarlo cuando el mapa pase a producción.",
        ],
      },
      {
        title: "El chat",
        body: [
          "El chat responde con un asistente automático. En esta versión es simulado: las respuestas son guiones locales y no salen del navegador. Cuando se conecte un servicio real, habrá que decir quién trata las conversaciones y cuánto tiempo las guarda.",
        ],
        pending: true,
      },
    ],
    avis: [
      {
        title: "Titularidad",
        body: [
          "Este sitio lo mantiene la Comisión de Comunicación de Huelgas de un instituto de secundaria de Barcelona. No es un medio de comunicación ni una organización sindical.",
          "Faltan datos obligatorios para el aviso legal definitivo: denominación del centro, dirección y correo de la persona responsable.",
        ],
        pending: true,
      },
      {
        title: "Contenidos de terceros",
        body: [
          "Los comunicados de las organizaciones convocantes se reproducen citando la fuente. La responsabilidad del contenido original es de quien los ha emitido.",
        ],
      },
      {
        title: "Errores y correcciones",
        body: [
          "Si un dato publicado es incorrecto, se corrige y se hace constar en el registro de cambios del comunicado correspondiente. No se borra la versión anterior.",
        ],
      },
    ],
    siteChanges: [
      {
        at: "2026-12-07",
        text: "Primera versión pública: portada, calendario, comunicados, mapa, chat, contacto y suscripción.",
      },
    ],
  },
};
