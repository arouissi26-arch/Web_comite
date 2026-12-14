/**
 * i18n/es.ts — Castellano.
 *
 * Misma estructura de claves que ca.ts: TypeScript exige que existan TODAS.
 * No es una traducción automática: es redacción propia con el mismo tono
 * (informativo, neutro, sin imperativos de captación).
 *
 * Los textos legales y el aviso de <14 años están marcados como PENDIENTES de
 * revisión jurídica: son esbozos deliberados, no textos definitivos.
 */
import type { Dict } from './ca';

export const es: Dict = {
  meta: {
    siteName: 'CEFA · Comisión de Estudiantes FEDAC Amílcar',
    shortName: 'CEFA',
    tagline: 'Enlace informativo sobre convocatorias de huelga estudiantil',
    /* Variante corta para el <title> de portada: con el tagline completo se
       iba a 67 caracteres y Google corta en ~60. Significa lo mismo. */
    taglineShort: 'Información sobre convocatorias de huelga estudiantil',
    /* <title> de la portada: nombre completo + tema, ~55 caracteres. Lleva
       «Comissió/Comisión» y la sigla porque es lo que la gente busca. */
    homeTitle: 'Comisión de Estudiantes FEDAC Amílcar (CEFA) · Huelgas',
    description:
      'CEFA, la comisión (comité) de estudiantes de FEDAC Amílcar: información verificada sobre huelgas estudiantiles, calendario, comunicados y justificar faltas.',
    locale: 'es_ES',
    otherLocale: 'ca',
  },

  nav: {
    label: 'Navegación principal',
    menu: 'Menú',
    open: 'Abrir el menú',
    close: 'Cerrar el menú',
    skip: 'Saltar al contenido',
    langSwitch: 'Lee esta página en catalán',
    subscribeShort: 'Suscripción',
  },

  intro: {
    title: 'Presentación de la CEFA',
    lead: 'Un vídeo de minuto y medio que explica qué hay en la web: comunicados, calendario, mapa y chat.',
    play: 'Ver la presentación',
    playEnd: 'Ver solo el final',
    skip: 'Ahora no',
    replay: 'Volver a ver la presentación',
    hint: 'Baja para entrar en la web ↓',
    skipVideo: 'Saltar el vídeo',
    video: 'Presentación en vídeo de la CEFA',
    meta: 'Vídeo · 1 min 28 s · con sonido',
  },

  sound: {
    label: 'Sonido de la interfaz',
    on: 'activado',
    off: 'desactivado',
  },

  sections: {
    home: 'Inicio',
    calendar: 'Calendario de huelgas',
    statements: 'Comunicados de prensa',
    map: 'Puntos de concentración',
    chat: 'Chat informativo',
    contact: 'Contacto',
    subscribe: 'Suscripción por correo',
    about: 'Quiénes somos',
    privacy: 'Privacidad',
    legal: 'Aviso legal',
    changelog: 'Registro de cambios',
    notFound: 'Página no encontrada',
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
    dateLabel: 'Fecha',
    cancelledDate: 'Fecha anulada',
    pendingNote:
      'Fecha anunciada por la organización convocante pero todavía no ratificada por escrito. La comisión no la publica como convocatoria firme.',
    noEdictTitle: 'Ninguna huelga convocada',
    noEdictBody:
      'En este momento no hay ninguna convocatoria de huelga estudiantil anunciada en el centro. Cuando la haya, se publicará aquí con la fecha verificada.',
    noEdictVerified: 'Última actualización del calendario',
    noEdictCta: 'Recibir un aviso cuando la haya',
    noEdictUnit: 'huelgas',
    noEdictChat: 'Resolver una duda en el chat',
    convenedBy: 'Convoca',
    dates: 'Fechas',
    verified: 'Última verificación',
    ctaCalendar: 'Ver el calendario completo',
    ctaStatement: 'Leer el comunicado',
    days: 'días',
    hours: 'h',
    minutes: 'min',
    unitDay: 'días',
    unitHour: 'horas',
    unitMinute: 'minutos',
    unitToday: 'Hoy',
    ongoingTitle: 'La huelga es hoy',
    finishedNote: 'Esta convocatoria ya ha finalizado.',
    cancelledNote: 'La organización convocante ha anulado esta convocatoria.',
    cancelledSource: 'Fuente de la anulación',
  },

  clock: {
    accessibleLabel: 'Tiempo restante',
    updatesEveryMinute: 'Actualizado cada minuto',
  },

  purpose: {
    title: 'Propósito',
    text: 'Ejercer de enlace informativo para garantizar que todos los estudiantes dispongan de información clara, veraz y actualizada sobre las convocatorias de huelga estudiantil que puedan producirse durante el curso, así como de los procedimientos y requisitos establecidos por el centro para ejercer este derecho correctamente.',
    processTitle: 'Proceso',
    processText:
      'Cuando organizaciones como el Sindicat d’Estudiants convocan una huelga, la comisión se encarga de informar y comunicar a todo el alumnado sobre la huelga y los objetivos y causas que tiene.',
    neutralityTitle: 'Qué somos y qué no somos',
    neutrality:
      'No somos un sindicato ni una organización política y no convocamos huelgas. Informamos de las que convocan las organizaciones que pueden hacerlo legalmente y hacemos de mediadores con la dirección del centro para que los procedimientos sean claros.',
  },

  quick: {
    title: 'Acceso rápido',
    calendar: '¿Qué días hay huelga?',
    calendarHint: 'Calendario cronológico con todos los estados.',
    statements: 'Comunicados oficiales',
    statementsHint: 'Numerados, con registro de cambios y PDF.',
    map: '¿Dónde hay concentraciones?',
    mapHint: 'Puntos y horarios en el mapa de la ciudad.',
    chat: 'Preguntas sobre el procedimiento',
    chatHint: 'Chat informativo con etiqueta de transparencia.',
    subscribe: 'Avisos por correo',
    subscribeHint: 'Un correo cuando haya convocatoria. Nada más.',
    next: 'Próxima',
    lastStatement: 'Último comunicado',
    pointsCount: 'puntos',
  },

  calendar: {
    title: 'Calendario de huelgas',
    noPast: 'Todavía no hay convocatorias pasadas.',
    intro:
      'Cada convocatoria aparece con su estado, la fecha de verificación y el enlace al comunicado correspondiente.',
    upcoming: 'Próximas',
    past: 'Pasadas',
    all: 'Todas',
    empty: 'No hay ninguna convocatoria registrada en este periodo.',
    nextLabel: 'Próxima convocatoria',
    noNext: 'Sin convocatoria próxima',
    dayLabel: 'Día',
    monthLabel: 'Mes',
    convenedBy: 'Convoca',
    verified: 'Verificado',
    statement: 'Comunicado',
    points: 'Puntos de concentración',
    causesLabel: 'Causas y objetivos',
    cancelledBy: 'Anulada por la organización',
    viewStatement: 'Ver el comunicado',
    filterLabel: 'Filtra las convocatorias',
    countLabel: 'convocatorias',
    anchorHint: 'Enlace directo a esta convocatoria',
  },

  statements: {
    title: 'Comunicados de prensa',
    intro:
      'Documentos numerados correlativamente. Un comunicado no se edita nunca en silencio: si hay correcciones, constan en el registro de cambios.',
    numberLabel: 'Comunicado',
    numberFormat: 'núm. {number}/{year}',
    index: 'Índice de comunicados',
    downloadPdf: 'Descargar en PDF',
    downloadPng: 'Descargar en PNG',
    print: 'Imprimir',
    printHint: 'El PDF y el PNG son A4 (210 × 297 mm). El PNG va a 300 ppp, listo para imprimir.',
    changelog: 'Registro de cambios',
    changelogEmpty: 'Sin correcciones.',
    neverSilent: 'Si este documento cambia, el cambio aparecerá aquí con fecha y motivo.',
    version: 'Versión',
    published: 'Publicado',
    updated: 'Actualizado',
    printTitle: 'Comunicado de la Comisión de Estudiantes FEDAC Amílcar',
    backToIndex: 'Volver al índice de comunicados',
    noStatements: 'Todavía no se ha publicado ningún comunicado.',
    relatedStrike: 'Convocatoria asociada',
    translatedNotice: 'Este comunicado solo está disponible en {lang}.',
  },

  map: {
    title: 'Puntos de concentración',
    intro:
      'Puntos de la próxima convocatoria. El mapa no carga ningún servicio externo hasta que lo pidas.',
    loadMap: 'Cargar el mapa',
    mapLoading: 'Cargando el mapa…',
    mapLoaded: 'El mapa está cargado',
    loadMapHint:
      'Usamos OpenStreetMap. Al cargarlo se hacen peticiones a servidores externos y se aplica su política de uso.',
    alternative: 'Lista de puntos (no necesita mapa)',
    legend: 'Puntos',
    address: 'Dirección',
    time: 'Hora',
    accessible: 'Accesible',
    noPoints: 'Todavía no hay puntos confirmados para esta convocatoria.',
    staticMapAlt: 'Mapa de puntos de concentración',
  },

  chat: {
    title: 'Chat informativo',
    transparencyTitle: 'Asistente automático (IA), no es una persona',
    transparency:
      'Responde un sistema de inteligencia artificial. Solo puede usar la información publicada en esta web y puede contener errores: contrasta siempre con el comunicado oficial.',
    transparencyLink: 'Por qué te lo decimos',
    transparencySource: 'Reglamento (UE) 2024/1689, artículo 50.1',
    greeting:
      'Hola. Puedo ayudarte a entender el procedimiento de huelga, los requisitos del centro y cómo funcionan los comunicados.',
    placeholder: 'Escribe tu pregunta…',
    send: 'Enviar',
    disclaimer:
      'No recogemos el contenido de este chat. Si necesitas hablar con una persona, escríbenos.',
    suggestionsLabel: 'Preguntas habituales',
    suggested: [
      '¿Qué hago si el centro no me acepta la justificación?',
      '¿Qué requisitos pide el centro para ejercer el derecho?',
      '¿Cuál es el último comunicado publicado?',
    ],
    labelAI: 'IA',
    labelYou: 'Tú',
    modeSimulated: 'Modo simulado',
    modeSimulatedHint: 'Las respuestas son una simulación; todavía no hay ningún modelo conectado.',
    guardPersuasion:
      'Esta web no hace propaganda ni da instrucciones para convencer a nadie. Puedo explicarte qué dice la convocatoria o el procedimiento del centro.',
    guardLegal:
      'No puedo dar asesoramiento jurídico. Puedo indicarte qué dice el comunicado oficial; para un caso concreto, consulta a la dirección del centro o a una persona especialista.',
    guardScope:
      'Solo puedo responder sobre la información publicada en esta web. Para cualquier otra cosa, el formulario de contacto.',
    emptyInput: 'Escribe una pregunta antes de enviar.',
    modeRealTag: 'Respuestas automáticas',
    modeRealHint:
      'Las respuestas salen solo de lo que está publicado en esta web y se revisan antes de publicarse. Si no lo sé, te lo digo.',
    unavailable: 'El servicio no está disponible en este momento. Vuelve a intentarlo más tarde.',
    rateLimited: 'Has hecho muchas preguntas seguidas. Espera un rato y vuelve a intentarlo.',
    captcha:
      'No se ha podido verificar que eres una persona. Recarga la página y vuelve a intentarlo.',
    aboutTitle: 'Cómo funciona',
    aboutBody:
      'El modelo recibe solo el texto publicado en esta web. La clave de la API vive en el servidor y nunca llega al navegador.',
  },

  contact: {
    title: 'Contacto',
    intro:
      'Para dudas sobre el procedimiento, correcciones en la información o solicitudes de prensa.',
    emailLabel: 'Correo de la comisión',
    /* No repetir «Pendiente de configurar»: el sello de al lado ya lo dice. */
    emailPending: 'La comisión debe definir la dirección genérica antes de publicar el sitio.',
    formTitle: 'Escríbenos',
    name: 'Nombre',
    email: 'Correo electrónico',
    subject: 'Asunto',
    message: 'Mensaje',
    subjectOptions: {
      procedure: 'Duda sobre el procedimiento',
      correction: 'Corrección de información',
      press: 'Prensa',
      other: 'Otros',
    },
    consent: 'Acepto que la comisión trate mis datos para responder a este mensaje.',
    consentDetail:
      'Los datos se usan solo para responder y se borran después. No se ceden a terceros.',
    submit: 'Enviar el mensaje',
    sending: 'Enviando…',
    sent: 'Mensaje enviado. La comisión responderá al correo indicado.',
    sendError:
      'No se ha podido enviar. Inténtalo de nuevo o escribe directamente al correo de la comisión.',
    captcha:
      'No se ha podido verificar que eres una persona. Recarga la página y vuelve a intentarlo.',
    rate: 'Has hecho demasiados envíos seguidos. Espera un rato y vuelve a intentarlo.',
    unavailable: 'El servicio no está disponible en este momento. Vuelve a intentarlo más tarde.',
    network: 'No hay conexión con el servidor. Comprueba tu conexión y vuelve a intentarlo.',
    errorRequired: 'Este campo es obligatorio.',
    errorEmail: 'Escribe una dirección de correo válida.',
    errorConsent: 'Hay que aceptar el tratamiento de datos para enviar el mensaje.',
    optional: 'opcional',
    centre: 'Centro',
    centrePending: 'Dirección pendiente de configurar',
  },

  subscribe: {
    title: 'Recibe los comunicados',
    intro: 'Un correo cuando haya convocatoria o comunicado nuevo. Nada más.',
    whatYouGet: 'Qué recibirás',
    whatYouGetBody:
      'Un correo cuando se publique una convocatoria o un comunicado nuevo. No hay periodicidad fija: si no pasa nada, no recibes nada.',
    email: 'Correo electrónico',
    submit: 'Quiero recibir los avisos',
    consent: 'Acepto recibir correos de la CEFA. Puedo darme de baja en cualquier momento.',
    doubleOptIn:
      'Te enviaremos un correo de confirmación: hasta que no lo respondas, no recibirás ningún aviso.',
    ageNoticeTitle: 'Si tienes menos de 14 años',
    ageNotice:
      'Hace falta la autorización de un padre, madre o tutor legal. Pendiente de revisión legal antes de publicar.',
    ageNoticePending: 'Texto pendiente de validación jurídica',
    states: {
      pending: 'Pendiente de confirmación',
      pendingBody:
        'Te hemos enviado un correo. Haz clic en el enlace para confirmar la suscripción; hasta entonces no recibirás nada.',
      confirmed: 'Suscripción confirmada',
      confirmedBody: 'Ya estás en la lista. Cada correo incluye un enlace para darte de baja.',
      error: 'No se ha podido completar',
      sendFailed: 'No se ha podido enviar la suscripción. Inténtalo de nuevo dentro de un rato.',
      errorBody:
        'El enlace puede haber caducado o estar ya usado. Vuelve a suscribirte si quieres recibir los avisos.',
      unsubscribed: 'Baja completada',
      unsubscribedBody: 'No recibirás más correos. No hace falta hacer nada más.',
    },
  },

  about: {
    title: 'Quiénes somos',
    intro:
      'La Comisión de Estudiantes FEDAC Amílcar es un grupo de seis estudiantes del centro que hace de enlace informativo entre las organizaciones que convocan huelgas y el resto del alumnado.',
    membersLabel: 'Miembros',
    membersHidden:
      'La lista de miembros no se publica mientras no haya autorización de las familias. Es una decisión deliberada: son menores.',
    /* Texto para quien visita, no para quien programa. */
    membersHiddenConfig: 'La publicaremos cuando esas autorizaciones estén recogidas.',
    noPhotos: 'No publicamos fotos ni redes sociales personales de los miembros.',
    contactCta: 'Escribe a la comisión',
    howWeWork: 'Cómo trabajamos',
    howWeWorkBody:
      'Cuando una organización convoca una huelga, verificamos la fuente, publicamos un comunicado con el registro de cambios y actualizamos el calendario. Si un dato no se puede verificar, se publica como pendiente.',
  },

  legal: {
    privacyTitle: 'Privacidad',
    legalTitle: 'Aviso legal',
    changelogTitle: 'Registro de cambios',
    pending: 'Pendiente de revisión jurídica',
    pendingBody:
      'Este texto es un borrador y no puede considerarse definitivo hasta que una persona especialista en protección de datos lo revise. El contenido real dependiente del centro y del correo todavía no está configurado.',
    changelogIntro:
      'Todos los cambios de contenido del sitio, con fecha y motivo. Si un dato cambia, el cambio aparece aquí.',
    changelogEmpty: 'Todavía no hay cambios registrados.',
    scope: 'Alcance',
    scopeBody:
      'Este sitio recoge datos si los envías tú mismo (formulario o suscripción) y cuenta visitas de forma agregada; una cookie anónima de medición solo se crea si la aceptas. No hay cookies de seguimiento ni publicitarias.',
    /* Descripción para buscadores, distinta del texto de la página. Ver ca.ts. */
    privacyDescription:
      'Qué datos recoge este sitio, cuánto tiempo se guardan y cómo pedir su supresión. Contamos visitas sin guardar la IP; la cookie de medición es opcional.',
    legalDescription:
      'Titular del sitio, condiciones de uso y límites de la información publicada. La CEFA no es la organización convocante de las huelgas.',
    rights: 'Tus derechos',
    rightsBody:
      'Puedes pedir acceso, rectificación o supresión de tus datos escribiendo al correo de la comisión.',
    rightsBodyNoEmail:
      'Puedes pedir acceso, rectificación o supresión de tus datos por el formulario de contacto. El correo de la comisión todavía no está configurado; mientras no lo esté, ese formulario es la vía disponible.',
  },

  cookies: {
    title: 'Cookies y visitas',
    body: 'Contamos las visitas sin cookies y sin guardar la IP. Si aceptas, una cookie anónima nos deja saber cuántos visitantes distintos vuelven. No la usamos para nada más.',
    accept: 'Aceptar las cookies',
    reject: 'Rechazar las cookies',
    more: 'Más información en privacidad',
    settings: 'Configuración de cookies',
  },
  footer: {
    disclaimer:
      'La CEFA es una comisión informativa de estudiantes. No es un sindicato ni una organización política y no convoca huelgas.',
    legal: 'Aviso legal',
    privacy: 'Privacidad',
    accessibility: 'Accesibilidad',
    designSystem: 'Sistema de diseño',
    changelog: 'Registro de cambios',
    updated: 'Actualizado el',
    source: 'Código fuente',
    contactLabel: 'Contacto',
    siteTitle: 'Secciones',
    legalTitle: 'Información legal',
    langTitle: 'Idioma',
  },

  notFound: {
    code: 'Error 404',
    title: 'Esta página no existe',
    body: 'La dirección es incorrecta o el contenido se ha movido. Desde aquí puedes ir al calendario, a los comunicados o al inicio.',
    toHome: 'Volver al inicio',
    toCalendar: 'Ver el calendario',
    toStatements: 'Ver los comunicados',
  },

  common: {
    externalLink: 'Se abre en una pestaña nueva',
    required: 'obligatorio',
    optional: 'opcional',
    close: 'Cerrar',
    loading: 'Cargando',
    readMore: 'Leer',
    backTo: 'Volver a',
    exampleData: 'DATOS DE EJEMPLO',
    exampleDataBody:
      'Esta página contiene datos de demostración marcados como ejemplo. No corresponden a ninguna convocatoria real.',
    pendingData: 'Pendiente',
    pendingConfig: 'Pendiente de configurar',
    skipToContent: 'Saltar al contenido principal',
    currentPage: 'Página actual',
    mainLandmark: 'Contenido principal',
    urgencyBanner: 'Aviso de urgencia',
    seeCalendar: 'Ver el calendario',
    openInNewTab: 'Se abre en una pestaña nueva',
  },

  a11y: {
    skipToContent: 'Saltar al contenido principal',
    currentPage: 'Página actual',
    mainLandmark: 'Contenido principal',
    urgencyBanner: 'Aviso de urgencia',
    statusBar: 'Barra de estado de la convocatoria',
  },
};
