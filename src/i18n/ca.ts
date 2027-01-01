/**
 * i18n/ca.ts — Catalán (idioma por defecto).
 *
 * TONO (contrato en DESIGN.md §3): informativo, neutro, impersonal.
 * PROHIBIDOS los imperativos de captación: «uneix-te», «lluita», «suma't»,
 * «no hi faltis», «defensa els teus drets». La web informa de un dret que ja
 * existeix; no convoca ni persuadeix.
 *
 * Este archivo es la FUENTE DEL TIPO: `Dict` se deriva de aquí, así que si una
 * clave no existe en catalán, el castellano tampoco puede tenerla, y si falta
 * en castellano el build falla. No hay traducciones huérfanas.
 */
export const ca = {
  meta: {
    siteName: "CEFA · Comissió d'Estudiants FEDAC Amílcar",
    shortName: 'CEFA',
    tagline: 'Enllaç informatiu sobre convocatòries de vaga estudiantil',
    /* Variante corta para el <title> de portada. Ver es.ts. */
    taglineShort: 'Informació sobre convocatòries de vaga estudiantil',
    /* <title> de la portada: nombre completo + tema, ~55 caracteres. Lleva
       «Comissió/Comisión» y la sigla porque es lo que la gente busca. */
    homeTitle: "Comissió d'Estudiants FEDAC Amílcar (CEFA) · Vagues",
    description:
      'CEFA, la comissió (comitè) d’estudiants de FEDAC Amílcar: informació verificada sobre vagues estudiantils, calendari, comunicats i justificació de faltes.',
    locale: 'ca_ES',
    otherLocale: 'es',
  },

  nav: {
    label: 'Navegació principal',
    menu: 'Menú',
    open: 'Obre el menú',
    close: 'Tanca el menú',
    skip: 'Salta al contingut',
    langSwitch: 'Llegeix aquesta pàgina en castellà',
    subscribeShort: 'Subscripció',
  },

  intro: {
    title: 'Presentació de la CEFA',
    lead: 'Un vídeo de 1 minut i mig que explica què hi ha a la web: comunicats, calendari, mapa i xat.',
    play: 'Veure la presentació',
    playEnd: 'Veure només el final',
    skip: 'Ara no',
    replay: 'Tornar a veure la presentació',
    hint: 'Baixa per entrar a la web ↓',
    skipVideo: 'Saltar el vídeo',
    video: 'Presentació en vídeo de la CEFA',
    meta: 'Vídeo · 1 min 28 s · amb so',
  },

  sound: {
    label: 'So de la interfície',
    on: 'activat',
    off: 'desactivat',
  },

  sections: {
    home: 'Inici',
    calendar: 'Calendari de vagues',
    statements: 'Comunicats de premsa',
    map: 'Punts de concentració',
    chat: 'Xat informatiu',
    contact: 'Contacte',
    subscribe: 'Subscripció per correu',
    about: 'Qui som',
    privacy: 'Privacitat',
    legal: 'Avís legal',
    changelog: 'Registre de canvis',
    notFound: 'Pàgina no trobada',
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
    dateLabel: 'Data',
    cancelledDate: 'Data anul·lada',
    pendingNote:
      'Data anunciada per l’organització convocant però encara no ratificada per escrit. La comissió no la publica com a convocatòria ferma.',
    noEdictTitle: 'Cap vaga convocada',
    noEdictBody:
      'En aquest moment no hi ha cap convocatòria de vaga estudiantil anunciada al centre. Quan n’hi hagi, es publicarà aquí amb la data verificada.',
    noEdictVerified: 'Darrera actualització del calendari',
    noEdictCta: 'Rep un avís quan n’hi hagi',
    noEdictUnit: 'vagues',
    noEdictChat: 'Resol un dubte al xat',
    convenedBy: 'Convoca',
    dates: 'Dates',
    verified: 'Darrera verificació',
    ctaCalendar: 'Veure el calendari complet',
    ctaStatement: 'Llegir el comunicat',
    days: 'dies',
    hours: 'h',
    minutes: 'min',
    unitDay: 'dies',
    unitHour: 'hores',
    unitMinute: 'minuts',
    unitToday: 'Avui',
    ongoingTitle: 'La vaga és avui',
    finishedNote: 'Aquesta convocatòria ja ha finalitzat.',
    cancelledNote: 'L’organització convocant ha anul·lat aquesta convocatòria.',
    cancelledSource: 'Font de l’anul·lació',
  },

  clock: {
    accessibleLabel: 'Temps restant',
    /** Se actualiza cada minuto: nunca anuncia cada tick a lectores de pantalla. */
    updatesEveryMinute: 'Actualitzat cada minut',
  },

  purpose: {
    title: 'Propòsit',
    text: "Exercir d'enllaç informatiu per garantir que tots els estudiants disposin d'informació clara, veraç i actualitzada sobre les convocatòries de vaga estudiantil que es puguin produir durant el curs, així com dels procediments i requisits establerts pel centre per exercir aquest dret correctament.",
    processTitle: 'Procés',
    processText:
      "Quan organitzacions com el Sindicat d'Estudiants convoquen una vaga, la comissió s'encarrega d'informar i comunicar a tot l'alumnat sobre la vaga i els objectius i causes que té.",
    neutralityTitle: 'Què som i què no som',
    neutrality:
      'No som un sindicat ni una organització política i no convoquem vagues. Informem de les que convoquen les organitzacions que poden fer-ho legalment i fem de mitjancers amb la direcció del centre perquè els procediments siguin clars.',
  },

  quick: {
    title: 'Accés ràpid',
    calendar: 'Quins dies hi ha vaga?',
    calendarHint: 'Calendari cronològic amb tots els estats.',
    statements: 'Comunicats oficials',
    statementsHint: 'Numerats, amb registre de canvis i PDF.',
    map: 'On hi ha concentracions?',
    mapHint: 'Punts i horaris al mapa de la ciutat.',
    chat: 'Preguntes sobre el procediment',
    chatHint: 'Xat informatiu amb etiqueta de transparència.',
    subscribe: 'Avisos per correu',
    subscribeHint: 'Un correu quan hi hagi convocatòria. Res més.',
    next: 'Propera',
    lastStatement: 'Últim comunicat',
    pointsCount: 'punts',
  },

  calendar: {
    title: 'Calendari de vagues',
    noPast: 'Encara no hi ha convocatòries passades.',
    intro:
      "Cada convocatòria apareix amb el seu estat, la data de verificació i l'enllaç al comunicat corresponent.",
    upcoming: 'Properes',
    past: 'Passades',
    all: 'Totes',
    empty: 'No hi ha cap convocatòria registrada en aquest període.',
    nextLabel: 'Propera convocatòria',
    noNext: 'Sense convocatòria propera',
    dayLabel: 'Dia',
    monthLabel: 'Mes',
    convenedBy: 'Convoca',
    verified: 'Verificat',
    statement: 'Comunicat',
    points: 'Punts de concentració',
    causesLabel: 'Causes i objectius',
    cancelledBy: 'Anul·lada per l’organització',
    viewStatement: 'Veure el comunicat',
    filterLabel: 'Filtra les convocatòries',
    countLabel: 'convocatòries',
    anchorHint: 'Enllaç directe a aquesta convocatòria',
  },

  statements: {
    title: 'Comunicats de premsa',
    intro:
      "Documents numerats correlativament. Un comunicat no s'edita mai en silenci: si hi ha correccions, consten al registre de canvis.",
    numberLabel: 'Comunicat',
    numberFormat: 'núm. {number}/{year}',
    index: 'Índex de comunicats',
    downloadPdf: 'Descarrega en PDF',
    downloadPng: 'Descarrega en PNG',
    print: 'Imprimeix',
    printHint: 'El PDF i el PNG són A4 (210 × 297 mm). El PNG va a 300 ppp, a punt per imprimir.',
    changelog: 'Registre de canvis',
    changelogEmpty: 'Sense correccions.',
    neverSilent: 'Si aquest document canvia, el canvi apareixerà aquí amb data i motiu.',
    version: 'Versió',
    published: 'Publicat',
    updated: 'Actualitzat',
    printTitle: "Comunicat de la Comissió d'Estudiants FEDAC Amílcar",
    backToIndex: 'Torna a l’índex de comunicats',
    noStatements: 'Encara no s’ha publicat cap comunicat.',
    relatedStrike: 'Convocatòria associada',
    translatedNotice: 'Aquest comunicat només està disponible en {lang}.',
  },

  map: {
    title: 'Punts de concentració',
    intro:
      'Punts de la propera convocatòria. El mapa no carrega cap servei extern fins que el demanes.',
    loadMap: 'Carrega el mapa',
    mapLoading: 'Carregant el mapa…',
    mapLoaded: 'El mapa està carregat',
    loadMapHint:
      'Fem servir OpenStreetMap. En carregar-lo es fan peticions a servidors externs i s’aplica la seva política d’ús.',
    alternative: 'Llista de punts (no necessita mapa)',
    legend: 'Punts',
    address: 'Adreça',
    time: 'Hora',
    accessible: 'Accessible',
    noPoints: 'Encara no hi ha punts confirmats per a aquesta convocatòria.',
    staticMapAlt: 'Mapa de punts de concentració',
  },

  chat: {
    title: 'Xat informatiu',
    transparencyTitle: 'Assistent automàtic (IA), no és una persona',
    transparency:
      'Respon un sistema de intel·ligència artificial. Només pot usar la informació publicada en aquesta web i pot contenir errors: contrasta sempre amb el comunicat oficial.',
    transparencyLink: 'Per què t’ho diem',
    transparencySource: 'Reglament (UE) 2024/1689, article 50.1',
    greeting:
      'Hola. Puc ajudar-te a entendre el procediment de vaga, els requisits del centre i com funcionen els comunicats.',
    placeholder: 'Escriu la teva pregunta…',
    send: 'Envia',
    disclaimer:
      'No recollim el contingut d’aquest xat. Si necessites parlar amb una persona, escriu-nos.',
    suggestionsLabel: 'Preguntes habituals',
    suggested: [
      'Què he de fer si el centre no m’accepta la justificació?',
      'Quins requisits demana el centre per exercir el dret?',
      'Quin és l’últim comunicat publicat?',
    ],
    labelAI: 'IA',
    labelYou: 'Tu',
    modeSimulated: 'Mode simulat',
    modeSimulatedHint: 'Les respostes són una simulació; encara no hi ha cap model connectat.',
    guardPersuasion:
      'Aquesta web no fa propaganda ni dona instruccions per convèncer ningú. Puc explicar-te què diu la convocatòria o el procediment del centre.',
    guardLegal:
      'No puc donar assessorament jurídic. Puc indicar-te què diu el comunicat oficial; per a un cas concret, consulta la direcció del centre o una persona especialista.',
    guardScope:
      'Només puc respondre sobre la informació publicada en aquesta web. Per a qualsevol altra cosa, el formulari de contacte.',
    emptyInput: 'Escriu una pregunta abans d’enviar.',
    /* Aviso del modo real, que sustituye al de «Mode simulat». */
    modeRealTag: 'Respostes automàtiques',
    modeRealHint:
      'Les respostes surten només del que està publicat en aquesta web i es revisen abans de publicar-se. Si no ho sé, t’ho dic.',
    unavailable: 'El servei no està disponible en aquest moment. Torna-ho a provar més tard.',
    rateLimited: 'Has fet moltes preguntes seguides. Espera una estona i torna-ho a provar.',
    captcha:
      'No s’ha pogut verificar que ets una persona. Recarrega la pàgina i torna-ho a provar.',
    aboutTitle: 'Com funciona',
    aboutBody:
      'El model rep només el text publicat en aquesta web. La clau de l’API viu al servidor i mai arriba al navegador.',
  },

  contact: {
    title: 'Contacte',
    intro:
      'Per a dubtes sobre el procediment, correccions en la informació o sol·licituds de premsa.',
    emailLabel: 'Correu de la comissió',
    /*
     * NO repetir «Pendent de configurar»: el sello de al lado ya lo dice.
     * Antes la frase empezaba igual y se leía dos veces seguidas.
     */
    emailPending: 'La comissió ha de definir l’adreça genèrica abans de publicar el lloc.',
    formTitle: 'Escriu-nos',
    name: 'Nom',
    email: 'Correu electrònic',
    subject: 'Assumpte',
    message: 'Missatge',
    subjectOptions: {
      procedure: 'Dubte sobre el procediment',
      correction: 'Correcció d’informació',
      press: 'Premsa',
      other: 'Altres',
    },
    consent: 'Accepto que la comissió tracti les meves dades per respondre aquest missatge.',
    consentDetail:
      'Les dades s’usen només per respondre i s’esborren després. No es cedeixen a tercers.',
    submit: 'Envia el missatge',
    sending: 'Enviant…',
    sent: 'Missatge enviat. La comissió el respondrà al correu indicat.',
    sendError:
      'No s’ha pogut enviar. Torna-ho a provar o escriu directament al correu de la comissió.',
    captcha:
      'No s’ha pogut verificar que ets una persona. Recarrega la pàgina i torna-ho a provar.',
    rate: 'Has fet massa enviaments seguits. Espera una estona i torna-ho a provar.',
    unavailable: 'El servei no està disponible en aquest moment. Torna-ho a provar més tard.',
    network: 'No hi ha connexió amb el servidor. Comprova la teva connexió i torna-ho a provar.',
    errorRequired: 'Aquest camp és obligatori.',
    errorEmail: 'Escriu una adreça de correu vàlida.',
    errorConsent: 'Cal acceptar el tractament de dades per enviar el missatge.',
    optional: 'opcional',
    centre: 'Centre',
    centrePending: 'Adreça pendent de configurar',
  },

  subscribe: {
    title: 'Rep els comunicats',
    intro: 'Un correu quan hi hagi convocatòria o comunicat nou. Res més.',
    whatYouGet: 'Què rebràs',
    whatYouGetBody:
      'Un correu quan es publiqui una convocatòria o un comunicat nou. No hi ha periodicitat fixa: si no passa res, no reps res.',
    email: 'Correu electrònic',
    submit: 'Vull rebre els avisos',
    consent: 'Accepto rebre correus de la CEFA. Puc donar-me de baixa en qualsevol moment.',
    doubleOptIn:
      'T’enviarem un correu de confirmació: fins que no el responguis, no rebràs cap avís.',
    ageNoticeTitle: 'Si tens menys de 14 anys',
    ageNotice:
      'Cal l’autorització d’un pare, mare o tutor legal. Pendent de revisió legal abans de publicar.',
    ageNoticePending: 'Text pendent de validació jurídica',
    states: {
      pending: 'Pendent de confirmació',
      pendingBody:
        'T’hem enviat un correu. Fes clic a l’enllaç per confirmar la subscripció; fins llavors no rebràs res.',
      confirmed: 'Subscripció confirmada',
      confirmedBody: 'Ja ets a la llista. Cada correu inclou un enllaç per donar-te de baixa.',
      error: 'No s’ha pogut completar',
      sendFailed: 'No s’ha pogut enviar la subscripció. Torna-ho a provar d’aquí a una estona.',
      errorBody:
        'L’enllaç pot haver caducat o ja estar usat. Torna a subscriure’t si vols rebre els avisos.',
      unsubscribed: 'Baixa completada',
      unsubscribedBody: 'No rebràs més correus. No cal fer res més.',
    },
  },

  about: {
    title: 'Qui som',
    intro:
      'La Comissió d’Estudiants FEDAC Amílcar és un grup de sis estudiants del centre que fa d’enllaç informatiu entre les organitzacions que convoquen vagues i la resta de l’alumnat.',
    membersLabel: 'Membres',
    membersHidden:
      'La llista de membres no es publica mentre no hi hagi autorització de les famílies. És una decisió deliberada: són menors.',
    /*
     * Texto para QUIEN VISITA, no para quien programa. Antes decía «posa
     * PUBLIC_SHOW_MEMBERS=true», una variable de entorno en una página
     * pública. Quien administra ya tiene el detalle técnico en el panel de
     * configuración, que es donde se arregla.
     */
    membersHiddenConfig: 'La publicarem quan aquestes autoritzacions estiguin recollides.',
    noPhotos: 'No publiquem fotos ni xarxes socials personals dels membres.',
    contactCta: 'Escriu a la comissió',
    howWeWork: 'Com treballem',
    howWeWorkBody:
      'Quan una organització convoca una vaga, verifiquem la font, publiquem un comunicat amb el registre de canvis i actualitzem el calendari. Si una dada no es pot verificar, es publica com a pendent.',
  },

  legal: {
    privacyTitle: 'Privacitat',
    legalTitle: 'Avís legal',
    changelogTitle: 'Registre de canvis',
    pending: 'Pendent de revisió jurídica',
    pendingBody:
      'Aquest text és un esborrany i no pot considerar-se definitiu fins que una persona especialista en protecció de dades el revisi. El contingut real dependent del centre i del correu encara no està configurat.',
    changelogIntro:
      'Tots els canvis de contingut del lloc, amb data i motiu. Si una dada canvia, el canvi apareix aquí.',
    changelogEmpty: 'Encara no hi ha canvis registrats.',
    scope: 'Abast',
    scopeBody:
      'Aquest lloc recull dades si les envies tu mateix (formulari o subscripció) i compta visites de manera agregada; una cookie anònima de mesura només es crea si l’acceptes. No hi ha cookies de seguiment ni publicitàries.',
    /*
     * DESCRIPCIÓN PARA BUSCADORES, distinta del texto de la página.
     *
     * La etiqueta `description` se estaba rellenando con `pendingBody` —el
     * aviso de que el texto legal está pendiente de revisión—, así que Google
     * leía «Aquest text és un esborrany i no pot considerar-se definitiu» como
     * resumen de la página. Eso no describe el contenido: describe un problema
     * interno. Estas dos frases sí dicen de qué va cada página.
     */
    privacyDescription:
      'Quines dades recull aquest lloc, quant de temps es guarden i com demanar-ne la supressió. Comptem visites sense desar la IP; la cookie de mesura és opcional.',
    legalDescription:
      'Titular del lloc, condicions d’ús i límits de la informació publicada. La CEFA no és l’organització convocant de les vagues.',
    rights: 'Els teus drets',
    /*
     * DOS VARIANTES, según haya correo configurado o no.
     *
     * El texto decía «escrivint al correu de la comissió» y no había ni correo
     * configurado ni enlace: un derecho que la propia página no permite
     * ejercer. No se inventa una dirección; se adapta el texto a la realidad.
     */
    rightsBody:
      'Pots demanar accés, rectificació o supressió de les teves dades escrivint al correu de la comissió.',
    rightsBodyNoEmail:
      'Pots demanar accés, rectificació o supressió de les teves dades pel formulari de contacte. El correu de la comissió encara no està configurat; mentre no ho estigui, aquest formulari és la via disponible.',
  },

  cookies: {
    title: 'Cookies i visites',
    body: 'Comptem les visites sense cookies i sense desar la IP. Si acceptes, una cookie anònima ens deixa saber quants visitants diferents tornen. No la fem servir per a res més.',
    accept: 'Accepta les cookies',
    reject: 'Rebutja les cookies',
    more: 'Més informació a la privacitat',
    settings: 'Configuració de cookies',
  },
  footer: {
    disclaimer:
      "La CEFA és una comissió informativa d'estudiants. No és un sindicat ni una organització política i no convoca vagues.",
    legal: 'Avís legal',
    privacy: 'Privacitat',
    accessibility: 'Accessibilitat',
    designSystem: 'Sistema de disseny',
    changelog: 'Registre de canvis',
    updated: 'Actualitzat el',
    source: 'Codi font',
    contactLabel: 'Contacte',
    siteTitle: 'Seccions',
    legalTitle: 'Informació legal',
    langTitle: 'Idioma',
  },

  notFound: {
    code: 'Error 404',
    title: 'Aquesta pàgina no existeix',
    body: 'L’adreça és incorrecta o el contingut s’ha mogut. Des d’aquí pots anar al calendari, als comunicats o a l’inici.',
    toHome: 'Torna a l’inici',
    toCalendar: 'Veure el calendari',
    toStatements: 'Veure els comunicats',
  },

  common: {
    externalLink: 'S’obre en una pestanya nova',
    required: 'obligatori',
    optional: 'opcional',
    close: 'Tanca',
    loading: 'Carregant',
    readMore: 'Llegeix',
    backTo: 'Torna a',
    exampleData: 'DADES D’EXEMPLE',
    exampleDataBody:
      'Aquesta pàgina conté dades de demostració marcades com a exemple. No corresponen a cap convocatòria real.',
    pendingData: 'Pendent',
    pendingConfig: 'Pendent de configurar',
    skipToContent: 'Salta al contingut principal',
    currentPage: 'Pàgina actual',
    mainLandmark: 'Contingut principal',
    urgencyBanner: 'Avís d’urgència',
    seeCalendar: 'Veure el calendari',
    openInNewTab: 'S’obre en una pestanya nova',
  },

  a11y: {
    skipToContent: 'Salta al contingut principal',
    currentPage: 'Pàgina actual',
    mainLandmark: 'Contingut principal',
    urgencyBanner: 'Avís d’urgència',
    statusBar: 'Barra d’estat de la convocatòria',
  },
};

/**
 * El tipo del diccionario se deriva de la versión catalana (la fuente).
 * Sin `as const` a propósito: queremos `string` y no literales, para que el
 * castellano pueda tener su propio texto con la misma estructura.
 */
export type Dict = typeof ca;
