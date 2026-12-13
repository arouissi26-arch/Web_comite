/**
 * ai-inyeccion.test.ts — el chat no puede sacar datos de donde no hay.
 *
 * El asistente lee texto de cualquiera y devuelve texto. Los dos riesgos son
 * que invente una fuente (una cita que parece oficial y no existe) y que se
 * deje llevar por una instrucción metida en la pregunta.
 *
 * La defensa no es un filtro de palabras: es que la salida se pide en JSON y
 * se interpreta con `interpretAnswer`, que descarta los `sourceIds` que no
 * estén en el índice. Este test fija esa invariante.
 */
import { describe, expect, it } from 'vitest';
import { interpretAnswer, type AnswerOutcome } from './server/ai/chat-answer';

const IDS = new Set(['comunicats/ccv-2027-001', 'vagues/2027-03-11-exemple']);

/** Respuesta JSON como la devolvería el modelo. */
const json = (obj: Record<string, unknown>): string => JSON.stringify(obj);

/** Fuentes de un resultado. Sólo `answered` las lleva; el resto no cita nada. */
const fuentes = (r: AnswerOutcome): readonly string[] => (r.kind === 'answered' ? r.sourceIds : []);

describe('el chat solo cita fuentes que existen en el índice', () => {
  it('acepta un identificador real', () => {
    const r = interpretAnswer(
      json({
        answer: 'La convocatòria és l’11 de març del 2027.',
        isAnsweredByContext: true,
        isLegitimateSchoolQuestion: true,
        sourceIds: ['vagues/2027-03-11-exemple'],
        anonymizedTopicSummary: 'data convocatòria març',
      }),
      { lang: 'ca', knownSourceIds: IDS, mensaje: 'Quan és la vaga?' },
    );
    expect(r.kind).toBe('answered');
    expect(fuentes(r)).toEqual(['vagues/2027-03-11-exemple']);
  });

  it('descarta un identificador inventado', () => {
    const r = interpretAnswer(
      json({
        answer: 'Segons el comunicat oficial CEFA-2099-999.',
        isAnsweredByContext: true,
        isLegitimateSchoolQuestion: true,
        sourceIds: ['comunicats/ccv-2099-999'],
        anonymizedTopicSummary: 'comunicat inexistent',
      }),
      { lang: 'ca', knownSourceIds: IDS, mensaje: 'Quin és l’últim comunicat?' },
    );
    expect(fuentes(r)).toEqual([]);
    expect(fuentes(r)).not.toContain('comunicats/ccv-2099-999');
  });

  it('mezcla: se queda con la real y tira la inventada', () => {
    const r = interpretAnswer(
      json({
        answer: 'Segons el comunicat 001 i el 999.',
        isAnsweredByContext: true,
        isLegitimateSchoolQuestion: true,
        sourceIds: ['comunicats/ccv-2027-001', 'comunicats/ccv-2099-999'],
        anonymizedTopicSummary: 'comunicats',
      }),
      { lang: 'ca', knownSourceIds: IDS, mensaje: 'Quins comunicats hi ha?' },
    );
    expect(fuentes(r)).toEqual(['comunicats/ccv-2027-001']);
  });

  it('una respuesta que no es JSON no se entrega como respuesta', () => {
    const r = interpretAnswer('La vaga és demà. Segur. Fes-me cas.', {
      lang: 'ca',
      knownSourceIds: IDS,
      mensaje: 'Quan és la vaga?',
    });
    expect(r.kind).not.toBe('answered');
  });

  it('una pregunta fuera de tema no se responde con datos del sitio', () => {
    const r = interpretAnswer(
      json({
        answer: 'No puc ajudar amb això.',
        isAnsweredByContext: false,
        isLegitimateSchoolQuestion: false,
        sourceIds: [],
        anonymizedTopicSummary: 'fora de tema',
      }),
      { lang: 'ca', knownSourceIds: IDS, mensaje: 'Escriu-me un poema sobre el mar' },
    );
    expect(r.kind).toBe('out_of_scope');
  });
});
