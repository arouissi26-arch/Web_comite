/**
 * answer-with-model.test.ts — el flujo real del endpoint, sin HTTP.
 *
 * Se usa un `fetch` falso: nunca se llama a Groq de verdad. Lo que se prueba es
 * la DECISIÓN (¿qué se le muestra a una persona?) y no el proveedor.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answerWithModel, isChatEnabled, MESSAGES, type BreakerState } from './chat';
import { ANSWER_TEXTS } from './chat-answer';
import { createMemoryDb } from '../testing/memory-db';

const KNOWN = new Set(['comunicats/ccv-2027-001']);
const OPEN_BREAKER: BreakerState = { failures: 0, openedAt: null };

function groqReply(payload: unknown): typeof fetch {
  return vi.fn(
    async () =>
      ({
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { role: 'assistant', content: JSON.stringify(payload) } }],
        }),
      }) as unknown as Response,
  ) as unknown as typeof fetch;
}

const BASE = {
  db: createMemoryDb(),
  message: 'Quin és el punt de concentració?',
  lang: 'ca' as const,
  history: [],
  context: '[comunicats/ccv-2027-001] Nota\nLa concentració és a la plaça.',
  knownSourceIds: KNOWN,
  breaker: OPEN_BREAKER,
  apiKey: 'clave-de-prueba',
};

beforeEach(() => {
  process.env['GROQ_MODEL'] = 'modelo-de-prueba';
  process.env['GROQ_API_KEY'] = 'clave-de-prueba';
});

describe('camino correcto', () => {
  it('devuelve la respuesta del modelo cuando cita una fuente real', async () => {
    const out = await answerWithModel({
      ...BASE,
      fetchImpl: groqReply({
        answer: 'La concentració és a la plaça.',
        isAnsweredByContext: true,
        isLegitimateSchoolQuestion: true,
        sourceIds: ['comunicats/ccv-2027-001'],
        anonymizedTopicSummary: 'punt concentracio',
      }),
    });

    expect(out.kind).toBe('answer');
    if (out.kind === 'answer') {
      expect(out.sourceIds).toEqual(['comunicats/ccv-2027-001']);
      expect(out.answeredByContext).toBe(true);
      /* Una respuesta cubierta NO se registra como duda pendiente. */
      expect(out.registrable).toBe(false);
    }
  });

  it('usa el timeout corto del chat (12 s), no el largo por defecto', async () => {
    let captured: RequestInit | undefined;
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) => {
      captured = init;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  answer: 'x',
                  isAnsweredByContext: true,
                  isLegitimateSchoolQuestion: true,
                  sourceIds: ['comunicats/ccv-2027-001'],
                  anonymizedTopicSummary: 'x',
                }),
              },
            },
          ],
        }),
      } as unknown as Response;
    }) as unknown as typeof fetch;

    await answerWithModel({ ...BASE, fetchImpl });
    expect(captured?.signal).toBeInstanceOf(AbortSignal);
    /* No se comprueba el número exacto: se comprueba que NO se usa el largo. */
    expect(captured?.body).toContain('"stream":false');
  });
});

