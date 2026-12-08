/**
 * Simulador local de xat — implementa ChatProvider SENSE xarxa.
 * Respostes tancades (alcance tancat del xat) + GUARDRAILS visibles:
 *  - persuasió política → rebuig
 *  - assessorament legal → rebuig
 * El simulador és el proveïdor per defecte («mode simulat»).
 */
import type { ChatMessage, ChatProvider, ChatReply } from './provider';

/** Paraules clau de rebuig (ca + es). Simple i visible: no és un model. */
const POLITICA =
  /\b(vota|votar|vot|eleccions|elecciones|candidatura|partit|partido|programa electoral|abstenció|abstención|dreta|esquerra|derecha|izquierda)\b/i;
const LEGAL =
  /\b(advocat|abogado|demand[aes]?|judicial|tribunal|assessorament legal|asesoramiento legal|drets laborals|derechos laborales|contracte|contrato|acomiadament|despido)\b/i;

/** Respostes per intenció (tancades al que aquesta web sap fer). */
const RESPOSTES: { test: RegExp; ca: string; es: string }[] = [
  {
    test: /\b(aquesta web|esta web|aquest web|este web|web (fa|sirve|serveix)|què fa|qué hace|per a què)\b/i,
    ca: 'Aquesta web és un enllaç informatiu entre les convocatòries de vaga i l’alumnat del centre: publica dates, causes, punts i comunicats amb número.',
    es: 'Esta web es un enlace informativo entre las convocatorias de huelga y el alumnado del centro: publica fechas, causas, puntos y comunicados con número.',
  },
  {
    test: /\b(comunicats?|comunicados?)\b/i,
    ca: 'Els comunicats surten al registre amb número correlatiu i registre de canvis. Tria “Comunicats” al menú per a veure’ls tots.',
    es: 'Los comunicados salen en el registro con número correlativo y registro de cambios. Elige «Comunicados» en el menú para verlos todos.',
  },
  {
    test: /\b(calendari|calendario|vagues?|huelgas?|convocatòria|convocatòries|convocatoria|convocatorias)\b/i,
    ca: 'Consulta el calendari: cada convocatòria hi surt amb data, convocant, causes i comunicat associat. El filtre mostra properes o passades.',
    es: 'Consulta el calendario: cada convocatoria aparece con fecha, convocante, causas y comunicado asociado. El filtro muestra próximas o pasadas.',
  },
  {
    test: /\b(subscri|suscri|avis|notific)\b/i,
    ca: 'Pots subscriure’t a la secció “Subscripció” (et demanem confirmació per correu abans d’activar res).',
    es: 'Puedes suscribirte en la sección «Suscripción» (te pedimos confirmación por correo antes de activar nada).',
  },
];

const FUERA_CA =
  'Aquest xat té un àmbit tancat: només informa del contingut d’aquesta web (calendari, comunicats, mapa, subscripció). No dona consells personals, polítics ni legals.';
const FUERA_ES =
  'Este chat tiene un ámbito cerrado: solo informa del contenido de esta web (calendario, comunicados, mapa, suscripción). No da consejos personales, políticos ni legales.';
const REBUTGA_CA =
  'No puc respondre això: aquesta web és neutral i no fa campanya ni assessorament legal. Si et refereixes a una convocatoria concreta, mira el calendari o els comunicats.';
const REBUTGA_ES =
  'No puedo responder a esto: esta web es neutral y no hace campaña ni asesoramiento legal. Si te refieres a una convocatoria concreta, mira el calendario o los comunicados.';
const ERROR_CA =
  'Simulació local: no s’ha enviat res a cap servidor. En mode connectat, la resposta arribaria de la API.';
const ERROR_ES =
  'Simulación local: no se ha enviado nada a ningún servidor. En modo conectado, la respuesta llegaría de la API.';

export class LocalSimulator implements ChatProvider {
  readonly nom = 'Simulador local';

  async send(history: ChatMessage[], prompt: string): Promise<ChatReply> {
    void history; // el simulador no depèn de l'historial (respostes tancades)
    const lang = detectLang(prompt);
    const lower = prompt.toLowerCase();

    // Guardrails PRIORITARIS (abans de qualsevol altra intenció).
    if (POLITICA.test(lower)) {
      return { text: lang === 'ca' ? REBUTGA_CA : REBUTGA_ES, guardrail: true };
    }
    if (LEGAL.test(lower)) {
      return { text: lang === 'ca' ? REBUTGA_CA : REBUTGA_ES, guardrail: true };
    }

    for (const r of RESPOSTES) {
      if (r.test.test(lower)) return { text: lang === 'ca' ? r.ca : r.es };
    }

    return { text: lang === 'ca' ? FUERA_CA : FUERA_ES };
  }
}

/** Idioma de la pregunta: castellà dominant → es; la resta → ca. */
function detectLang(prompt: string): 'ca' | 'es' {
  const es = (prompt.match(/\b(el|la|los|las|que|qué|como|cómo|por|para|una|uno|esto|está|hay|quiero)\b/gi) ?? [])
    .length;
  const ca = (prompt.match(/\b(el|la|els|les|que|com|per|una|un|això|està|hi ha|vull)\b/gi) ?? [])
    .length;
  return es > ca ? 'es' : 'ca';
}

export function missatgeError(lang: 'ca' | 'es'): string {
  return lang === 'ca' ? ERROR_CA : ERROR_ES;
}
