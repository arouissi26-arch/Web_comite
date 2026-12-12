/**
 * lib/chat/simulated.ts — proveedor de DEMOSTRACIÓN (sin red, sin datos).
 *
 * Responde con fragmentos del contenido publicado en la web y con los
 * guardarraíles. No hay modelo: es una tabla de intenciones. Sirve para
 * validar la interfaz, la etiqueta de transparencia y los estados de error,
 * que es exactamente lo que se puede revisar antes de tener backend.
 *
 * LÍMITE HONESTO: este proveedor NO entiende lenguaje natural. Si alguien le
 * pregunta algo que no está en la tabla, lo dice. Preferimos eso a un texto
 * generado que parezca una respuesta.
 */
import { classify, type ChatProvider, type ChatMessage, type ChatReply } from './providers';

interface Intent {
  readonly test: RegExp;
  readonly reply: (t: SimulatedTexts) => string;
}

export interface SimulatedTexts {
  readonly greeting: string;
  readonly guardPersuasion: string;
  readonly guardLegal: string;
  readonly guardScope: string;
  readonly emptyInput: string;
  /** Cuerpo del último comunicado publicado, si hay. */
  readonly lastStatement: string | null;
  /** Fecha de la próxima convocatoria, ya formateada. */
  readonly nextDate: string | null;
  readonly lastStatementRef: string | null;
}

const INTENTS: Intent[] = [
  {
    test: /(requisit|requisito|procediment|procedimiento|justific)/i,
    reply: (t) =>
      `Els requisits i procediments els estableix el centre, no la comissió. ` +
      `La comissió els recull i els publica tal com els rep de la direcció. ` +
      (t.lastStatementRef
        ? `L'últim comunicat (${t.lastStatementRef}) recull els vigents.`
        : `Encara no hi ha cap comunicat publicat amb els requisits.`),
  },
  {
    test: /(comunicat|comunicado|document|pdf)/i,
    reply: (t) =>
      t.lastStatement
        ? `L'últim comunicat publicat és ${t.lastStatementRef}: ${t.lastStatement}`
        : `Encara no s'ha publicat cap comunicat.`,
  },
  {
    test: /(quan|cuándo|cuando|data|fecha|vaga|convocat)/i,
    reply: (t) =>
      t.nextDate
        ? `La propera convocatòria registrada és ${t.nextDate}. La data verificada i el comunicat associat són al calendari.`
        : `En aquest moment no hi ha cap convocatòria registrada. Quan n'hi hagi, apareixerà al calendari.`,
  },
  {
    test: /(edat|14|menor|pare|mare|tutor|autoritz)/i,
    reply: () =>
      `Per a menors de 14 anys cal l'autorització d'un pare, mare o tutor legal. ` +
      `El text legal concret està pendent de revisió i es publicarà abans d'activar la subscripció.`,
  },
  {
    test: /(qui|qui sou|comissi|membre|institut)/i,
    reply: () =>
      `La CEFA és una comissió informativa de sis estudiants del centre. No és un sindicat ni una organització política i no convoca vagues.`,
  },
];

/** Proveedor de demostración: mismo contrato que el real, cero red. */
export function createSimulatedProvider(texts: SimulatedTexts): ChatProvider {
  return {
    id: 'simulated',
    simulated: true,

    /* `history` no se usa todavía: la tabla de intenciones responde al último
       turno. Está en la firma porque el proveedor real SÍ la necesitará, y
       cambiar la firma después obligaría a tocar la isla y el adapter. */
    async send(input: string, history: readonly ChatMessage[]): Promise<ChatReply> {
      void history;
      const clean = input.trim();
      if (clean.length === 0) {
        return { text: texts.emptyInput, guard: 'scope' };
      }

      /* Guardarraíles PRIMERO: nunca se responde contenido informativo a una
         pregunta que pide persuasión o consejo legal. */
      const guard = classify(clean);
      if (guard === 'legal') return { text: texts.guardLegal, guard: 'legal' };
      if (guard === 'persuasion') return { text: texts.guardPersuasion, guard: 'persuasion' };

      const intent = INTENTS.find((i) => i.test.test(clean));
      if (intent) return { text: intent.reply(texts), guard: null };

      /* Fuera de la tabla: se declara el límite en vez de improvisar. */
      return { text: texts.guardScope, guard: 'scope' };
    },
  };
}
