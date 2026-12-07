/**
 * i18n completo ca/es.
 *
 * Reglas:
 * - `ca` es la fuente; `es` debe tener la MISMA forma. El tipo `UI` se
 *   deriva de `ca` y se exige a `es`, así que olvidar una cadena es un
 *   error de TypeScript, no un bug en producción.
 * - Aquí solo van cadenas de interfaz. El contenido editorial vive en
 *   Content Collections (con su propio esquema de idioma y fallback).
 * - Voz: informar, no captar. Nada de imperativos tipo «uneix-te»,
 *   «lluita», «no faltis».
 */
import type { Section } from "../design/routes";

export const languages = ["ca", "es"] as const;
export type Lang = (typeof languages)[number];
export const defaultLang = "ca";

/* ── Diccionario catalán (fuente) ───────────────────────────────────── */
const ca = {
  skipToContent: "Salta al contingut",
  siteName: "Comissió de Comunicació de Vagues",
  siteShort: "CCV",
  siteTagline: "Enllaç informatiu entre les entitats convocants i l'alumnat",

  nav: {
    home: "Inici",
    calendar: "Calendari",
    releases: "Comunicats",
    map: "Mapa",
    chat: "Xat",
    contact: "Contacte",
    subscribe: "Subscripció",
    who: "Qui som",
    privacy: "Privacitat",
    legal: "Avís legal",
    changelog: "Registre de canvis",
  } satisfies Record<Section | "who" | "privacy" | "legal" | "changelog", string>,

  common: {
    externalLink: "Enllaç extern",
    download: "Descarrega",
    openMenu: "Obre el menú",
    closeMenu: "Tanca el menú",
    permalink: "Enllaç permanent",
    languageSwitch: "Llengua",
    lastUpdated: "Darrera actualització",
    updated: "Actualitzat",
    published: "Publicat",
    home: "Inici",
    readMore: "Llegeix el comunicat",
    all: "Tots",
    upcoming: "Properes",
    past: "Passades",
    filter: "Filtra les convocatòries",
    loading: "Carregant",
    close: "Tanca",
    exampleBadge: "Dades d'exemple",
    exampleNotice:
      "Aquesta pàgina conté dades de mostra, no informació real de cap convocatòria. Serveix per validar el disseny.",
    pending: "Pendent",
    pendingField: "Pendent de confirmar pel centre",
    translationMissing:
      "Aquest contingut encara no està traduït al castellà. Mostrem la versió en català.",
    strikeStates: {
      convocada: "Convocada",
      pendent: "Pendent de confirmar",
      urgent: "Urgent · <48 h",
      en_curs: "En curs",
      finalitzada: "Finalitzada",
      cancelada: "Cancel·lada",
    } satisfies Record<string, string>,
    strikeShort: {
      convocada: "Convocada",
      pendent: "Pendent",
      urgent: "Urgent",
      en_curs: "En curs",
      finalitzada: "Finalitzada",
      cancelada: "Cancel·lada",
    } satisfies Record<string, string>,
  },

  urgency: {
    /* El banner no persuadeix: diu què passa i quan. */
    label: "Avís de convocatòria",
    lead: "Vaga convocada en menys de 48 hores",
    detail: "Informació de la convocatòria",
    action: "Veure els detalls",
    dismiss: "Amaga l'avís d'aquesta sessió",
  },

  hero: {
    /** Texto accesible del cartel; se recalcula cada minuto en la isla. */
    days: (n: number) => (n === 1 ? "Queda 1 dia" : `Falten ${n} dies`),
    inHours: (n: number) => (n === 1 ? "Queda 1 hora" : `Falten ${n} hores`),
    daysHours: (d: number, h: number) =>
      `Falten ${d} ${d === 1 ? "dia" : "dies"} i ${h} ${h === 1 ? "hora" : "hores"}`,
    underway: "La vaga és en curs avui",
    finished: "La vaga ha finalitzat",
    cancelled: "La convocatòria s'ha cancel·lat",
    none: "Cap vaga convocada",
    noneDetail:
      "Ara mateix no hi ha cap convocatòria publicada. Quan n'hi hagi, apareixerà aquí amb la data i el procediment.",
    pending: "Convocatòria pendent de confirmar",
    pendingDetail:
      "Hi ha un anunci d'aturada, però el centre encara no n'ha confirmat els termes.",
    starts: "Comença",
    ends: "Acaba",
    concentration: "Concentració",
    hours: "Hora",
    date: "Data",
    cta: "Veure el comunicat",
    ctaPending: "Veure l'estat de la convocatòria",
    subscribeCta: "Rebre avisos per correu",
    countSr: (label: string) => `Compte enrere: ${label}`,
  },

  home: {
    /* Sumario 01–05: filas, no tarjetas. */
    summaryLabel: "Accés ràpid",
    rows: {
      calendar: { title: "Calendari de vagues", hint: "Propera data" },
      releases: { title: "Comunicats de premsa", hint: "Darrer número" },
      map: { title: "Punts de concentració", hint: "Punt principal" },
      chat: { title: "Xat informatiu", hint: "Preguntes freqüents" },
      contact: { title: "Contacte", hint: "Com escriure'ns", value: "Xat i correu" },
    },
    lastRelease: "Últim comunicat",
    purposeTitle: "Per a què existeix aquesta comissió",
    purposeProcessTitle: "Com treballem",
    neutralityTitle: "Què som i què no som",
    neutrality: [
      "Som una comissió d'alumnat. No som un sindicat ni una organització política.",
      "No convoquem vagues: informem de les que convoquen les entitats i de com exercir el dret segons el centre.",
      "No demanem el vot de ningú ni valorem si una vaga és bona o dolenta: publiquem dades i procediments.",
      "Quan cal, fem de mediació amb la direcció del centre perquè la informació arribi per escrit.",
    ],
    subscribeTitle: "Avisos per correu",
    subscribeLead: "Un correu quan hi hagi una convocatòria nova o un canvi al procediment.",
    dataNoticeShort: "Aquesta web funciona ara amb dades d'exemple.",
    metaDescription:
      "Informació clara, veraç i actualitzada de les convocatòries de vaga estudiantil i del procediment del centre per exercir aquest dret.",
  },

  calendar: {
    meta: "Cronologia de les convocatòries del curs amb l'estat de cadascuna i enllaç directe.",
    title: "Calendari de vagues",
    lead: "Cronologia de les convocatòries del curs, amb l'estat de cadascuna. Cada entrada té un enllaç propi per compartir.",
    next: "Propera convocatòria",
    none: "No hi ha cap convocatòria propera.",
    convocant: "Convoca",
    point: "Concentració",
    release: "Comunicat",
    causes: "Causes comunicades",
    requirementsPending: "Requisits del centre pendents de confirmar.",
    emptyUpcoming: "Cap convocatòria propera amb els filtres actuals.",
    emptyPast: "Cap convocatòria passada amb els filtres actuals.",
    share: "Enllaç directe a aquesta convocatòria",
  },

  releases: {
    meta: "Comunicats numerats correlativament, amb registre de canvis visible i versió PDF.",
    title: "Comunicats de premsa",
    lead: "Numeració correlativa i registre de canvis visible. Un comunicat no s'edita mai en silenci: cada canvi queda anotat amb la seva data.",
    number: "Comunicat",
    changesTitle: "Registre de canvis",
    changesLead: "Tots els canvis publicats, del més recent al més antic.",
    downloadPdf: "Descarregar PDF",
    printHint: "S'obre el diàleg d'impressió: tria «Desa com a PDF».",
    signed: "Signa",
    associatedStrike: "Convocatòria associada",
    index: "Tots els comunicats",
    empty: "Encara no hi ha cap comunicat publicat.",
  },

  map: {
    meta: "Mapa i llista dels punts de concentració comunicats per les entitats convocants.",
    title: "Punts de concentració",
    lead: "Llocs comunicats per les entitats convocants. El mapa i la llista mostren el mateix; la llista funciona sense JavaScript.",
    listTitle: "Llista de punts",
    point: "Punt",
    openMap: "Obre el mapa",
    attribution:
      "Dades del mapa: col·laboradors d'OpenStreetMap. El mapa només es carrega en aquesta pàgina.",
    noPoints: "Ara mateix no hi ha cap punt de concentració comunicat.",
    loadingMap: "Carregant el mapa…",
    fallbackNote:
      "Sense JavaScript, la llista de sota conté tots els punts amb les seves coordenades.",
    tiles: "Tessel·les",
  },

  chat: {
    meta: "Assistent automàtic que respon només amb la informació publicada en aquest web.",
    title: "Xat informatiu",
    lead: "Respon preguntes sobre el que hi ha publicat en aquesta web: dates, procediment, punts de concentració i com contactar.",
    transparency:
      "Assistent automàtic (IA), no és una persona. Respon només amb informació publicada en aquest web i pot equivocar-se: verifica sempre la data i el comunicat.",
    scope: "No dona consell jurídic ni opina sobre política.",
    simulated: "Mode simulat",
    simulatedDetail: "Les respostes es generen localment amb dades d'exemple. Encara no hi ha cap servei connectat.",
    you: "Tu",
    ai: "IA",
    inputLabel: "Escriu la teva pregunta",
    placeholder: "Per exemple: quan és la propera vaga?",
    send: "Envia",
    suggestionsTitle: "Preguntes freqüents",
    suggestions: [
      "Quan és la propera vaga?",
      "Com puc exercir el dret de vaga al centre?",
      "On és la concentració?",
      "Com us puc contactar?",
    ],
    disclaimer: "No és una persona i no dona consells legals.",
    answers: {
      greeting:
        "Hola. Soc l'assistent automàtic de la CCV. Puc explicar-te el que hi ha publicat en aquest web sobre convocatòries i procediment.",
      noStrike:
        "Ara mateix no hi ha cap convocatòria publicada. Quan n'hi hagi, la trobaràs a l'inici i al calendari.",
      nextStrike:
        "La propera convocatòria és el {date}. La concentració prevista és a {place}.",
      procedure:
        "El procediment del centre encara està pendent de confirmació escrita per part de la direcció. Quan el tinguem, el publicarem al comunicat 03 amb el canvi registrat.",
      procedurePublished:
        "El procediment del centre està publicat al comunicat 03. El pots llegir i descarregar en PDF.",
      map: "Els punts de concentració són al mapa. La llista també funciona sense JavaScript.",
      contact:
        "Pots escriure'ns des de la pàgina de contacte. L'email genèric es publica al peu de pàgina quan està actiu.",
      subscription:
        "Et pots subscriure per rebre un avís per correu quan hi hagi una convocatòria nova. Cal confirmar l'adreça des del correu que rebràs.",
      refusalPolitical:
        "No puc opinar sobre política ni sobre si una vaga és bona o dolenta. La comissió informa, no persuadeix: et puc dir què hi ha publicat i on consultar-ho.",
      refusalLegal:
        "No puc donar consell jurídic. El procediment oficial és el que estableix el centre; si el tens per escrit, el publiquem.",
      refusalOther:
        "Només puc respondre sobre el contingut publicat en aquest web: convocatòries, procediment, punts de concentració i contacte.",
      fallback:
        "No tinc aquesta informació publicada. Ho pots consultar al calendari, als comunicats o escriure'ns des de contacte.",
    },
  },

  contact: {
    meta: "Formulari i correu genèric de la comissió per a dubtes sobre la informació publicada.",
    title: "Contacte",
    lead: "Escriu-nos per a dubtes sobre la informació publicada. No gestionem baixes ni altes de cap entitat.",
    formTitle: "Formulari",
    name: "Nom i cognom",
    nameHint: "Com vulguis que et responguem.",
    email: "Correu electrònic",
    emailHint: "Només per respondre't. No es publica.",
    course: "Curs i grup",
    courseHint: "Opcional. Ajuda a situar la consulta.",
    message: "Missatge",
    messageHint: "Explica el dubte de la manera més concreta possible.",
    consent:
      "He llegit la informació sobre el tractament de les meves dades i accepto que es facin servir per respondre aquest missatge.",
    consentLink: "Política de privacitat",
    submit: "Enviar el missatge",
    sending: "Enviant…",
    sent: "Missatge preparat. Aquesta demostració no l'ha enviat enlloc: encara no hi ha servei connectat.",
    errorSummary: "Revisa els camps marcats abans d'enviar.",
    required: "Obligatori",
    directTitle: "Correu directe",
    directLead:
      "Si el formulari et va malament, pots escriure directament a l'adreça genèrica de la comissió.",
    emailPending:
      "L'adreça genèrica de la comissió encara no està publicada. És una dada pendent.",
    responseTime: "No podem garantir un temps de resposta: som sis estudiants i ho fem fora de l'horari de classe.",
    privacyNote: "No publiquem noms de persones que escriuen, ni el contingut dels missatges.",
  },

  subscribe: {
    meta: "Avís per correu quan hi hagi una convocatòria nova. Doble confirmació i baixa en un clic.",
    title: "Subscripció",
    lead: "Un avís per correu quan hi hagi una convocatòria nova o un canvi al procediment. No enviem res més.",
    what: "Què rebràs",
    whatItems: [
      "Un correu quan es publiqui una convocatòria nova.",
      "Un correu quan canviï el procediment del centre.",
      "Res més: ni butlletins, ni publicitat, ni peticions de vot.",
    ],
    consentLabel: "Correu electrònic",
    consent:
      "Accepto rebre avisos de la CCV per correu i he llegit com es tracten les meves dades.",
    consentLink: "Política de privacitat",
    ageNotice:
      "Si tens menys de 14 anys, necessitem l'autorització d'un pare, mare o tutor legal.",
    agePending: "El text legal d'aquest avís està pendent de revisió.",
    submit: "Vull rebre avisos",
    states: {
      idle: "",
      sending: "Enviant la sol·licitud…",
      pending: "Sol·licitud rebuda. Comprova el correu i confirma l'adreça per activar els avisos.",
      confirmed: "Adreça confirmada. Rebràs un avís quan hi hagi una convocatòria nova.",
      error: "No s'ha pogut completar la sol·licitud. Torna-ho a provar més tard.",
      unsubscribed: "T'has donat de baixa. No rebràs més avisos.",
    },
    demoNotice:
      "Aquest formulari és una demostració: no envia cap correu ni desa cap dada.",
    frequencyNote: "No hi ha periodicitat fixa: només quan hi ha contingut nou.",
    unsubNote: "Cada correu portarà un enllaç per donar-te de baixa en un clic.",
  },

  who: {
    meta: "Qui forma la comissió, com es publica el nom dels membres i per quin motiu.",
    title: "Qui som",
    lead: "Una comissió de sis estudiants de l'institut. Ni sindicat ni organització política: un enllaç informatiu.",
    purposeTitle: "El nostre propòsit",
    membersTitle: "Membres",
    membersHidden:
      "La llista de membres no es publica mentre no tinguem l'autorització de totes les persones que hi apareixerien.",
    membersHiddenNote:
      "És una decisió de privacitat, no un error: a la web no surt cap nom d'alumnat sense permís.",
    membersPending:
      "Algunes persones de la comissió encara no han autoritzat la publicació del seu nom.",
    membersNote:
      "Format: nom i inicial del cognom, curs. No publiquem cognoms complets ni fotos.",
    contactCta: "Escriure a la comissió",
  },

  privacy: {
    meta: "Qué datos tratamos, con qué base legal, cuánto tiempo y qué no hacemos nunca.",
    title: "Privacitat",
    lead: "Què fem amb les dades que ens arriben i què no fem.",
    pendingBanner:
      "Aquest text està pendent de revisió legal. Explica el funcionament previst, no és assessorament jurídic.",
    sections: {
      who: {
        title: "Qui tracta les dades",
        body: "La Comissió de Comunicació de Vagues d'aquest institut, formada per sis estudiants, és la responsable del tractament.",
      },
      what: {
        title: "Quines dades tractem i per a què",
        body: "Només les que ens dones: el correu per als avisos i, si escrius pel formulari, el nom, el correu i el missatge. Serveixen per respondre o per enviar avisos; res més.",
      },
      basis: {
        title: "Amb quina base legal",
        body: "El teu consentiment explícit, que pots retirar quan vulguis. Per als avisos per correu, la subscripció és de doble confirmació: no rebrem cap dada útil fins que confirmis l'adreça.",
      },
      minors: {
        title: "Menors de 14 anys",
        body: "Si tens menys de 14 anys, necessitem l'autorització d'un pare, mare o tutor legal. El redactat definitiu d'aquest apartat està pendent de revisió.",
      },
      keep: {
        title: "Quant de temps",
        body: "Els missatges es conserven el temps necessari per respondre i, com a màxim, un curs escolar. Les subscripcions, fins que et donis de baixa.",
      },
      rights: {
        title: "Els teus drets",
        body: "Pots demanar accés, rectificació, supressió i portabilitat, i retirar el consentiment escrivint a l'adreça de contacte. També pots reclamar davant l'autoritat de protecció de dades de Catalunya.",
      },
      noAnalytics: {
        title: "Què no fem",
        body: "No fem servir Google Analytics ni ferramentes de seguiment de tercers, no publiquem noms d'alumnat sense autorització i no venem ni cedim dades a ningú.",
      },
      cookies: {
        title: "Galetes",
        body: "No fem servir galetes de seguiment. Si més endavant n'hi hagués cap de necessària, es diria aquí.",
      },
    },
  },

  legal: {
    meta: "Titularidad, naturaleza del sitio, contenidos y normativa aplicable.",
    title: "Avís legal",
    lead: "Qui publica aquest web, amb quina finalitat i amb quins límits.",
    pendingBanner:
      "Text pendent de revisió legal. Descriu la situació prevista del projecte.",
    sections: {
      owner: {
        title: "Titularitat",
        body: "Aquest web el manté la Comissió de Comunicació de Vagues d'un institut de secundària de Barcelona. No té ànim de lucre ni activitat comercial.",
      },
      nature: {
        title: "Naturalesa",
        body: "És un web informatiu. La comissió no convoca vagues, no representa cap entitat i no recapta fons.",
      },
      content: {
        title: "Continguts i responsabilitat",
        body: "Publiquem la informació que ens fan arribar les entitats convocants i el centre, amb la data d'actualització. Si hi ha un error, es corregeix amb el canvi registrat al comunicat.",
      },
      ip: {
        title: "Propietat intel·lectual",
        body: "Els textos de la comissió es poden reproduir citant-ne la font. El mapa fa servir dades d'OpenStreetMap amb la seva atribució.",
      },
      links: {
        title: "Enllaços externs",
        body: "Els enllaços a webs d'altres entitats no impliquen cap adhesió: són informació per contrastar.",
      },
      law: {
        title: "Normativa aplicable",
        body: "Legislació espanyola i normativa europea aplicable, inclòs el Reglament (UE) 2024/1689 pel que fa a la transparència del xat automatitzat.",
      },
    },
  },

  changelog: {
    meta: "Tot el que s'ha publicat o modificat, amb data i número de comunicat.",
    title: "Registre de canvis",
    lead: "Tot el que s'ha publicat o modificat, amb data. Un comunicat mai no es modifica sense deixar constància.",
    releasesTitle: "Comunicats",
    siteTitle: "Canvis del web",
    empty: "Encara no hi ha canvis registrats.",
    siteNote:
      "Els canvis d'aquesta llista són els del contingut publicat; els canvis del sistema de disseny s'anoten a DESIGN.md.",
  },

  notFound: {
    meta: "La pàgina que busques no existeix.",
    title: "Aquesta pàgina no existeix",
    lead: "Potser l'enllaç ha canviat de nom o la convocatòria ja no és vigent. Des d'aquí pots tornar a l'inici o mirar el calendari.",
    home: "Tornar a l'inici",
    calendar: "Veure el calendari",
  },

  footer: {
    contactTitle: "Contacte",
    sectionsTitle: "Seccions",
    legalTitle: "Informació legal",
    membersTitle: "Comissió",
    langTitle: "Llengua",
    exampleNote:
      "Lloc de demostració amb dades d'exemple. No conté informació real de cap convocatòria.",
    builtNote:
      "Web estàtica, sense servidor propi. Contingut mantingut per la comissió.",
  },

  languageName: { ca: "Català", es: "Castellà" },
} as const;

