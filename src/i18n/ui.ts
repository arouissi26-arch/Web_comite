/**
 * i18n ca/es — sin librerías.
 *
 * Reglas (no negociables):
 * - El catalán es el idioma por defecto y la fuente de verdad de los textos.
 * - Cada clave nueva se añade a los DOS idiomas en el mismo cambio; si falta,
 *   TypeScript falla en compilación (`Dict = Widen<typeof ca>`).
 * - Las rutas NO son traducciones literales: cada idioma tiene su segmento
 *   (`/ca/calendari` ↔ `/es/calendario`). La tabla `ROUTES` es la única
 *   fuente de verdad y `pathFor()` la única forma de construir una URL.
 * - El hreflang recíproco y el selector de idioma usan esa misma tabla: si
 *   una ruta no existe en un idioma, el tipo lo impide.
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
    switchTo: "Canviar a castellà",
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
    subscribe: "Subscripció",
    current: "Pàgina actual",
  },
  common: {
    status: "Estat",
    updated: "Actualitzat",
    lastVerified: "Darrera verificació",
    source: "Font",
    readMore: "Llegeix el comunicat",
    downloadPdf: "Descarrega el PDF",
    print: "Imprimeix",
    toTop: "Torna a dalt",
    viewAll: "Vegeu-ho tot",
    external: "Enllaç extern",
    pending: "Pendent",
    pendingData: "Dada pendent de confirmar pel centre",
    example: "DADES D'EXEMPLE",
    /** Versión de una línea para la cabecera (la frase completa, en el cartel). */
    exampleShort: "DADES D'EXEMPLE — material de prova",
    exampleBody: "Aquesta informació és material de prova. No correspon a cap convocatòria real.",
    notTranslated: "Aquest contingut encara no està traduït al castellà.",
    seeInCatalan: "Llegeix-lo en català",
    no: "No",
    yes: "Sí",
    of: "de",
  },
  status: {
    sense: "Sense convocatòria",
    convocada: "Convocada",
    urgent: "Urgent",
    enCurs: "En curs",
    pendent: "Pendent de confirmar",
    finalitzada: "Finalitzada",
    cancelada: "Cancel·lada",
  },
  home: {
    title: "Comissió de Comunicació de Vagues",
    description:
      "Informació verificada sobre les convocatòries de vaga estudiantil al centre: dates, procediment, comunicats i punts de concentració.",
    heroLabel: "Estat de les convocatòries",
    countdownLabel: "Temps fins a la convocatòria",
    days: "dies",
    day: "dia",
    subtitle: "Informació verificada sobre les convocatòries de vaga estudiantil al centre.",
    /** Entradilla del hero: sitúa qué es esto en una línea, sin captar. */
    heroLead:
      "Enllaç informatiu entre les organitzacions que convoquen vaga i l'alumnat del centre.",
    hours: "hores",
    hour: "hora",
    minutes: "minuts",
    minute: "minut",
    countdownSentence: "Falten {time}",
    inProgress: "La vaga és en curs",
    noStrike: "Cap vaga convocada",
    noStrikeBody:
      "Ara mateix no hi ha cap convocatòria activa. L'última actualització d'aquesta pàgina és del {date}.",
    noStrikeCta: "Rep un avís quan n'hi hagi",
    endedAt: "Finalitza a les {time}",
    endedOn: "Va finalitzar el {date}",
    cancelledOn: "Convocatòria cancel·lada",
    /** Pie del cartel: en «sense convocatòria» no hay fuente que citar. */
    sourceNote: "Font: organitzacions convocants",
    sourceNone: "Cap convocatòria activa. Data de comprovació al peu.",
    /** Aviso explícito de que no se inventa cuenta atrás (solo «sense»). */
    senseNote:
      "La data de comprovació és a peu de cartell. Si no hi ha cap convocatòria, aquesta pàgina no inventa cap compte enrere.",
    /** Etiqueta de la fecha cuando no hay cifra (finalitzada / cancel·lada / en curs). */
    dateLabelCall: "Data de la convocatòria",
    dateLabelCancelled: "Data cancel·lada",
    dateLabelEnds: "Finalitza",
    placeLabel: "Lloc",
    callToAction: "Calendari de vagues",
    callToActionAlt: "Comunicats de premsa",
    indexSubscribeValue: "Un correu per avís, amb doble confirmació",
    indexTitle: "En un cop d'ull",
    indexNote: "Cinc accessos. El primer és el que canvia més sovint.",
    index: {
      next: "Propera convocatòria",
      lastRelease: "Últim comunicat",
      mapPoint: "Punt de concentració",
      procedure: "Procediment al centre",
      subscribe: "Rebre avisos per correu",
    },
    indexNone: "Sense data",
    indexProcedureValue: "Pendent de confirmar",
    lastReleaseTitle: "Últim comunicat",
    lastReleaseNote: "Numeració correlativa. Cada correcció queda registrada.",
    purpose:
      "Exercir d'enllaç informatiu per garantir que tots els estudiants disposin d'informació clara, veraç i actualitzada sobre les convocatòries de vaga estudiantil que es puguin produir durant el curs, així com dels procediments i requisits establerts pel centre per exercir aquest dret correctament.",
    purposeProcess:
      "Quan organitzacions com el Sindicat d'Estudiants convoquen una vaga, la comissió s'encarrega d'informar i comunicar a tot l'alumnat sobre la vaga i els objectius i causes que té.",
    purposeTitle: "Què és la comissió",
    purposeProcessTitle: "Com treballa",
    neutralityTitle: "Neutralitat",
    neutrality:
      "No som un sindicat ni una organització política. No convoquem vagues: informem de les que convoquen altres organitzacions, publiquem els comunicats del centre i fem de mitjancers entre l'alumnat i la direcció. No demanem a ningú que s'hi sumi ni que no s'hi sumi.",
    subscribeTitle: "Subscripció",
    subscribeLead: "Un correu quan hi hagi una convocatòria o un comunicat nou.",
    subscribeRule: "Doble confirmació. Sense publicitat. Baixa en un clic.",
  },
  release: {
    label: "Comunicat núm.",
    indexNote: "Numeració correlativa. Cada correcció queda registrada.",
    of: "de",
    date: "Data",
    signed: "Signa",
    subject: "Assumpte",
  },
  legalPages: {
    h1Privacitat: "Privacitat",
    h1Avis: "Avís legal",
    h1Registre: "Registre de canvis",
    placeholder:
      "Aquest apartat encara no té text definitiu. La comissió l'ha de redactar i revisar abans de publicar-lo; fins llavors, aquesta pàgina no forma part del web públic.",
  },
  calendari: {
    title: "Calendari de vagues",
    description:
      "Registre cronològic de les convocatòries de vaga estudiantil al centre, amb data, convocant, causes i comunicat associat.",
    lead: "Registre cronològic. Cada fila és una convocatòria amb la seva font.",
    next: "Propera convocatòria",
    noNext: "Cap convocatòria programada",
    filters: "Filtre",
    filterUpcoming: "Properes",
    filterPast: "Passades",
    filterAll: "Totes",
    emptyFilter: "Cap convocatòria en aquest filtre.",
    filtersLabel: "Filtra les convocatòries",
    empty: "No hi ha convocatòries en aquest filtre.",
    noJs: "El filtre necessita JavaScript. Es mostra el registre complet, que és tota la informació de la pàgina.",
    causes: "Causes",
    point: "Punt de concentració",
    release: "Comunicat",
    noRelease: "Sense comunicat",
    anchorHint: "Enllaç directe a aquesta convocatòria",
    count: "convocatòries",
    procedure: "Procediment per exercir el dret",
    procedureNote:
      "Els requisits del centre estan pendents de confirmar. Fins que no ho estiguin, aquest bloc no publica terminis.",
  },
  comunicats: {
    title: "Comunicats de premsa",
    description:
      "Comunicats oficials de la comissió, numerats correlativament i amb el registre de canvis visible.",
    lead: "Índex oficial. El número és la referència: canvia el text, no el número.",
    number: "Núm.",
    date: "Data",
    subject: "Assumpte",
    changes: "Registre de canvis",
    changesNote: "Cap comunicat s'edita en silenci. Cada versió queda aquí amb la data i el motiu.",
    version: "Versió",
    noChanges: "Primera versió publicada. Sense correccions.",
    pdf: "PDF",
    pdfPending: "El PDF es genera en imprimir",
    back: "Torna a l'índex",
    printHint: "En imprimir s'obté un A4 amb el número, la data i l'adreça del document.",
    empty: "Encara no hi ha cap comunicat publicat.",
  },
  mapa: {
    title: "Punts de concentració",
    description:
      "Mapa dels punts de concentració de les convocatòries, amb la mateixa informació en format llista.",
    lead: "El mapa i la llista diuen el mateix. Si el mapa no carrega, la llista és completa.",
    listTitle: "Llista de punts",
    mapTitle: "Mapa",
    tilesOffline:
      "Les teseles del mapa no han arribat. Els punts i la llista de sota són la informació completa.",
    fallbackTitle: "El mapa encara no ha carregat",
    fallbackBody:
      "Potser no hi ha connexió o el navegador bloqueja el mapa. Els punts són aquests, i la llista de sota és la mateixa informació completa.",
    mapLabel: "Mapa dels punts de concentració",
    point: "Punt",
    address: "Adreça",
    forStrike: "Per a la convocatòria",
    directions: "Obre a OpenStreetMap",
    empty: "No hi ha punts de concentració publicats.",
    pendingCoords: "Coordenades pendents de confirmar",
    tilesNote:
      "Mapa: dades d'OpenStreetMap, llicència ODbL. Les teseles es mostren en escala de grisos.",
    jsNote: "El mapa només es carrega en aquesta pàgina.",
  },
  xat: {
    title: "Xat amb IA",
    description: "Assistent automàtic que respon només amb la informació publicada en aquest web.",
    h1: "Xat amb IA",
    lead: "Pregunta només pel que ja està publicat: dates, comunicats, punts de concentració i procediment.",
    transparencyTitle: "Assistent automàtic (IA), no és una persona",
    transparency:
      "Respon amb un model de llenguatge a partir de la informació publicada en aquest web. No és un canal oficial, no tramita res i no dona consell legal. Si la resposta no és aquí, ho diu.",
    footNote:
      "El xat no substitueix el comunicat. Si una resposta i el comunicat publicat no coincideixen, mana el comunicat.",
    scopeTitle: "Què pot respondre",
    scope: [
      "Dates i horaris de les convocatòries publicades.",
      "Què diu cada comunicat i on és el PDF.",
      "Procediment i requisits tal com els publica el centre.",
      "Punts de concentració i com arribar-hi.",
    ],
    outOfScope: "No respon sobre política, consell legal ni opinions.",
    simulated: "Mode simulat",
    noJs: "El xat necessita JavaScript. Sense JavaScript no es pot respondre: les preguntes freqüents i el comunicat segueixen sent la font.",
    simulatedNote: "Les respostes són guions locals de prova. Encara no hi ha cap model connectat.",
    labelYou: "Tu",
    labelIa: "IA",
    inputLabel: "Escriu la teva pregunta",
    placeholder: "Quan és la propera vaga?",
    send: "Envia",
    suggestionsLabel: "Preguntes freqüents",
    suggestions: [
      "Quan és la propera vaga?",
      "Quin és el procediment per fer vaga?",
      "On és el punt de concentració?",
      "Quin és l'últim comunicat?",
    ],
    empty: "Encara no has fet cap pregunta.",
    logLabel: "Conversa",
    disclaimer: "No escriguis dades personals: la conversa no es desa en aquesta versió.",
    guardrails: {
      political:
        "Aquesta pregunta demana una opinió política i no la puc respondre. Puc dir-te què diu la convocatòria, qui la convoca i quins comunicats hi ha publicats.",
      legal:
        "No puc donar assessorament legal. El procediment i els requisits que publica el centre són a la pàgina del calendari; per a un cas concret, pregunta a la direcció o a una persona adulta de confiança.",
      unknown:
        "Això no ho tinc publicat al web. No ho invento: consulta el calendari o els comunicats, o escriu-nos per correu.",
      empty: "Escriu una pregunta sobre les convocatòries, els comunicats o el procediment.",
    },
  },
  contacte: {
    title: "Contacte",
    description: "Correu de la comissió i formulari de contacte. No recollim dades de menors.",
    lead: "Per a informació que no és al web, o per corregir una dada.",
    emailTitle: "Correu",
    emailNote: "Bústia genèrica de la comissió. La llegeixen les sis persones.",
    /** Solo se muestra si `CCV_EMAIL` no está definida. */
    emailPendingNote:
      "La bústia genèrica ha d'estar creada i verificada per la comissió abans de publicar-la.",
    formTitle: "Formulari",
    formNote:
      "En aquesta versió el formulari no envia res: serveix per validar el disseny i l'accessibilitat.",
    noJs: "El formulari necessita JavaScript per validar i preparar el missatge. Sense JavaScript, escriu a la bústia de contacte que tens al costat.",
    name: "Nom",
    nameHint: "Nom i inicial del cognom n'hi ha prou.",
    email: "Correu electrònic",
    emailHint: "Només per respondre't.",
    course: "Curs",
    courseHint: "ESO o Batxillerat",
    courseError: "Indica el curs: ESO o Batxillerat.",
    message: "Missatge",
    messageHint: "Sense dades personals de menors.",
    consent: "He llegit l'avís de privacitat i accepto que es tracti el meu missatge.",
    consentError: "Cal acceptar l'avís de privacitat per enviar el missatge.",
    submit: "Enviar",
    sending: "Enviant…",
    sent: "Missatge preparat. Aquesta versió de prova no l'ha enviat enlloc.",
    required: "Camp obligatori",
    errorSummary: "Hi ha {n} camps per revisar.",
    members: "Qui hi és",
    membersNote:
      "Nom i inicial del cognom. Sense càrrecs ni fotografies: la comissió és un torn de treball, no una jerarquia.",
    membersHidden:
      "La llista de membres no es publica fins que totes les persones hagin autoritzat la seva aparició.",
  },
  subscripcio: {
    title: "Subscripció",
    description:
      "Avís per correu quan hi hagi una convocatòria o un comunicat nou. Doble confirmació.",
    lead: "Un correu quan hi hagi alguna cosa a dir. Res més.",
    whatTitle: "Què rebràs",
    what: [
      "Un avís quan es convoqui una vaga i quan en surti un comunicat.",
      "El mateix text que es publica al web: sense resum ni interpretació.",
      "Cap butlletí, cap publicitat i cap dada compartida amb tercers.",
    ],
    frequencyPending: "La freqüència real dependrà de les convocatòries: no la fixem per endavant.",
    consentTitle: "Consentiment",
    consent:
      "En subscriure't dones el consentiment per rebre aquests avisos. Pots donar-te de baixa des de qualsevol correu, sense explicacions.",
    minorsTitle: "Si tens menys de 14 anys",
    minors:
      "A l'Estat espanyol cal tenir 14 anys per consentir el tractament de les teves dades. Si en tens menys, cal que ho autoritzi el teu pare, mare o tutor legal.",
    minorsPending: "Text legal pendent de revisió per part de la comissió abans de publicar.",
    email: "El teu correu",
    emailHint: "Només per enviar-te l'enllaç de confirmació.",
    consentCheck: "Vull rebre els avisos de la CCV i he llegit l'avís de privacitat.",
    consentCheckError: "Cal marcar la casella per continuar.",
    submit: "Vull subscriure'm",
    statesTitle: "Estats de la subscripció",
    statesNote:
      "Aquests quatre estats són reals al servei; aquí es poden provar amb dades de mostra.",
    statePending: "Pendent de confirmació",
    statePendingBody: "T'hem enviat un correu. Fins que no hi facis clic, no rebràs cap avís.",
    stateConfirmed: "Confirmada",
    stateConfirmedBody: "Ja hi ets. Reps els avisos a l'adreça que has confirmat.",
    stateError: "Error",
    stateErrorBody: "L'enllaç ha caducat o ja s'havia fet servir. Torna a demanar la subscripció.",
    stateUnsubscribed: "Baixa",
    stateUnsubscribedBody: "No rebràs més avisos. La baixa és immediata i no cal donar cap motiu.",
    serviceNote:
      "Aquesta versió usa un servei simulat: no s'envia cap correu ni es desa cap adreça.",
    noJs: "La subscripció necessita JavaScript per confirmar el correu. Sense JavaScript no es pot completar el doble opt-in.",
  },
  quiSom: {
    title: "Qui som",
    description:
      "Què és la Comissió de Comunicació de Vagues, qui en forma part i què fa exactament.",
    h1: "Qui som",
    lead: "Una comissió de sis estudiants. Ni sindicat ni organització política.",
    purposeTitle: "Propòsit",
    processTitle: "Procés",
    membersTitle: "Membres",
    mandateTitle: "Mandat i límits",
    mandate: [
      "6 membres, torn obert a l'alumnat del centre.",
      "No prenem partit sobre el fons de la vaga: publiquem el que diuen les organitzacions convocants.",
      "No gestionem permisos ni justificants: això és de la direcció.",
      "No recollim dades de menors ni publiquem imatges de persones.",
    ],
  },
  legal: {
    privacitatTitle: "Privacitat",
    privacitatDescription:
      "Quines dades tracta el web, amb quina base legal i com exercir els drets.",
    avisTitle: "Avís legal",
    avisDescription: "Titularitat del web, condicions d'ús i responsabilitat.",
    registreTitle: "Registre de canvis",
    registreDescription: "Historial de canvis del web i dels comunicats, amb data i motiu.",
    siteChangesTitle: "Canvis del web",
    draft: "Esborrany",
    draftNote:
      "Aquest text és un esborrany de treball. Ha de revisar-lo la comissió i, si cal, una persona amb formació jurídica, abans de publicar-lo com a definitiu.",
  },
  notFound: {
    title: "Pàgina no trobada",
    description: "La pàgina que busques no existeix o ha canviat d'adreça.",
    h1: "Aquesta pàgina no hi és",
    body: "Pot ser que l'enllaç estigui mal escrit o que la pàgina hagi canviat. El calendari és el lloc on tot és.",
    cta: "Ves al calendari",
  },
  banner: {
    label: "Urgent",
    body: "Vaga convocada en menys de 48 hores",
    cta: "Veure la convocatòria",
    close: "Tanca l'avís",
  },
  statusBar: {
    label: "Resum de l'estat",
    open: "Obre el detall",
  },
  footer: {
    emailLabel: "Escriu-nos",
    sections: "Seccions",
    legal: "Informació legal",
    registry: "Registre de canvis",
    lang: "Idioma",
    members: "Membres",
    project: "Projecte sense ànim de lucre, fet per alumnat.",
    pendingEmail: "Correu pendent de confirmar",
    top: "Torna a dalt",
  },
  print: {
    footer: "Document imprès des del web de la CCV. La versió vàlida és la publicada en línia.",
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
    switchTo: "Cambiar al catalán",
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
    subscribe: "Suscripción",
    current: "Página actual",
  },
  common: {
    status: "Estado",
    updated: "Actualizado",
    lastVerified: "Última verificación",
    source: "Fuente",
    readMore: "Lee el comunicado",
    downloadPdf: "Descarga el PDF",
    print: "Imprime",
    toTop: "Volver arriba",
    viewAll: "Verlo todo",
    external: "Enlace externo",
    pending: "Pendiente",
    pendingData: "Dato pendiente de confirmar por el centro",
    example: "DATOS DE EJEMPLO",
    exampleShort: "DATOS DE EJEMPLO — material de prueba",
    exampleBody:
      "Esta información es material de prueba. No corresponde a ninguna convocatoria real.",
    notTranslated: "Este contenido todavía no está traducido al castellano.",
    seeInCatalan: "Léelo en catalán",
    no: "No",
    yes: "Sí",
    of: "de",
  },
  status: {
    sense: "Sin convocatoria",
    convocada: "Convocada",
    urgent: "Urgente",
    enCurs: "En curso",
    pendent: "Pendiente de confirmar",
    finalitzada: "Finalizada",
    cancelada: "Cancelada",
  },
  home: {
    title: "Comisión de Comunicación de Huelgas",
    description:
      "Información verificada sobre las convocatorias de huelga estudiantil en el centro: fechas, procedimiento, comunicados y puntos de concentración.",
    heroLabel: "Estado de las convocatorias",
    countdownLabel: "Tiempo hasta la convocatoria",
    days: "días",
    day: "día",
    subtitle: "Información verificada sobre las convocatorias de huelga estudiantil en el centro.",
    heroLead:
      "Enlace informativo entre las organizaciones que convocan huelga y el alumnado del centro.",
    hours: "horas",
    hour: "hora",
    minutes: "minutos",
    minute: "minuto",
    countdownSentence: "Faltan {time}",
    inProgress: "La huelga está en curso",
    noStrike: "Ninguna huelga convocada",
    noStrikeBody:
      "Ahora mismo no hay ninguna convocatoria activa. La última actualización de esta página es del {date}.",
    noStrikeCta: "Recibe un aviso cuando la haya",
    endedAt: "Termina a las {time}",
    endedOn: "Terminó el {date}",
    cancelledOn: "Convocatoria cancelada",
    sourceNote: "Fuente: organizaciones convocantes",
    sourceNone: "Ninguna convocatoria activa. Fecha de comprobación al pie.",
    senseNote:
      "La fecha de comprobación está al pie del cartel. Si no hay ninguna convocatoria, esta página no inventa ninguna cuenta atrás.",
    dateLabelCall: "Fecha de la convocatoria",
    dateLabelCancelled: "Fecha cancelada",
    dateLabelEnds: "Termina",
    placeLabel: "Lugar",
    callToAction: "Calendario de huelgas",
    callToActionAlt: "Comunicados de prensa",
    indexSubscribeValue: "Un correo de aviso, con doble confirmación",
    indexTitle: "De un vistazo",
    indexNote: "Cinco accesos. El primero es el que cambia más a menudo.",
    index: {
      next: "Próxima convocatoria",
      lastRelease: "Último comunicado",
      mapPoint: "Punto de concentración",
      procedure: "Procedimiento en el centro",
      subscribe: "Recibir avisos por correo",
    },
    indexNone: "Sin fecha",
    indexProcedureValue: "Pendiente de confirmar",
    lastReleaseTitle: "Último comunicado",
    lastReleaseNote: "Numeración correlativa. Cada corrección queda registrada.",
    purpose:
      "Ejercer de enlace informativo para garantizar que todos los estudiantes dispongan de información clara, veraz y actualizada sobre las convocatorias de huelga estudiantil que puedan producirse durante el curso, así como de los procedimientos y requisitos establecidos por el centro para ejercer este derecho correctamente.",
    purposeProcess:
      "Cuando organizaciones como el Sindicat d'Estudiants convocan una huelga, la comisión se encarga de informar y comunicar a todo el alumnado sobre la huelga y los objetivos y causas que tiene.",
    purposeTitle: "Qué es la comisión",
    purposeProcessTitle: "Cómo trabaja",
    neutralityTitle: "Neutralidad",
    neutrality:
      "No somos un sindicato ni una organización política. No convocamos huelgas: informamos de las que convocan otras organizaciones, publicamos los comunicados del centro y mediamos con la dirección. No pedimos a nadie que se sume ni que no se sume.",
    subscribeTitle: "Suscripción",
    subscribeLead: "Un correo cuando haya una convocatoria o un comunicado nuevo.",
    subscribeRule: "Doble confirmación. Sin publicidad. Baja en un clic.",
  },
  release: {
    label: "Comunicado núm.",
    indexNote: "Numeración correlativa. Cada corrección queda registrada.",
    of: "de",
    date: "Fecha",
    signed: "Firma",
    subject: "Asunto",
  },
  legalPages: {
    h1Privacitat: "Privacidad",
    h1Avis: "Aviso legal",
    h1Registre: "Registro de cambios",
    placeholder:
      "Este apartado todavía no tiene texto definitivo. La comisión tiene que redactarlo y revisarlo antes de publicarlo; hasta entonces, esta página no forma parte del sitio público.",
  },
  calendari: {
    title: "Calendario de huelgas",
    description:
      "Registro cronológico de las convocatorias de huelga estudiantil en el centro, con fecha, convocante, causas y comunicado asociado.",
    lead: "Registro cronológico. Cada fila es una convocatoria con su fuente.",
    next: "Próxima convocatoria",
    noNext: "Ninguna convocatoria programada",
    filters: "Filtro",
    filterUpcoming: "Próximas",
    filterPast: "Pasadas",
    filterAll: "Todas",
    emptyFilter: "Ninguna convocatoria en este filtro.",
    filtersLabel: "Filtra las convocatorias",
    empty: "No hay convocatorias en este filtro.",
    noJs: "El filtro necesita JavaScript. Se muestra el registro completo, que es toda la información de la página.",
    causes: "Causas",
    point: "Punto de concentración",
    release: "Comunicado",
    noRelease: "Sin comunicado",
    anchorHint: "Enlace directo a esta convocatoria",
    count: "convocatorias",
    procedure: "Procedimiento para ejercer el derecho",
    procedureNote:
      "Los requisitos del centro están pendientes de confirmar. Hasta que lo estén, este bloque no publica plazos.",
  },
  comunicats: {
    title: "Comunicados de prensa",
    description:
      "Comunicados oficiales de la comisión, numerados correlativamente y con el registro de cambios visible.",
    lead: "Índice oficial. El número es la referencia: cambia el texto, no el número.",
    number: "Núm.",
    date: "Fecha",
    subject: "Asunto",
    changes: "Registro de cambios",
    changesNote:
      "Ningún comunicado se edita en silencio. Cada versión queda aquí con la fecha y el motivo.",
    version: "Versión",
    noChanges: "Primera versión publicada. Sin correcciones.",
    pdf: "PDF",
    pdfPending: "El PDF se genera al imprimir",
    back: "Vuelve al índice",
    printHint: "Al imprimir se obtiene un A4 con el número, la fecha y la dirección del documento.",
    empty: "Todavía no hay ningún comunicado publicado.",
  },
  mapa: {
    title: "Puntos de concentración",
    description:
      "Mapa de los puntos de concentración de las convocatorias, con la misma información en formato lista.",
    lead: "El mapa y la lista dicen lo mismo. Si el mapa no carga, la lista es completa.",
    listTitle: "Lista de puntos",
    mapTitle: "Mapa",
    tilesOffline:
      "Las teselas del mapa no han llegado. Los puntos y la lista de abajo son la información completa.",
    fallbackTitle: "El mapa todavía no ha cargado",
    fallbackBody:
      "Puede que no haya conexión o que el navegador bloquee el mapa. Los puntos son estos, y la lista de abajo es la misma información completa.",
    mapLabel: "Mapa de los puntos de concentración",
    point: "Punto",
    address: "Dirección",
    forStrike: "Para la convocatoria",
    directions: "Abre en OpenStreetMap",
    empty: "No hay puntos de concentración publicados.",
    pendingCoords: "Coordenadas pendientes de confirmar",
    tilesNote:
      "Mapa: datos de OpenStreetMap, licencia ODbL. Las teselas se muestran en escala de grises.",
    jsNote: "El mapa solo se carga en esta página.",
  },
  xat: {
    title: "Chat con IA",
    description:
      "Asistente automático que responde solo con la información publicada en este sitio.",
    h1: "Chat con IA",
    transparencyTitle: "Asistente automático (IA), no es una persona",
    lead: "Pregunta solo por lo que ya está publicado: fechas, comunicados, puntos de concentración y procedimiento.",
    transparency:
      "Responde con un modelo de lenguaje a partir de la información publicada en este sitio. No es un canal oficial, no tramita nada y no da consejo legal. Si la respuesta no está aquí, lo dice.",
    footNote:
      "El chat no sustituye el comunicado. Si una respuesta y el comunicado publicado no coinciden, manda el comunicado.",
    scopeTitle: "Qué puede responder",
    scope: [
      "Fechas y horarios de las convocatorias publicadas.",
      "Qué dice cada comunicado y dónde está el PDF.",
      "Procedimiento y requisitos tal como los publica el centro.",
      "Puntos de concentración y cómo llegar.",
    ],
    outOfScope: "No responde sobre política, consejo legal ni opiniones.",
    simulated: "Modo simulado",
    noJs: "El chat necesita JavaScript. Sin JavaScript no puede responder: las preguntas frecuentes y el comunicado siguen siendo la fuente.",
    simulatedNote:
      "Las respuestas son guiones locales de prueba. Todavía no hay ningún modelo conectado.",
    labelYou: "Tú",
    labelIa: "IA",
    inputLabel: "Escribe tu pregunta",
    placeholder: "¿Cuándo es la próxima huelga?",
    send: "Envía",
    suggestionsLabel: "Preguntas frecuentes",
    suggestions: [
      "¿Cuándo es la próxima huelga?",
      "¿Cuál es el procedimiento para hacer huelga?",
      "¿Dónde es el punto de concentración?",
      "¿Cuál es el último comunicado?",
    ],
    empty: "Todavía no has hecho ninguna pregunta.",
    logLabel: "Conversación",
    disclaimer: "No escribas datos personales: la conversación no se guarda en esta versión.",
    guardrails: {
      political:
        "Esta pregunta pide una opinión política y no puedo responderla. Puedo decirte qué dice la convocatoria, quién la convoca y qué comunicados hay publicados.",
      legal:
        "No puedo dar asesoramiento legal. El procedimiento y los requisitos que publica el centro están en la página del calendario; para un caso concreto, pregunta a la dirección o a una persona adulta de confianza.",
      unknown:
        "Eso no lo tengo publicado en el sitio. No me lo invento: consulta el calendario o los comunicados, o escríbenos por correo.",
      empty: "Escribe una pregunta sobre las convocatorias, los comunicados o el procedimiento.",
    },
  },
  contacte: {
    title: "Contacto",
    description: "Correo de la comisión y formulario de contacto. No recogemos datos de menores.",
    lead: "Para información que no está en el sitio, o para corregir un dato.",
    emailTitle: "Correo",
    emailNote: "Buzón genérico de la comisión. Lo leen las seis personas.",
    emailPendingNote:
      "El buzón genérico debe estar creado y verificado por la comisión antes de publicarlo.",
    formTitle: "Formulario",
    formNote:
      "En esta versión el formulario no envía nada: sirve para validar el diseño y la accesibilidad.",
    noJs: "El formulario necesita JavaScript para validar y preparar el mensaje. Sin JavaScript, escribe al buzón de contacto que tienes al lado.",
    name: "Nombre",
    nameHint: "Con el nombre y la inicial del apellido basta.",
    email: "Correo electrónico",
    emailHint: "Solo para responderte.",
    course: "Curso",
    courseHint: "ESO o Bachillerato",
    courseError: "Indica el curso: ESO o Bachillerato.",
    message: "Mensaje",
    messageHint: "Sin datos personales de menores.",
    consent: "He leído el aviso de privacidad y acepto que se trate mi mensaje.",
    consentError: "Hay que aceptar el aviso de privacidad para enviar el mensaje.",
    submit: "Enviar",
    sending: "Enviando…",
    sent: "Mensaje preparado. Esta versión de prueba no lo ha enviado a ninguna parte.",
    required: "Campo obligatorio",
    errorSummary: "Hay {n} campos que revisar.",
    members: "Quién está",
    membersNote:
      "Nombre e inicial del apellido. Sin cargos ni fotografías: la comisión es un turno de trabajo, no una jerarquía.",
    membersHidden:
      "La lista de miembros no se publica hasta que todas las personas hayan autorizado su aparición.",
  },
  subscripcio: {
    title: "Suscripción",
    description:
      "Aviso por correo cuando haya una convocatoria o un comunicado nuevo. Doble confirmación.",
    lead: "Un correo cuando haya algo que decir. Nada más.",
    whatTitle: "Qué recibirás",
    what: [
      "Un aviso cuando se convoque una huelga y cuando salga un comunicado.",
      "El mismo texto que se publica en el sitio: sin resumen ni interpretación.",
      "Ningún boletín, ninguna publicidad y ningún dato compartido con terceros.",
    ],
    frequencyPending:
      "La frecuencia real dependerá de las convocatorias: no la fijamos por adelantado.",
    consentTitle: "Consentimiento",
    consent:
      "Al suscribirte das el consentimiento para recibir estos avisos. Puedes darte de baja desde cualquier correo, sin explicaciones.",
    minorsTitle: "Si tienes menos de 14 años",
    minors:
      "En el Estado español hay que tener 14 años para consentir el tratamiento de tus datos. Si tienes menos, tiene que autorizarlo tu padre, madre o tutor legal.",
    minorsPending: "Texto legal pendiente de revisión por parte de la comisión antes de publicar.",
    email: "Tu correo",
    emailHint: "Solo para enviarte el enlace de confirmación.",
    consentCheck: "Quiero recibir los avisos de la CCV y he leído el aviso de privacidad.",
    consentCheckError: "Hay que marcar la casilla para continuar.",
    submit: "Quiero suscribirme",
    statesTitle: "Estados de la suscripción",
    statesNote:
      "Estos cuatro estados son reales en el servicio; aquí se pueden probar con datos de muestra.",
    statePending: "Pendiente de confirmación",
    statePendingBody:
      "Te hemos enviado un correo. Hasta que no hagas clic, no recibirás ningún aviso.",
    stateConfirmed: "Confirmada",
    stateConfirmedBody: "Ya estás dentro. Recibes los avisos en la dirección que has confirmado.",
    stateError: "Error",
    stateErrorBody: "El enlace ha caducado o ya se había usado. Vuelve a pedir la suscripción.",
    stateUnsubscribed: "Baja",
    stateUnsubscribedBody:
      "No recibirás más avisos. La baja es inmediata y no hace falta dar ningún motivo.",
    serviceNote:
      "Esta versión usa un servicio simulado: no se envía ningún correo ni se guarda ninguna dirección.",
    noJs: "La suscripción necesita JavaScript para confirmar el correo. Sin JavaScript no se puede completar el doble opt-in.",
  },
  quiSom: {
    title: "Quiénes somos",
    description:
      "Qué es la Comisión de Comunicación de Huelgas, quién forma parte y qué hace exactamente.",
    h1: "Quiénes somos",
    lead: "Una comisión de seis estudiantes. Ni sindicato ni organización política.",
    purposeTitle: "Propósito",
    processTitle: "Proceso",
    membersTitle: "Miembros",
    mandateTitle: "Mandato y límites",
    mandate: [
      "6 miembros, turno abierto al alumnado del centro.",
      "No tomamos partido sobre el fondo de la huelga: publicamos lo que dicen las organizaciones convocantes.",
      "No gestionamos permisos ni justificantes: eso es de la dirección.",
      "No recogemos datos de menores ni publicamos imágenes de personas.",
    ],
  },
  legal: {
    privacitatTitle: "Privacidad",
    privacitatDescription:
      "Qué datos trata el sitio, con qué base legal y cómo ejercer los derechos.",
    avisTitle: "Aviso legal",
    avisDescription: "Titularidad del sitio, condiciones de uso y responsabilidad.",
    registreTitle: "Registro de cambios",
    registreDescription: "Historial de cambios del sitio y de los comunicados, con fecha y motivo.",
    siteChangesTitle: "Cambios del sitio",
    draft: "Borrador",
    draftNote:
      "Este texto es un borrador de trabajo. Debe revisarlo la comisión y, si hace falta, una persona con formación jurídica, antes de publicarlo como definitivo.",
  },
  notFound: {
    title: "Página no encontrada",
    description: "La página que buscas no existe o ha cambiado de dirección.",
    h1: "Esta página no está",
    body: "Puede que el enlace esté mal escrito o que la página haya cambiado. El calendario es el sitio donde todo está.",
    cta: "Ve al calendario",
  },
  banner: {
    label: "Urgente",
    body: "Huelga convocada en menos de 48 horas",
    cta: "Ver la convocatoria",
    close: "Cierra el aviso",
  },
  statusBar: {
    label: "Resumen del estado",
    open: "Abre el detalle",
  },
  footer: {
    emailLabel: "Escríbenos",
    sections: "Secciones",
    legal: "Información legal",
    registry: "Registro de cambios",
    lang: "Idioma",
    members: "Miembros",
    project: "Proyecto sin ánimo de lucro, hecho por alumnado.",
    pendingEmail: "Correo pendiente de confirmar",
    top: "Volver arriba",
  },
  print: {
    footer:
      "Documento impreso desde el sitio de la CCV. La versión válida es la publicada en línea.",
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
};