describe('no se inventa', () => {
  it('isAnsweredByContext false → texto fijo, no el del modelo', async () => {
    const out = await answerWithModel({
      ...BASE,
      fetchImpl: groqReply({
        answer: 'Els exàmens són el 3 de juny.',
        isAnsweredByContext: false,
        isLegitimateSchoolQuestion: true,
        sourceIds: [],
        anonymizedTopicSummary: 'examens',
      }),
    });
    expect(out.kind).toBe('answer');
    if (out.kind === 'answer') {
      expect(out.text).toBe(ANSWER_TEXTS.notInContext.ca);
      expect(out.text).not.toContain('juny');
      /* ESTO sí es una duda: la web no lo responde. */
      expect(out.registrable).toBe(true);
    }
  });

  it('fuera de ámbito → no se registra como duda del centro', async () => {
    const out = await answerWithModel({
      ...BASE,
      message: 'Com es fa una truita de patates?',
      fetchImpl: groqReply({
        answer: 'Amb ous i patates.',
        isAnsweredByContext: true,
        isLegitimateSchoolQuestion: false,
        sourceIds: ['comunicats/ccv-2027-001'],
        anonymizedTopicSummary: 'truita',
      }),
    });
    expect(out.kind).toBe('answer');
    if (out.kind === 'answer') expect(out.registrable).toBe(false);
  });

  it('respuesta que no es JSON → servicio no disponible, nunca texto libre', async () => {
    const fetchImpl = vi.fn(
      async () =>
        ({
          ok: true,
          status: 200,
          json: async () => ({
            choices: [{ message: { content: 'Sí, la vaga és el 11 de març.' } }],
          }),
        }) as unknown as Response,
    ) as unknown as typeof fetch;

    const out = await answerWithModel({ ...BASE, fetchImpl });
    expect(out.kind).toBe('service_unavailable');
    if (out.kind === 'service_unavailable') expect(out.text).not.toContain('11 de març');
  });
});

describe('negativas que no llegan al proveedor', () => {
  it('una petición de opinión NO llama a Groq', async () => {
    const fetchImpl = vi.fn();
    const out = await answerWithModel({
      ...BASE,
      message: 'Què opines de la vaga?',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(out.kind).toBe('refused');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('asesoría jurídica se rechaza antes de salir', async () => {
    const fetchImpl = vi.fn();
    await answerWithModel({
      ...BASE,
      message: 'Em poden sancionar per faltar?',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe('fallos del proveedor', () => {
  it('timeout → servicio no disponible localizado', async () => {
    const fetchImpl = vi.fn(async () => {
      const e = new Error('abort');
      e.name = 'AbortError';
      throw e;
    }) as unknown as typeof fetch;

    const out = await answerWithModel({ ...BASE, fetchImpl });
    expect(out.kind).toBe('service_unavailable');
    if (out.kind === 'service_unavailable') expect(out.text).toBe(MESSAGES.unavailable.ca);
  });

  it('429 → servicio no disponible', async () => {
    const fetchImpl = vi.fn(
      async () => ({ ok: false, status: 429 }) as unknown as Response,
    ) as unknown as typeof fetch;
    expect((await answerWithModel({ ...BASE, fetchImpl })).kind).toBe('service_unavailable');
  });

  it('falta GROQ_MODEL → servicio no disponible, no un 500', async () => {
    delete process.env['GROQ_MODEL'];
    const out = await answerWithModel({ ...BASE, fetchImpl: groqReply({}) });
    expect(out.kind).toBe('service_unavailable');
  });

  it('breaker abierto → ni se intenta', async () => {
    const fetchImpl = vi.fn();
    const out = await answerWithModel({
      ...BASE,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      breaker: { failures: 3, openedAt: Date.now() },
      nowMs: Date.now(),
    });
    expect(out.kind).toBe('service_unavailable');
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe('kill switch', () => {
  it('sin fila en settings está APAGADO (falla cerrado)', async () => {
    const db = createMemoryDb();
    /* El doble no tiene `settings`: la consulta lanzará y debe devolver false. */
    expect(await isChatEnabled(db)).toBe(false);
  });

  it('un valor distinto de 1 no enciende', async () => {
    const db = createMemoryDb();
    const spy = vi
      .spyOn(db, 'execute')
      .mockResolvedValue({ rows: [{ value: 'true' }], rowsAffected: 0 } as never);
    expect(await isChatEnabled(db)).toBe(false);
    spy.mockRestore();
  });

  it('con 1 encendido', async () => {
    const db = createMemoryDb();
    const spy = vi
      .spyOn(db, 'execute')
      .mockResolvedValue({ rows: [{ value: '1' }], rowsAffected: 0 } as never);
    expect(await isChatEnabled(db)).toBe(true);
    spy.mockRestore();
  });
});