/* ── Diccionario castellano (misma forma, exigida por el tipo) ──────── */

/** Ensancha los literales de `ca` a string, conservando firmas de funciones
 *  y la forma anidada. Así `es` debe tener las MISMAS claves, pero puede
 *  tener otro texto. */
type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => R
    : { [K in keyof T]: Widen<T[K]> };
export type Dict = Widen<typeof ca>;

export const ui: Record<"ca" | "es", Dict> = {
  ca,
  es: {
    skipToContent: "Salta al contenido",
    siteName: "Comisión de Comunicación de Huelgas",
    siteShort: "CCV",
    siteTagline: "Enlace informativo entre las entidades convocantes y el alumnado",
    nav: {
      home: "Inicio",
      calendar: "Calendario",
      releases: "Comunicados",
      map: "Mapa",
      chat: "Chat",
      contact: "Contacto",
      subscribe: "Suscripción",
      who: "Quiénes somos",
      privacy: "Privacidad",
      legal: "Aviso legal",
      changelog: "Registro de cambios",
    },
    common: {
      externalLink: "Enlace externo",
      download: "Descargar",
      openMenu: "Abrir el menú",
      closeMenu: "Cerrar el menú",
      permalink: "Enlace permanente",
      languageSwitch: "Idioma",
      lastUpdated: "Última actualización",
      updated: "Actualizado",
      published: "Publicado",
      home: "Inicio",
      readMore: "Leer el comunicado",
      all: "Todos",
      upcoming: "Próximas",
      past: "Pasadas",
      filter: "Filtra las convocatorias",
      loading: "Cargando",
      close: "Cerrar",
      exampleBadge: "Datos de ejemplo",
      exampleNotice:
        "Esta página contiene datos de muestra, no información real de ninguna convocatoria. Sirve para validar el diseño.",
      pending: "Pendiente",
      pendingField: "Pendiente de confirmar por el centro",
      translationMissing:
        "Este contenido todavía no está traducido al castellano. Mostramos la versión en catalán.",
      strikeStates: {
        convocada: "Convocada",
        pendent: "Pendiente de confirmar",
        urgent: "Urgente · <48 h",
        en_curs: "En curso",
        finalitzada: "Finalizada",
        cancelada: "Cancelada",
      },
      strikeShort: {
        convocada: "Convocada",
        pendent: "Pendiente",
        urgent: "Urgente",
        en_curs: "En curso",
        finalitzada: "Finalizada",
        cancelada: "Cancelada",
      },
    },
    urgency: {
      label: "Aviso de convocatoria",
      lead: "Huelga convocada en menos de 48 horas",
      detail: "Información de la convocatoria",
      action: "Ver los detalles",
      dismiss: "Ocultar el aviso en esta sesión",
    },
    hero: {
      days: (n: number) => (n === 1 ? "Queda 1 día" : `Quedan ${n} días`),
      inHours: (n: number) => (n === 1 ? "Queda 1 hora" : `Quedan ${n} horas`),
      daysHours: (d: number, h: number) =>
        `Quedan ${d} ${d === 1 ? "día" : "días"} y ${h} ${h === 1 ? "hora" : "horas"}`,
      underway: "La huelga está en curso hoy",
      finished: "La huelga ha finalizado",
      cancelled: "La convocatoria se ha cancelado",
      none: "Ninguna huelga convocada",
      noneDetail:
        "Ahora mismo no hay ninguna convocatoria publicada. Cuando la haya, aparecerá aquí con la fecha y el procedimiento.",
      pending: "Convocatoria pendiente de confirmar",
      pendingDetail:
        "Hay un anuncio de paro, pero el centro todavía no ha confirmado los términos.",
      starts: "Empieza",
      ends: "Acaba",
      concentration: "Concentración",
      hours: "Hora",
      date: "Fecha",
      cta: "Ver el comunicado",
      ctaPending: "Ver el estado de la convocatoria",
      subscribeCta: "Recibir avisos por correo",
      countSr: (label: string) => `Cuenta atrás: ${label}`,
    },
    home: {
      summaryLabel: "Acceso rápido",
      rows: {
        calendar: { title: "Calendario de huelgas", hint: "Próxima fecha" },
        releases: { title: "Comunicados de prensa", hint: "Último número" },
        map: { title: "Puntos de concentración", hint: "Punto principal" },
        chat: { title: "Chat informativo", hint: "Preguntas frecuentes" },
        contact: { title: "Contacto", hint: "Cómo escribirnos", value: "Chat y correo" },
      },
      lastRelease: "Último comunicado",
      purposeTitle: "Para qué existe esta comisión",
      purposeProcessTitle: "Cómo trabajamos",
      neutralityTitle: "Qué somos y qué no somos",
      neutrality: [
        "Somos una comisión de alumnado. No somos un sindicato ni una organización política.",
        "No convocamos huelgas: informamos de las que convocan las entidades y de cómo ejercer el derecho según el centro.",
        "No pedimos el voto de nadie ni valoramos si una huelga es buena o mala: publicamos datos y procedimientos.",
        "Cuando hace falta, hacemos de mediación con la dirección del centro para que la información llegue por escrito.",
      ],
      subscribeTitle: "Avisos por correo",
      subscribeLead: "Un correo cuando haya una convocatoria nueva o un cambio en el procedimiento.",
      dataNoticeShort: "Esta web funciona ahora con datos de ejemplo.",
      metaDescription:
        "Información clara, veraz y actualizada de las convocatorias de huelga estudiantil y del procedimiento del centro para ejercer este derecho.",
    },
    calendar: {
      meta: "Cronología de las convocatorias del curso con el estado de cada una y enlace directo.",
      title: "Calendario de huelgas",
      lead: "Cronología de las convocatorias del curso, con el estado de cada una. Cada entrada tiene su propio enlace para compartir.",
      next: "Próxima convocatoria",
      none: "No hay ninguna convocatoria próxima.",
      convocant: "Convoca",
      point: "Concentración",
      release: "Comunicado",
      causes: "Causas comunicadas",
      requirementsPending: "Requisitos del centro pendientes de confirmar.",
      emptyUpcoming: "Ninguna convocatoria próxima con los filtros actuales.",
      emptyPast: "Ninguna convocatoria pasada con los filtros actuales.",
      share: "Enlace directo a esta convocatoria",
    },
    releases: {
      meta: "Comunicados numerados correlativamente, con registro de cambios visible y versión PDF.",
      title: "Comunicados de prensa",
      lead: "Numeración correlativa y registro de cambios visible. Un comunicado no se edita nunca en silencio: cada cambio queda anotado con su fecha.",
      number: "Comunicado",
      changesTitle: "Registro de cambios",
      changesLead: "Todos los cambios publicados, del más reciente al más antiguo.",
      downloadPdf: "Descargar PDF",
      printHint: "Se abre el diálogo de impresión: elige «Guardar como PDF».",
      signed: "Firma",
      associatedStrike: "Convocatoria asociada",
      index: "Todos los comunicados",
      empty: "Todavía no hay ningún comunicado publicado.",
    },
    map: {
      meta: "Mapa y lista de los puntos de concentración comunicados por las entidades convocantes.",
      title: "Puntos de concentración",
      lead: "Lugares comunicados por las entidades convocantes. El mapa y la lista muestran lo mismo; la lista funciona sin JavaScript.",
      listTitle: "Lista de puntos",
      point: "Punto",
      openMap: "Abrir el mapa",
      attribution:
        "Datos del mapa: colaboradores de OpenStreetMap. El mapa solo se carga en esta página.",
      noPoints: "Ahora mismo no hay ningún punto de concentración comunicado.",
      loadingMap: "Cargando el mapa…",
      fallbackNote:
        "Sin JavaScript, la lista de abajo contiene todos los puntos con sus coordenadas.",
      tiles: "Teselas",
    },
    chat: {
      meta: "Asistente automático que responde solo con la información publicada en esta web.",
      title: "Chat informativo",
      lead: "Responde preguntas sobre lo que hay publicado en esta web: fechas, procedimiento, puntos de concentración y cómo contactar.",
      transparency:
        "Asistente automático (IA), no es una persona. Responde solo con información publicada en esta web y puede equivocarse: verifica siempre la fecha y el comunicado.",
      scope: "No da consejo jurídico ni opina sobre política.",
      simulated: "Modo simulado",
      simulatedDetail: "Las respuestas se generan localmente con datos de ejemplo. Todavía no hay ningún servicio conectado.",
      you: "Tú",
      ai: "IA",
      inputLabel: "Escribe tu pregunta",
      placeholder: "Por ejemplo: ¿cuándo es la próxima huelga?",
      send: "Enviar",
      suggestionsTitle: "Preguntas frecuentes",
      suggestions: [
        "¿Cuándo es la próxima huelga?",
        "¿Cómo puedo ejercer el derecho de huelga en el centro?",
        "¿Dónde es la concentración?",
        "¿Cómo os puedo contactar?",
      ],
      disclaimer: "No es una persona y no da consejos legales.",
      answers: {
        greeting:
          "Hola. Soy el asistente automático de la CCV. Puedo explicarte lo que hay publicado en esta web sobre convocatorias y procedimiento.",
        noStrike:
          "Ahora mismo no hay ninguna convocatoria publicada. Cuando la haya, la encontrarás en el inicio y en el calendario.",
        nextStrike:
          "La próxima convocatoria es el {date}. La concentración prevista es en {place}.",
        procedure:
          "El procedimiento del centro todavía está pendiente de confirmación escrita por parte de la dirección. Cuando lo tengamos, lo publicaremos en el comunicado 03 con el cambio registrado.",
        procedurePublished:
          "El procedimiento del centro está publicado en el comunicado 03. Puedes leerlo y descargarlo en PDF.",
        map: "Los puntos de concentración están en el mapa. La lista también funciona sin JavaScript.",
        contact:
          "Puedes escribirnos desde la página de contacto. El correo genérico se publica en el pie de página cuando está activo.",
        subscription:
          "Puedes suscribirte para recibir un aviso por correo cuando haya una convocatoria nueva. Hay que confirmar la dirección desde el correo que recibirás.",
        refusalPolitical:
          "No puedo opinar sobre política ni sobre si una huelga es buena o mala. La comisión informa, no persuade: te puedo decir qué hay publicado y dónde consultarlo.",
        refusalLegal:
          "No puedo dar consejo jurídico. El procedimiento oficial es el que establece el centro; si lo tienes por escrito, lo publicamos.",
        refusalOther:
          "Solo puedo responder sobre el contenido publicado en esta web: convocatorias, procedimiento, puntos de concentración y contacto.",
        fallback:
          "No tengo esa información publicada. Puedes consultarlo en el calendario, en los comunicados o escribirnos desde contacto.",
      },
    },
    contact: {
      meta: "Formulario y correo genérico de la comisión para dudas sobre la información publicada.",
      title: "Contacto",
      lead: "Escríbenos para dudas sobre la información publicada. No gestionamos bajas ni altas de ninguna entidad.",
      formTitle: "Formulario",
      name: "Nombre y apellidos",
      nameHint: "Como quieras que te respondamos.",
      email: "Correo electrónico",
      emailHint: "Solo para responderte. No se publica.",
      course: "Curso y grupo",
      courseHint: "Opcional. Ayuda a situar la consulta.",
      message: "Mensaje",
      messageHint: "Explica la duda de la forma más concreta posible.",
      consent:
        "He leído la información sobre el tratamiento de mis datos y acepto que se usen para responder este mensaje.",
      consentLink: "Política de privacidad",
      submit: "Enviar el mensaje",
      sending: "Enviando…",
      sent: "Mensaje preparado. Esta demostración no lo ha enviado a ningún sitio: todavía no hay servicio conectado.",
      errorSummary: "Revisa los campos marcados antes de enviar.",
      required: "Obligatorio",
      directTitle: "Correo directo",
      directLead:
        "Si el formulario te falla, puedes escribir directamente a la dirección genérica de la comisión.",
      emailPending:
        "La dirección genérica de la comisión todavía no está publicada. Es un dato pendiente.",
      responseTime:
        "No podemos garantizar un tiempo de respuesta: somos seis estudiantes y lo hacemos fuera del horario de clase.",
      privacyNote: "No publicamos nombres de personas que escriben, ni el contenido de los mensajes.",
    },
    subscribe: {
      meta: "Aviso por correo cuando haya una convocatoria nueva. Doble confirmación y baja en un clic.",
      title: "Suscripción",
      lead: "Un aviso por correo cuando haya una convocatoria nueva o un cambio en el procedimiento. No enviamos nada más.",
      what: "Qué recibirás",
      whatItems: [
        "Un correo cuando se publique una convocatoria nueva.",
        "Un correo cuando cambie el procedimiento del centro.",
        "Nada más: ni boletines, ni publicidad, ni peticiones de voto.",
      ],
      consentLabel: "Correo electrónico",
      consent:
        "Acepto recibir avisos de la CCV por correo y he leído cómo se tratan mis datos.",
      consentLink: "Política de privacidad",
      ageNotice:
        "Si tienes menos de 14 años, necesitamos la autorización de un padre, madre o tutor legal.",
      agePending: "El texto legal de este aviso está pendiente de revisión.",
      submit: "Quiero recibir avisos",
      states: {
        idle: "",
        sending: "Enviando la solicitud…",
        pending: "Solicitud recibida. Comprueba el correo y confirma la dirección para activar los avisos.",
        confirmed: "Dirección confirmada. Recibirás un aviso cuando haya una convocatoria nueva.",
        error: "No se ha podido completar la solicitud. Vuelve a intentarlo más tarde.",
        unsubscribed: "Te has dado de baja. No recibirás más avisos.",
      },
      demoNotice: "Este formulario es una demostración: no envía ningún correo ni guarda ningún dato.",
      frequencyNote: "No hay periodicidad fija: solo cuando hay contenido nuevo.",
      unsubNote: "Cada correo llevará un enlace para darte de baja en un clic.",
    },
    who: {
      meta: "Quién forma la comisión, cómo se publica el nombre de los miembros y por qué.",
      title: "Quiénes somos",
      lead: "Una comisión de seis estudiantes del instituto. Ni sindicato ni organización política: un enlace informativo.",
      purposeTitle: "Nuestro propósito",
      membersTitle: "Miembros",
      membersHidden:
        "La lista de miembros no se publica mientras no tengamos la autorización de todas las personas que aparecerían.",
      membersHiddenNote:
        "Es una decisión de privacidad, no un error: en la web no sale ningún nombre de alumnado sin permiso.",
      membersPending:
        "Algunas personas de la comisión todavía no han autorizado la publicación de su nombre.",
      membersNote: "Formato: nombre e inicial del apellido, curso. No publicamos apellidos completos ni fotos.",
      contactCta: "Escribir a la comisión",
    },
    privacy: {
      meta: "Qué datos tratamos, con qué base legal, cuánto tiempo y qué no hacemos nunca.",
      title: "Privacidad",
      lead: "Qué hacemos con los datos que nos llegan y qué no hacemos.",
      pendingBanner:
        "Este texto está pendiente de revisión legal. Explica el funcionamiento previsto, no es asesoramiento jurídico.",
      sections: {
        who: {
          title: "Quién trata los datos",
          body: "La Comisión de Comunicación de Huelgas de este instituto, formada por seis estudiantes, es la responsable del tratamiento.",
        },
        what: {
          title: "Qué datos tratamos y para qué",
          body: "Solo los que nos das: el correo para los avisos y, si escribes por el formulario, el nombre, el correo y el mensaje. Sirven para responder o para enviar avisos; nada más.",
        },
        basis: {
          title: "Con qué base legal",
          body: "Tu consentimiento explícito, que puedes retirar cuando quieras. Para los avisos por correo, la suscripción es de doble confirmación: no tendremos ningún dato útil hasta que confirmes la dirección.",
        },
        minors: {
          title: "Menores de 14 años",
          body: "Si tienes menos de 14 años, necesitamos la autorización de un padre, madre o tutor legal. El redactado definitivo de este apartado está pendiente de revisión.",
        },
        keep: {
          title: "Cuánto tiempo",
          body: "Los mensajes se conservan el tiempo necesario para responder y, como máximo, un curso escolar. Las suscripciones, hasta que te des de baja.",
        },
        rights: {
          title: "Tus derechos",
          body: "Puedes pedir acceso, rectificación, supresión y portabilidad, y retirar el consentimiento escribiendo a la dirección de contacto. También puedes reclamar ante la autoridad de protección de datos de Cataluña.",
        },
        noAnalytics: {
          title: "Qué no hacemos",
          body: "No usamos Google Analytics ni herramientas de seguimiento de terceros, no publicamos nombres de alumnado sin autorización y no vendemos ni cedemos datos a nadie.",
        },
        cookies: {
          title: "Cookies",
          body: "No usamos cookies de seguimiento. Si más adelante hubiera alguna necesaria, se diría aquí.",
        },
      },
    },
    legal: {
      meta: "Titularidad, naturaleza del sitio, contenidos y normativa aplicable.",
      title: "Aviso legal",
      lead: "Quién publica esta web, con qué finalidad y con qué límites.",
      pendingBanner: "Texto pendiente de revisión legal. Describe la situación prevista del proyecto.",
      sections: {
        owner: {
          title: "Titularidad",
          body: "Esta web la mantiene la Comisión de Comunicación de Huelgas de un instituto de secundaria de Barcelona. No tiene ánimo de lucro ni actividad comercial.",
        },
        nature: {
          title: "Naturaleza",
          body: "Es una web informativa. La comisión no convoca huelgas, no representa a ninguna entidad y no recauda fondos.",
        },
        content: {
          title: "Contenidos y responsabilidad",
          body: "Publicamos la información que nos hacen llegar las entidades convocantes y el centro, con la fecha de actualización. Si hay un error, se corrige con el cambio registrado en el comunicado.",
        },
        ip: {
          title: "Propiedad intelectual",
          body: "Los textos de la comisión se pueden reproducir citando la fuente. El mapa usa datos de OpenStreetMap con su atribución.",
        },
        links: {
          title: "Enlaces externos",
          body: "Los enlaces a webs de otras entidades no implican ninguna adhesión: son información para contrastar.",
        },
        law: {
          title: "Normativa aplicable",
          body: "Legislación española y normativa europea aplicable, incluido el Reglamento (UE) 2024/1689 en lo relativo a la transparencia del chat automatizado.",
        },
      },
    },
    changelog: {
      meta: "Todo lo que se ha publicado o modificado, con fecha y número de comunicado.",
      title: "Registro de cambios",
      lead: "Todo lo que se ha publicado o modificado, con fecha. Un comunicado nunca se modifica sin dejar constancia.",
      releasesTitle: "Comunicados",
      siteTitle: "Cambios de la web",
      empty: "Todavía no hay cambios registrados.",
      siteNote:
        "Los cambios de esta lista son los del contenido publicado; los cambios del sistema de diseño se anotan en DESIGN.md.",
    },
    notFound: {
      meta: "La página que buscas no existe.",
      title: "Esta página no existe",
      lead: "Quizá el enlace ha cambiado de nombre o la convocatoria ya no está vigente. Desde aquí puedes volver al inicio o mirar el calendario.",
      home: "Volver al inicio",
      calendar: "Ver el calendario",
    },
    footer: {
      contactTitle: "Contacto",
      sectionsTitle: "Secciones",
      legalTitle: "Información legal",
      membersTitle: "Comisión",
      langTitle: "Idioma",
      exampleNote: "Sitio de demostración con datos de ejemplo. No contiene información real de ninguna convocatoria.",
      builtNote: "Web estática, sin servidor propio. Contenido mantenido por la comisión.",
    },
    languageName: { ca: "Català", es: "Castellà" },
  },
};

/** Cadenas del idioma pedido. */
export function t(lang: Lang): Dict {
  return ui[lang];
}

/** Idioma alternativo. */
export function otherLang(lang: Lang): Lang {
  return lang === "ca" ? "es" : "ca";
}

/**
 * Texto localizado con fallback EXPLÍCITO.
 * Si falta la traducción, devuelve el catalán y `missing: true` para que
 * la interfaz lo avise. Nunca se omite en silencio.
 */
export function localized(
  value: { ca: string; es?: string } | null | undefined,
  lang: Lang,
): { text: string; missing: boolean } {
  if (!value) return { text: "", missing: false };
  if (lang === "ca") return { text: value.ca, missing: false };
  if (value.es && value.es.trim()) return { text: value.es, missing: false };
  return { text: value.ca, missing: true };
}

/** Fuente del texto largo: Newsreader y medida de lectura. */
export const longformClass = "body";

/** No usado aún; se conserva el tipo para futuras traducciones parciales. */
export type { Dict as UIDict };
