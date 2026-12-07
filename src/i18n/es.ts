/**
 * i18n/es.ts — Castellano.
 *
 * Misma estructura de claves que ca.ts: TypeScript exige que existan TODAS.
 * No es una traducción automática: es redacción propia con el mismo tono
 * (informativo, neutro, sin imperativos de captación).
 */
import type { Dict } from './ca';

export const es: Dict = {
  meta: {
    siteName: 'CCV · Comisión de Comunicación de Huelgas',
    shortName: 'CCV',
    tagline: 'Enlace informativo sobre convocatorias de huelga estudiantil',
    description:
      'Información clara, veraz y actualizada sobre las convocatorias de huelga estudiantil y los procedimientos del centro para ejercer este derecho.',
    locale: 'es_ES',
    otherLocale: 'ca',
  },

  nav: {
    label: 'Navegación principal',
    menu: 'Menú',
    open: 'Abrir el menú',
    close: 'Cerrar el menú',
    home: 'Inicio',
    calendar: 'Calendario',
    statements: 'Comunicados',
    map: 'Puntos de concentración',
    chat: 'Chat',
    contact: 'Contacto',
    subscribe: 'Suscripción',
    skip: 'Saltar al contenido',
    langSwitch: 'Lee esta página en catalán',
  },

  sections: {
    home: 'Inicio',
    calendar: 'Calendario de huelgas',
    statements: 'Comunicados de prensa',
    map: 'Mapa de puntos de concentración',
    chat: 'Chat informativo',
    contact: 'Contacto',
    subscribe: 'Suscripción por correo',
    system: 'Sistema de diseño',
  },

  states: {
    scheduled: 'Convocada',
    urgent: 'Urgente · menos de 48 h',
    ongoing: 'En curso',
    pending: 'Pendiente de confirmar',
    finished: 'Finalizada',
    cancelled: 'Cancelada',
    none: 'Sin convocatoria',
  },

  hero: {
    label: 'Estado actual de la convocatoria',
    countdownLabel: 'Tiempo hasta el inicio de la huelga',
    countdownLabelShort: 'Faltan',
    cancelledDate: 'Fecha anulada',
    pendingNote:
      'Fecha anunciada por la organización convocante pero todavía no ratificada por escrito. La comisión no la publica como convocatoria firme.',
    countdownOngoing: 'La huelga está en curso',
    countdownFinished: 'La convocatoria ha finalizado',
    noEdict: 'En este momento no hay ninguna convocatoria de huelga estudiantil anunciada.',
    convenedBy: 'Convoca',
    dates: 'Fechas',
    scope: 'Ámbito',
    verified: 'Última verificación',
    ctaCalendar: 'Ver el calendario completo',
    ctaStatement: 'Leer el comunicado',
    days: 'días',
    hours: 'h',
    minutes: 'min',
    seconds: 's',
    unitDay: 'días',
    unitHour: 'horas',
    unitMinute: 'minutos',
    unitSecond: 'segundos',
  },

  purpose: {
    title: 'Propósito',
    text: 'Ejercer de enlace informativo para garantizar que todos los estudiantes dispongan de información clara, veraz y actualizada sobre las convocatorias de huelga estudiantil que se puedan producir durante el curso, así como de los procedimientos y requisitos establecidos por el centro para ejercer este derecho correctamente.',
    processTitle: 'Proceso',
    processText:
      "Cuando organizaciones como el Sindicat d'Estudiants convocan una huelga, la comisión se encarga de informar y comunicar a todo el alumnado sobre la huelga y los objetivos y causas que tiene.",
  },

  about: {
    title: 'Quién forma la comisión',
    intro: 'Seis estudiantes del centro. No somos un sindicato ni una organización política.',
    disclaimer:
      'La CCV no convoca huelgas: informa de las que convocan las organizaciones con capacidad legal para hacerlo y media con la dirección del centro para que los procedimientos sean claros.',
    membersLabel: 'Miembros',
    members: [
      { name: 'Daniel M.', course: 'B1' },
      { name: 'Aina P.', course: 'B2' },
      { name: 'Ivan R.', course: '4t ESO' },
      { name: 'Laia S.', course: '1r Batx.' },
      { name: 'Nicolás T.', course: '2n Batx.' },
      { name: 'Ona V.', course: '3r ESO' },
    ],
  },

  quick: {
    title: 'Accesos rápidos',
    calendar: '¿Qué días hay huelga?',
    calendarHint: 'Calendario cronológico con todos los estados.',
    statements: 'Comunicados oficiales',
    statementsHint: 'Numerados, con registro de cambios y PDF.',
    map: '¿Dónde hay concentraciones?',
    mapHint: 'Puntos y horarios en el mapa del centro y la ciudad.',
    chat: 'Preguntas sobre el procedimiento',
    chatHint: 'Chat informativo con etiqueta de transparencia.',
  },

  calendar: {
    title: 'Calendario de huelgas',
    intro:
      'Cada convocatoria aparece con su estado, la fecha de verificación y el enlace al comunicado correspondiente.',
    legend: 'Leyenda de estados',
    empty: 'No hay ninguna convocatoria registrada en este periodo.',
    convenedBy: 'Convoca',
    verified: 'Verificado',
    statement: 'Comunicado',
    orderLabel: 'Orden',
    filterAll: 'Todas',
    filterUpcoming: 'Próximas',
    filterPast: 'Pasadas',
  },

  statements: {
    title: 'Comunicados de prensa',
    intro:
      'Documentos numerados correlativamente. Un comunicado no se edita nunca en silencio: si hay correcciones, constan en el registro de cambios.',
    numberLabel: 'Comunicado',
    downloadPdf: 'Descargar en PDF',
    printHint: 'El PDF se genera desde el navegador (Imprimir → Guardar como PDF).',
    changelog: 'Registro de cambios',
    changelogEmpty: 'Sin correcciones.',
    published: 'Publicado',
    updated: 'Actualizado',
    supersedes: 'Sustituye',
  },

  map: {
    title: 'Puntos de concentración',
    intro:
      'Puntos confirmados para la próxima convocatoria. El mapa se abre solo si lo necesitas: no carga ningún servicio externo hasta que lo pides.',
    loadMap: 'Cargar el mapa',
    loadMapHint: 'Usamos OpenStreetMap. Al cargarlo se hacen peticiones a servidores externos.',
    legend: 'Puntos',
    address: 'Dirección',
    time: 'Hora',
    accessible: 'Accesible',
    noPoints: 'Todavía no hay puntos confirmados para esta convocatoria.',
  },

  chat: {
    title: 'Chat informativo',
    transparency:
      'Este chat responde con inteligencia artificial. Puede contener errores: contrasta siempre la información con el comunicado oficial.',
    transparencyLink: 'Por qué te lo decimos',
    greeting:
      'Hola. Puedo ayudarte a entender el procedimiento de huelga, los requisitos del centro y cómo funcionan los comunicados.',
    placeholder: 'Escribe tu pregunta…',
    send: 'Enviar',
    disclaimer:
      'No recogemos el contenido de este chat. Si necesitas hablar con una persona, escríbenos.',
    suggestionsLabel: 'Preguntas habituales',
  },

  contact: {
    title: 'Contacto',
    intro:
      'Para dudas sobre el procedimiento, correcciones en la información o solicitudes de prensa.',
    emailLabel: 'Correo de la comisión',
    formTitle: 'Escríbenos',
    name: 'Nombre',
    email: 'Correo electrónico',
    subject: 'Asunto',
    message: 'Mensaje',
    consent: 'Acepto que la comisión trate mis datos para responder a este mensaje.',
    submit: 'Enviar el mensaje',
    note: 'Respuesta habitualmente en 48 h lectivas.',
  },

  subscribe: {
    title: 'Recibe los comunicados',
    intro: 'Un correo cuando haya convocatoria o comunicado nuevo. Nada más.',
    email: 'Correo electrónico',
    submit: 'Quiero recibir los avisos',
    consent: 'Acepto recibir correos de la CCV. Puedo darme de baja en cualquier momento.',
    doubleOptIn:
      'Te enviaremos un correo de confirmación: hasta que no lo respondas, no recibirás nada.',
  },

  footer: {
    disclaimer:
      'La CCV es una comisión informativa de estudiantes. No es un sindicato ni una organización política y no convoca huelgas.',
    legal: 'Aviso legal y privacidad',
    accessibility: 'Accesibilidad',
    designSystem: 'Sistema de diseño',
    updated: 'Actualizado el',
    source: 'Código fuente',
  },

  common: {
    externalLink: 'Se abre en una pestaña nueva',
    required: 'obligatorio',
    optional: 'opcional',
    close: 'Cerrar',
    loading: 'Cargando',
    readMore: 'Lee',
    backTo: 'Vuelve a',
  },

  a11y: {
    skipToContent: 'Salta al contenido principal',
    currentPage: 'Página actual',
    mainLandmark: 'Contenido principal',
    urgencyBanner: 'Aviso de urgencia',
  },
};
