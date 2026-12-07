/**
 * i18n/ca.ts — Catalán (idioma por defecto).
 *
 * TONO (contrato en DESIGN.md): informativo, neutro, segunda persona del plural
 * o impersonal. PROHIBIDOS los imperativos de captación: «uneix-te», «lluita»,
 * «suma't», «no hi faltis», «defensa els teus drets». La web informa de un dret
 * que ya existe; no convoca ni persuade.
 *
 * REGLA: las cadenas con {lloc} se interpolan en tiempo de render (nunca con JS
 * en cliente, para no gastar presupuesto de INP).
 */
export const ca = {
  meta: {
    siteName: 'CCV · Comissió de Comunicació de Vagues',
    shortName: 'CCV',
    tagline: 'Enllaç informatiu sobre convocatòries de vaga estudiantil',
    description:
      'Informació clara, veraç i actualitzada sobre les convocatòries de vaga estudiantil i els procediments del centre per exercir aquest dret.',
    locale: 'ca_ES',
    otherLocale: 'es',
  },

  nav: {
    label: 'Navegació principal',
    menu: 'Menú',
    open: 'Obre el menú',
    close: 'Tanca el menú',
    home: 'Inici',
    calendar: 'Calendari',
    statements: 'Comunicats',
    map: 'Punts de concentració',
    chat: 'Xat',
    contact: 'Contacte',
    subscribe: 'Subscripció',
    skip: 'Salta al contingut',
    langSwitch: 'Llegeix aquesta pàgina en castellà',
  },

  sections: {
    home: 'Inici',
    calendar: 'Calendari de vagues',
    statements: 'Comunicats de premsa',
    map: 'Mapa de punts de concentració',
    chat: 'Xat informatiu',
    contact: 'Contacte',
    subscribe: 'Subscripció per correu',
    system: 'Sistema de disseny',
  },

  states: {
    scheduled: 'Convocada',
    urgent: 'Urgent · menys de 48 h',
    ongoing: 'En curs',
    pending: 'Pendent de confirmar',
    finished: 'Finalitzada',
    cancelled: 'Cancel·lada',
    none: 'Sense convocatòria',
  },

  hero: {
    label: 'Estat actual de la convocatòria',
    countdownLabel: 'Temps fins a l’inici de la vaga',
    countdownLabelShort: 'Falten',
    cancelledDate: 'Data anul·lada',
    pendingNote:
      'Data anunciada per l’organització convocant però encara no ratificada per escrit. La comissió no la publica com a convocatòria firme.',
    countdownOngoing: 'La vaga és en curs',
    countdownFinished: 'La convocatòria ha finalitzat',
    noEdict: 'En aquest moment no hi ha cap convocatòria de vaga estudiantil anunciada.',
    convenedBy: 'Convoca',
    dates: 'Dates',
    scope: 'Abast',
    verified: 'Darrera verificació',
    ctaCalendar: 'Veure el calendari complet',
    ctaStatement: 'Llegir el comunicat',
    days: 'dies',
    hours: 'h',
    minutes: 'min',
    seconds: 's',
    unitDay: 'dies',
    unitHour: 'hores',
    unitMinute: 'minuts',
    unitSecond: 'segons',
  },

  purpose: {
    title: 'Propòsit',
    text: "Exercir d'enllaç informatiu per garantir que tots els estudiants disposin d'informació clara, veraç i actualitzada sobre les convocatòries de vaga estudiantil que es puguin produir durant el curs, així com dels procediments i requisits establerts pel centre per exercir aquest dret correctament.",
    processTitle: 'Procés',
    processText:
      "Quan organitzacions com el Sindicat d'Estudiants convoquen una vaga, la comissió s'encarrega d'informar i comunicar a tot l'alumnat sobre la vaga i els objectius i causes que té.",
  },

  about: {
    title: 'Qui forma la comissió',
    intro: 'Sis estudiants del centre. No som un sindicat ni una organització política.',
    disclaimer:
      'La CCV no convoca vagues: informa de les que convoquen les organitzacions amb capacitat legal per fer-ho i fa de mitjancer amb la direcció del centre perquè els procediments siguin clars.',
    membersLabel: 'Membres',
    /* Formato obligatorio: Nombre + inicial del apellido — curso */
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
    title: 'Accesos ràpids',
    calendar: 'Quins dies hi ha vaga?',
    calendarHint: 'Calendari cronològic amb tots els estats.',
    statements: 'Comunicats oficials',
    statementsHint: 'Numerats, amb registre de canvis i PDF.',
    map: 'On hi ha concentracions?',
    mapHint: 'Punts i horaris al mapa del centre i la ciutat.',
    chat: 'Preguntes sobre el procediment',
    chatHint: 'Xat informatiu amb etiqueta de transparència.',
  },

  calendar: {
    title: 'Calendari de vagues',
    intro:
      "Cada convocatòria apareix amb el seu estat, la data de verificació i l'enllaç al comunicat corresponent.",
    legend: 'Llegenda d’estats',
    empty: 'No hi ha cap convocatòria registrada en aquest període.',
    convenedBy: 'Convoca',
    verified: 'Verificat',
    statement: 'Comunicat',
    orderLabel: 'Ordre',
    filterAll: 'Totes',
    filterUpcoming: 'Properes',
    filterPast: 'Passades',
  },

  statements: {
    title: 'Comunicats de premsa',
    intro:
      "Documents numerats correlativament. Un comunicat no s'edita mai en silenci: si hi ha correccions, consten al registre de canvis.",
    numberLabel: 'Comunicat',
    downloadPdf: 'Descarrega en PDF',
    printHint: 'El PDF es genera des del navegador (Imprimeix → Desa com a PDF).',
    changelog: 'Registre de canvis',
    changelogEmpty: 'Sense correccions.',
    published: 'Publicat',
    updated: 'Actualitzat',
    supersedes: 'Substitueix',
  },

  map: {
    title: 'Punts de concentració',
    intro:
      "Punts confirmats per a la propera convocatòria. El mapa s'obre només si el necessites: no carrega cap servei extern fins que el demanes.",
    loadMap: 'Carrega el mapa',
    loadMapHint: 'Fem servir OpenStreetMap. En carregar-lo es fan peticions a servidors externs.',
    legend: 'Punts',
    address: 'Adreça',
    time: 'Hora',
    accessible: 'Accessible',
    noPoints: 'Encara no hi ha punts confirmats per a aquesta convocatòria.',
  },

  chat: {
    title: 'Xat informatiu',
    transparency:
      'Aquest xat respon amb intel·ligència artificial. Pot contenir errors: contrasta sempre la informació amb el comunicat oficial.',
    transparencyLink: 'Per què t’ho diem',
    greeting:
      'Hola. Puc ajudar-te a entendre el procediment de vaga, els requisits del centre i com funcionen els comunicats.',
    placeholder: 'Escriu la teva pregunta…',
    send: 'Envia',
    disclaimer:
      'No recollim el contingut d’aquest xat. Si necessites parlar amb una persona, escriu-nos.',
    suggestionsLabel: 'Preguntes habituals',
  },

  contact: {
    title: 'Contacte',
    intro:
      'Per a dubtes sobre el procediment, correccions en la informació o sol·licituds de premsa.',
    emailLabel: 'Correu de la comissió',
    formTitle: 'Escriu-nos',
    name: 'Nom',
    email: 'Correu electrònic',
    subject: 'Assumpte',
    message: 'Missatge',
    consent: 'Accepto que la comissió tracti les meves dades per respondre aquest missatge.',
    submit: 'Envia el missatge',
    note: 'Resposta habitualment en 48 h lectives.',
  },

  subscribe: {
    title: 'Rep els comunicats',
    /* Sección deliberadamente corta: una línea y un campo. */
    intro: 'Un correu quan hi hagi convocatòria o comunicat nou. Res més.',
    email: 'Correu electrònic',
    submit: 'Vull rebre els avisos',
    consent: 'Accepto rebre correus de la CCV. Puc donar-me de baixa en qualsevol moment.',
    doubleOptIn: 'T’enviarem un correu de confirmació: fins que no el responguis, no rebràs res.',
  },

  footer: {
    disclaimer:
      "La CCV és una comissió informativa d'estudiants. No és un sindicat ni una organització política i no convoca vagues.",
    legal: 'Avís legal i privacitat',
    accessibility: 'Accessibilitat',
    designSystem: 'Sistema de disseny',
    updated: 'Actualitzat el',
    source: 'Codi font',
  },

  common: {
    externalLink: 'S’obre en una pestanya nova',
    required: 'obligatori',
    optional: 'opcional',
    close: 'Tanca',
    loading: 'Carregant',
    readMore: 'Llegeix',
    backTo: 'Torna a',
  },

  a11y: {
    skipToContent: 'Salta al contingut principal',
    currentPage: 'Pàgina actual',
    mainLandmark: 'Contingut principal',
    urgencyBanner: 'Avís d’urgència',
  },
};

/**
 * El tipo del diccionario se deriva de la versión catalana (la fuente).
 * Sin `as const` a propósito: queremos `string` y no literales, para que el
 * castellano pueda tener su propio texto con la misma estructura.
 */
export type Dict = typeof ca;
