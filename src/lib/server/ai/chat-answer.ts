/**
 * ai/chat-answer.ts — respuesta ESTRUCTURADA del asistente, validada.
 *
 * El modelo no devuelve texto libre: devuelve un JSON con forma fija. Si el
 * JSON no encaja, se descarta ENTERO y se responde «no consta». No se intenta
 * rescatar la parte que parecía buena: media respuesta validada es peor que
 * ninguna, porque el usuario no puede saber qué mitad es fiable.
 *
 * `sourceIds` se comprueba contra el índice real. Un modelo puede inventarse
 * `comunicats/ccv-2027-099`; si no está, la respuesta se rechaza.
 *
 * LAS DOS BANDERAS NO SON DECORATIVAS
 *   · `isLegitimateSchoolQuestion: false` → la pregunta no es del ámbito del
 *     centro. Se responde con la negativa de ámbito, no con el texto del modelo.
 *   · `isAnsweredByContext: false` → el contexto no alcanza. Se responde
 *     «no consta» con el texto LOCALIZADO, no con lo que el modelo se invente.
 */
import { z } from 'zod';

export const chatAnswerSchema = z
  .object({
    answer: z.string().min(1).max(1200),
    isAnsweredByContext: z.boolean(),
    isLegitimateSchoolQuestion: z.boolean(),
    sourceIds: z.array(z.string().min(1).max(120)).max(6),
    anonymizedTopicSummary: z.string().max(120),
  })
  .strict();

export type ChatAnswer = z.infer<typeof chatAnswerSchema>;

export type AnswerOutcome =
  | {
      readonly kind: 'answered';
      readonly text: string;
      /** Fuentes verificadas que existen en el índice. */
      readonly sourceIds: readonly string[];
    }
  | {
      readonly kind: 'out_of_scope';
      readonly text: string;
    }
  | {
      readonly kind: 'not_in_context';
      readonly text: string;
    }
  | {
      readonly kind: 'invalid_model_output';
      readonly text: string;
    };

/** Textos fijos, localizados. Nunca los redacta el modelo. */
export const ANSWER_TEXTS = {
  notInContext: {
    ca: 'Això no consta a la informació publicada en aquesta web. Consulta la pàgina del centre o pregunta a una persona del centre.',
    es: 'Esto no consta en la información publicada en esta web. Consulta la página del centro o pregunta a una persona del centro.',
  },
  outOfScope: {
    ca: 'Només puc respondre sobre la informació publicada en aquesta web: vagues, comunicats i el funcionament de la web.',
    es: 'Solo puedo responder sobre la información publicada en esta web: huelgas, comunicados y el funcionamiento de la web.',
  },
  invalid: {
    ca: 'No he pogut elaborar una resposta fiable. Torna-ho a provar o consulta la informació publicada.',
    es: 'No he podido elaborar una respuesta fiable. Vuelve a intentarlo o consulta la información publicada.',
  },
} as const;

/**
 * Extrae el JSON de la respuesta del modelo.
 *
 * Los modelos a veces envuelven el JSON en ```json … ``` o anteponen una frase.
 * Se acepta el bloque delimitado y, si no lo hay, el primer objeto completo.
 * NUNCA se acepta texto que no sea JSON: eso es justo lo que se quiere evitar.
 */
export function extractJson(raw: string): unknown {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = (fenced?.[1] ?? raw).trim();

  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;

  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

export interface ValidateOptions {
  readonly lang: 'ca' | 'es';
  /** `sourceId` reales. Cualquier otro se descarta. */
  readonly knownSourceIds: ReadonlySet<string>;
}

/**
 * Valida la salida del modelo y decide qué se muestra.
 *
 * Orden deliberado: primero se comprueba que el JSON encaja; después el
 * ámbito; después la cobertura del contexto. Al revés, un modelo que dijera
 * «fuera de ámbito» con `answer` inventado podría colar.
 */
export function interpretAnswer(raw: string, opts: ValidateOptions): AnswerOutcome {
  const json = extractJson(raw);
  const parsed = chatAnswerSchema.safeParse(json);

  if (!parsed.success) {
    return { kind: 'invalid_model_output', text: ANSWER_TEXTS.invalid[opts.lang] };
  }

  const data = parsed.data;

  if (!data.isLegitimateSchoolQuestion) {
    return { kind: 'out_of_scope', text: ANSWER_TEXTS.outOfScope[opts.lang] };
  }

  if (!data.isAnsweredByContext) {
    return { kind: 'not_in_context', text: ANSWER_TEXTS.notInContext[opts.lang] };
  }

  /*
   * Si dice que sí está en el contexto pero no cita NINGUNA fuente que exista,
   * no hay forma de comprobarlo. Se trata como no cubierto.
   */
  const verified = data.sourceIds.filter((id) => opts.knownSourceIds.has(id));
  if (verified.length === 0) {
    return { kind: 'not_in_context', text: ANSWER_TEXTS.notInContext[opts.lang] };
  }

  return { kind: 'answered', text: data.answer, sourceIds: verified };
}
