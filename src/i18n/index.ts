/* ═══════════════════════════════════════════════════════════════════════
   CCV · i18n mínim (ca/es). Català = idioma per defecte.
   Les rutes són /ca/… i /es/… amb hreflang recíproc (BaseLayout).
   Afegeix claus aquí abans d'usar-les en un component (mateixa regla
   que amb els tokens: primer la clau, després l'ús).
   ═══════════════════════════════════════════════════════════════════════ */

export type Locale = 'ca' | 'es';

export const LOCALES: readonly Locale[] = ['ca', 'es'] as const;
export const DEFAULT_LOCALE: Locale = 'ca';

/** Etiquetes de navegació per pàgina (clau de src/routes.ts). */
export const NAV_LABELS = {
  ca: {
    home: 'Inici',
    calendari: 'Calendari de vagues',
    comunicats: 'Comunicats',
    mapa: 'Mapa de punts',
    xat: 'Xat amb IA',
    contacte: 'Contacte',
    subscripcio: 'Subscripció',
    quiSom: 'Qui som',
    privacitat: 'Privacitat',
    avisLegal: 'Avís legal',
    registreCanvis: 'Registre de canvis',
  },
  es: {
    home: 'Inicio',
    calendari: 'Calendario de huelgas',
    comunicats: 'Comunicados',
    mapa: 'Mapa de puntos',
    xat: 'Chat con IA',
    contacte: 'Contacto',
    subscripcio: 'Suscripción',
    quiSom: 'Quiénes somos',
    privacitat: 'Privacidad',
    avisLegal: 'Aviso legal',
    registreCanvis: 'Registro de cambios',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export type NavLabelKey = keyof (typeof NAV_LABELS)['ca'];

/** Etiquetes oficials dels 6 sellos d'estat (majúscules: només sellos). */
export const STAMPS = {
  ca: {
    convocada: 'Convocada',
    urgent: 'Urgent',
    encurs: 'En curs',
    pendent: 'Pendent de confirmar',
    finalitzada: 'Finalitzada',
    cancelada: 'Cancel·lada',
  },
  es: {
    convocada: 'Convocada',
    urgent: 'Urgente',
    encurs: 'En curso',
    pendent: 'Pendiente de confirmar',
    finalitzada: 'Finalizada',
    cancelada: 'Cancelada',
  },
} as const satisfies Record<Locale, Record<string, string>>;

/** Textos de layout i SEO. Mínim viu; creix amb cada pàgina. */
export const STRINGS = {
  ca: {
    siteName: 'Comissió de Comunicació de Vagues',
    siteShort: 'CCV',
    defaultTitle: 'Comissió de Comunicació de Vagues — Informació de vagues estudiantils',
    defaultDescription:
      "Enllaç informatiu entre les convocatòries de vaga estudiantil i l'alumnat del centre. Informació clara, veraç i actualitzada.",
    skipLink: "Salta al contingut principal",
    langName: 'Català',
    langSwitchLabel: 'Canvia d’idioma',
    /* Hero-cartel (estats) */
    posterDays: 'dies',
    posterHours: 'hores',
    posterMinutes: 'minuts',
    posterUntil: 'per a la vaga',
    posterNow: 'Ara mateix',
    posterStartsAt: 'Comença a les',
    posterEnded: 'Vaga finalitzada',
    posterCancelled: 'Vaga cancel·lada',
    posterNoStrike: 'Sense convocatòria',
    posterNoStrikeSub:
      'No hi ha cap vaga estudiantil convocada en aquest moment. Quan n’hi hagi, apareixerà aquí.',
    posterCta: 'Veure el calendari',
    posterConvener: 'Convoca',
    posterTime: 'Hora',
    posterPlace: 'Lloc',
    /* Capçalera / menú / peu */
    menu: 'Menú',
    menuClose: 'Tancar el menú',
    navLabel: 'Navegació principal',
    skipFooter: 'Ves al peu',
    /* Avisos de build */
    exampleNotice:
      'DADES D’EXEMPLE — aquest contingut és una mostra per a validar el sistema, no és una convocatòria real.',
    urgencyLead: 'Urgència: vaga convocada a menys de 48 hores.',
    statusbarLabel: 'Estat de la vaga',
    pendingField: 'Pendent',
    lastUpdate: 'Darrera actualització: ',
    countUpcomingOne: 'propera data al calendari',
    countUpcoming: 'properes dates al calendari',
    nowLabel: 'Ara mateix',
  },
  es: {
    siteName: 'Comisión de Comunicación de Huelgas',
    siteShort: 'CCV',
    defaultTitle: 'Comisión de Comunicación de Huelgas — Información de huelgas estudiantiles',
    defaultDescription:
      "Enlace informativo entre las convocatorias de huelga estudiantil y el alumnado del centro. Información clara, veraz y actualizada.",
    skipLink: 'Salta al contenido principal',
    langName: 'Castellano',
    langSwitchLabel: 'Cambia de idioma',
    posterDays: 'días',
    posterHours: 'horas',
    posterMinutes: 'minutos',
    posterUntil: 'para la huelga',
    posterNow: 'Ahora mismo',
    posterStartsAt: 'Comienza a las',
    posterEnded: 'Huelga finalizada',
    posterCancelled: 'Huelga cancelada',
    posterNoStrike: 'Sin convocatoria',
    posterNoStrikeSub:
      'No hay ninguna huelga estudiantil convocada en este momento. Cuando la haya, aparecerá aquí.',
    posterCta: 'Ver el calendario',
    posterConvener: 'Convoca',
    posterTime: 'Hora',
    posterPlace: 'Lugar',
    menu: 'Menú',
    menuClose: 'Cerrar el menú',
    navLabel: 'Navegación principal',
    skipFooter: 'Ve al pie',
    exampleNotice:
      'DATOS DE EJEMPLO — este contenido es una muestra para validar el sistema, no es una convocatoria real.',
    urgencyLead: 'Urgencia: huelga convocada a menos de 48 horas.',
    statusbarLabel: 'Estado de la huelga',
    pendingField: 'Pendiente',
    lastUpdate: 'Última actualización: ',
    countUpcomingOne: 'próxima fecha en el calendario',
    countUpcoming: 'próximas fechas en el calendario',
    nowLabel: 'Ahora mismo',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export type Strings = (typeof STRINGS)[Locale];
export type StampKey = keyof (typeof STAMPS)['ca'];

/** Traducció ràpida dins de components: t('posterCta', lang). */
export function t(key: keyof Strings, locale: Locale = DEFAULT_LOCALE): string {
  return STRINGS[locale][key];
}

/** Traducció d'un selo: stamp('urgent', 'es'). */
export function stamp(key: StampKey, locale: Locale = DEFAULT_LOCALE): string {
  return STAMPS[locale][key];
}
