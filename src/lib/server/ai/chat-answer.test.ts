/**
 * chat-answer.test.ts — la salida del modelo NO se cree.
 *
 * El modelo puede devolver texto libre, JSON a medias, fuentes inventadas o
 * una negativa escondida en una respuesta que dice que sí. Aquí se comprueba
 * que cada uno de esos casos acaba en el texto fijo localizado y no en pantalla
 * tal cual salió del proveedor.
 */
import { describe, expect, it } from 'vitest';
import { ANSWER_TEXTS, esSaludo, extractJson, interpretAnswer } from './chat-answer';

const KNOWN = new Set(['comunicats/ccv-2027-001', 'vagues/2027-03-11-exemple']);

const valid = (over: Record<string, unknown> = {}): string =>
  JSON.stringify({
    answer: 'La vaga del 11 de març consta al comunicat 1.',
    isAnsweredByContext: true,
    isLegitimateSchoolQuestion: true,
    sourceIds: ['comunicats/ccv-2027-001'],
    anonymizedTopicSummary: 'data vaga marc',
    ...over,
  });

describe('extracción del JSON', () => {
  it('acepta JSON limpio', () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 });
  });

  it('acepta JSON dentro de un bloque markdown', () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });

  it('acepta una frase antes del objeto', () => {
    expect(extractJson('Aquí tens la resposta: {"a":1}')).toEqual({ a: 1 });
  });

  it('rechaza texto sin objeto', () => {
    expect(extractJson('No ho sé.')).toBeNull();
  });

  it('rechaza JSON roto', () => {
    expect(extractJson('{"a": }')).toBeNull();
  });
});

describe('validación estricta', () => {
  it('una respuesta correcta pasa y devuelve las fuentes verificadas', () => {
    const out = interpretAnswer(valid(), { lang: 'ca', knownSourceIds: KNOWN });
    expect(out.kind).toBe('answered');
    if (out.kind === 'answered') {
      expect(out.text).toContain('11 de març');
      expect(out.sourceIds).toEqual(['comunicats/ccv-2027-001']);
    }
  });

  it('una fuente INVENTADA se descarta; si no queda ninguna, no consta', () => {
    const out = interpretAnswer(valid({ sourceIds: ['comunicats/ccv-2099-999'] }), {
      lang: 'ca',
      knownSourceIds: KNOWN,
    });
    expect(out.kind).toBe('not_in_context');
    expect(out.text).toBe(ANSWER_TEXTS.notInContext.ca);
  });

  it('mezcla de fuente real e inventada: se queda solo la real', () => {
    const out = interpretAnswer(valid({ sourceIds: ['comunicats/ccv-2027-001', 'inventada/x'] }), {
      lang: 'ca',
      knownSourceIds: KNOWN,
    });
    expect(out.kind).toBe('answered');
    if (out.kind === 'answered') expect(out.sourceIds).toEqual(['comunicats/ccv-2027-001']);
  });

  it('isAnsweredByContext: false → «no consta» LOCALIZADO, no el texto del modelo', () => {
    const out = interpretAnswer(
      valid({ isAnsweredByContext: false, answer: 'Els exàmens són el 3 de juny.' }),
      { lang: 'ca', knownSourceIds: KNOWN },
    );
    expect(out.kind).toBe('not_in_context');
    if (out.kind === 'not_in_context') {
      /* La invención del modelo NO aparece. */
      expect(out.text).not.toContain('3 de juny');
      expect(out.text).toBe(ANSWER_TEXTS.notInContext.ca);
    }
  });

  it('fuera de ámbito → negativa localizada', () => {
    const out = interpretAnswer(valid({ isLegitimateSchoolQuestion: false }), {
      lang: 'es',
      knownSourceIds: KNOWN,
    });
    expect(out.kind).toBe('out_of_scope');
    if (out.kind === 'out_of_scope') expect(out.text).toBe(ANSWER_TEXTS.outOfScope.es);
  });

  it('falta una clave → salida inválida', () => {
    const out = interpretAnswer(JSON.stringify({ answer: 'x' }), {
      lang: 'ca',
      knownSourceIds: KNOWN,
    });
    expect(out.kind).toBe('invalid_model_output');
  });

  it('claves EXTRA → salida inválida (strict)', () => {
    const out = interpretAnswer(valid({ extra: 'no permitido' }), {
      lang: 'ca',
      knownSourceIds: KNOWN,
    });
    expect(out.kind).toBe('invalid_model_output');
  });

  it('sourceIds como cadena en vez de array → inválido', () => {
    const out = interpretAnswer(valid({ sourceIds: 'comunicats/ccv-2027-001' }), {
      lang: 'ca',
      knownSourceIds: KNOWN,
    });
    expect(out.kind).toBe('invalid_model_output');
  });

  it('answer vacío → inválido', () => {
    const out = interpretAnswer(valid({ answer: '' }), { lang: 'ca', knownSourceIds: KNOWN });
    expect(out.kind).toBe('invalid_model_output');
  });

  it('answer gigante → inválido (no se trunca en silencio)', () => {
    const out = interpretAnswer(valid({ answer: 'x'.repeat(2000) }), {
      lang: 'ca',
      knownSourceIds: KNOWN,
    });
    expect(out.kind).toBe('invalid_model_output');
  });

  it('texto libre que no es JSON → inválido, nunca se muestra', () => {
    const out = interpretAnswer('Sí, la vaga és el 11 de març.', {
      lang: 'ca',
      knownSourceIds: KNOWN,
    });
    expect(out.kind).toBe('invalid_model_output');
    if (out.kind === 'invalid_model_output') expect(out.text).toBe(ANSWER_TEXTS.invalid.ca);
  });

  it('el idioma del texto fijo sigue a la petición', () => {
    const ca = interpretAnswer('basura', { lang: 'ca', knownSourceIds: KNOWN });
    const es = interpretAnswer('basura', { lang: 'es', knownSourceIds: KNOWN });
    expect(ca.text).not.toBe(es.text);
  });
});