export const DICTS: Record<Lang, Dict> = { ca, es };

export function t(lang: Lang): Dict {
  return DICTS[lang];
}

/**
 * Tabla de rutas: cada clave tiene su segmento en cada idioma.
 * Un segmento vacío es la portada. La barra final la pone `pathFor`.
 */
export const ROUTES = {
  home: { ca: "", es: "" },
  calendari: { ca: "calendari", es: "calendario" },
  comunicats: { ca: "comunicats", es: "comunicados" },
  mapa: { ca: "mapa", es: "mapa" },
  xat: { ca: "xat", es: "chat" },
  contacte: { ca: "contacte", es: "contacto" },
  subscripcio: { ca: "subscripcio", es: "suscripcion" },
  quiSom: { ca: "qui-som", es: "quienes-somos" },
  privacitat: { ca: "privacitat", es: "privacidad" },
  avisLegal: { ca: "avis-legal", es: "aviso-legal" },
  registre: { ca: "registre-de-canvis", es: "registro-de-cambios" },
  especimen: { ca: "_sistema", es: "_sistema" },
} as const satisfies Record<string, Record<Lang, string>>;

export type RouteKey = keyof typeof ROUTES;

/**
 * Prefijo del despliegue. En local y en CI es la raíz; en GitHub Pages el
 * sitio vive en un subdirectorio (`/Web_comite/`), y sin este prefijo todos
 * los enlaces del HTML apuntaban a `usuario.github.io/ca/` (404).
 *
 * Se lee de `base` de Astro, que a su vez sale de `BASE_PATH` en el workflow
 * de Pages. Forma siempre: `/` o `/algo/`.
 */
const BASE_PREFIX = import.meta.env.BASE_URL.replace(/\/+$/, "");

/** Devuelve "/ca/calendari/" etc. Siempre con barra final. */
export function pathFor(lang: Lang, key: RouteKey): string {
  const seg: string = ROUTES[key][lang];
  return seg ? `${BASE_PREFIX}/${lang}/${seg}/` : `${BASE_PREFIX}/${lang}/`;
}

export function otherLang(lang: Lang): Lang {
  return lang === "ca" ? "es" : "ca";
}

/** hreflang completo para <link rel="alternate">. */
export function alternates(key: RouteKey) {
  return LANGS.map((l) => ({ lang: l, href: pathFor(l, key) }));
}

/** Entradas de navegación, en el orden en que aparecen (numeradas 01–06). */
export const NAV_KEYS = ["calendari", "comunicats", "mapa", "xat", "contacte"] as const;

export const LEGAL_KEYS = ["quiSom", "privacitat", "avisLegal", "registre"] as const;