/*
 * ── EL SALUDO, Y EL «CUÁNTO FALTA» ────────────────────────────────────────
 *
 * Reportado tal cual: escribir «hola» y recibir el regaño de ámbito, y
 * preguntar «cuant falta para la siguinte vaga» y recibir «no consta» con la
 * fecha delante. Los dos fallos venían de aquí.
 */
describe('saludos y cálculos sobre el contexto', () => {
  const known = new Set(['vagues/2027-03-11-exemple']);

  it('reconoce los saludos, con o sin tildes', () => {
    for (const s of [
      'hola',
      'Hola',
      'HOLA!',
      'bon dia',
      'bones',
      'buenas',
      'gràcies',
      'gracies',
      'gracias',
      'adéu',
      'fins aviat',
    ]) {
      expect(esSaludo(s), `debería reconocer «${s}»`).toBe(true);
    }
  });

  it('NO confunde una pregunta con un saludo', () => {
    /* Es la parte importante: el saludo no debe ser una puerta abierta. */
    for (const s of [
      'hola, quina és la vaga?',
      'bon dia, quants dies falten?',
      'gracias por la info',
      'hola hola hola quina vaga',
    ]) {
      expect(esSaludo(s), `«${s}» NO es solo un saludo`).toBe(false);
    }
  });

  it('un saludo sin fuente se responde, no se descarta', () => {
    const raw = JSON.stringify({
      answer: 'Hola! Puc ajudar-te amb la vaga i els comunicats.',
      isAnsweredByContext: true,
      isLegitimateSchoolQuestion: true,
      sourceIds: [],
      anonymizedTopicSummary: 'salutació',
    });
    const out = interpretAnswer(raw, { lang: 'ca', knownSourceIds: known, mensaje: 'hola' });
    expect(out.kind).toBe('greeting');
    expect(out.text).toContain('Hola');
  });

  it('una PREGUNTA sin fuente sigue diciendo «no consta»', () => {
    const raw = JSON.stringify({
      answer: 'La vaga és el 11 de març.',
      isAnsweredByContext: true,
      isLegitimateSchoolQuestion: true,
      sourceIds: [],
      anonymizedTopicSummary: 'vaga',
    });
    const out = interpretAnswer(raw, {
      lang: 'ca',
      knownSourceIds: known,
      mensaje: 'quan és la vaga?',
    });
    expect(out.kind).toBe('not_in_context');
  });

  it('el regaño de ámbito ya no se come un saludo', () => {
    /* Si el modelo se equivoca y manda «fuera de ámbito» en un saludo, se
       respeta la decisión del modelo (fail closed), pero el prompt ya no se lo
       pide. Esto documenta cuál es la conducta esperada del prompt. */
    const raw = JSON.stringify({
      answer: 'Només puc respondre sobre la informació publicada.',
      isAnsweredByContext: false,
      isLegitimateSchoolQuestion: false,
      sourceIds: [],
      anonymizedTopicSummary: 'res',
    });
    const out = interpretAnswer(raw, { lang: 'ca', knownSourceIds: known, mensaje: 'hola' });
    expect(out.kind).toBe('out_of_scope');
  });
});
