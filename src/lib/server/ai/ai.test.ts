/**
 * ai.test.ts — Groq, chat y redactor SIN llamadas reales.
 *
 * Lo que estos tests protegen:
 *  · Que no haya un id de modelo escrito en el código.
 *  · Que el chat NUNCA importe ni llame a DeepSeek.
 *  · Que una caída, un 429 o un timeout se conviertan en `service_unavailable`
 *    y no en un 500.
 *  · Que una cita inventada se convierta en null.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/* ───────────────────────── Groq ───────────────────────── */

import {
  GROQ_BASE_URL,
  configuredModel,
  listModels,
  resetModelsCacheForTests,
  validateConfiguredModel,
  chat as groqChat,
} from './groq';

const jsonResponse = (body: unknown, status = 200): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }) as unknown as Response;

beforeEach(() => {
  resetModelsCacheForTests();
  process.env['GROQ_API_KEY'] = 'clave-de-prueba';
  process.env['GROQ_MODEL'] = 'modelo-de-prueba';
});

describe('configuración de Groq', () => {
  it('usa la base URL del contrato', () => {
    expect(GROQ_BASE_URL).toBe('https://api.groq.com/openai/v1');
  });

  it('falla de forma controlada si GROQ_MODEL está vacío', () => {
    process.env['GROQ_MODEL'] = '';
    expect(() => configuredModel()).toThrow(/GROQ_MODEL/);
  });

  it('no hay ningún id de modelo hardcodeado en el código fuente', () => {
    /* Los modelos reales de Groq tienen esta forma: llama-3.x-…, mixtral-…,
       gemma2-…, whisper-…. Si aparece uno, es que se coló a mano. */
    const files = [
      'src/lib/server/ai/groq.ts',
      'src/lib/server/ai/chat.ts',
      'src/lib/server/ai/redactor.ts',
    ];
    for (const file of files) {
      const source = readFileSync(join(process.cwd(), file), 'utf8');
      const suspicious = /['"`](?:llama-|mixtral-|gemma2?-|qwen[\d.-]|whisper-)[\w.-]*['"`]/i.exec(
        source,
      );
      expect(suspicious?.[0], `${file} contiene un id de modelo`).toBeUndefined();
    }
  });
});

describe('validación del modelo contra /models', () => {
  it('acepta un modelo que existe en la cuenta', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [{ id: 'modelo-de-prueba' }] }));
    await expect(
      validateConfiguredModel({ fetchImpl: fetchImpl as unknown as typeof fetch }),
    ).resolves.toBeNull();
    expect(fetchImpl).toHaveBeenCalledWith(
      `${GROQ_BASE_URL}/models`,
      expect.objectContaining({ headers: { authorization: 'Bearer clave-de-prueba' } }),
    );
  });

  it('rechaza con motivo si el modelo configurado no existe (sin elegir otro)', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [{ id: 'otro-modelo' }] }));
    const reason = await validateConfiguredModel({
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(reason).toMatch(/modelo-de-prueba/);
  });

  it('cachea la lista 10 minutos', async () => {
    let now = 1_000_000;
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [{ id: 'modelo-de-prueba' }] }));
    const deps = { fetchImpl: fetchImpl as unknown as typeof fetch, clock: () => now };

    await listModels(deps);
    await listModels(deps);
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    now += 11 * 60 * 1000;
    await listModels(deps);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('trata 401 como error de configuración', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}, 401));
    await expect(listModels({ fetchImpl: fetchImpl as unknown as typeof fetch })).rejects.toThrow(
      /clave/,
    );
  });
});

describe('chat de Groq: fallos del proveedor', () => {
  const messages = [{ role: 'user' as const, content: 'hola' }];

  it('devuelve rate_limited con 429', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}, 429));
    const r = await groqChat({ messages, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ ok: false, reason: 'rate_limited', status: 429 });
  });

  it('devuelve server_error con 500', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}, 500));
    const r = await groqChat({ messages, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ ok: false, reason: 'server_error', status: 500 });
  });

  it('devuelve network con una excepción de red', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('ECONNRESET');
    });
    const r = await groqChat({ messages, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ ok: false, reason: 'network' });
  });

  it('devuelve timeout si se aborta', async () => {
    const fetchImpl = vi.fn(async () => {
      const e = new Error('aborted');
      e.name = 'AbortError';
      throw e;
    });
    const r = await groqChat({ messages, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ ok: false, reason: 'timeout' });
  });

  it('devuelve bad_response si la forma no es la esperada', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ nada: true }));
    const r = await groqChat({ messages, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ ok: false, reason: 'bad_response', status: 200 });
  });

  it('devuelve el texto cuando todo va bien', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ choices: [{ message: { content: '  resposta  ' } }] }),
    );
    const r = await groqChat({ messages, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ ok: true, text: 'resposta', model: 'modelo-de-prueba' });
  });
});

/* ───────────────────────── Chat del sitio ───────────────────────── */

import { answerQuestion, breakerAllows, breakerFailure, BREAKER_THRESHOLD, MESSAGES } from './chat';

describe('chat: solo Groq', () => {
  it('el módulo del chat NO menciona DeepSeek y no lo importa', () => {
    const source = readFileSync(join(process.cwd(), 'src/lib/server/ai/chat.ts'), 'utf8');
    const importsDeepSeek = /from\s+['"].*deepseek['"]/.test(source);
    expect(importsDeepSeek, 'chat.ts importa DeepSeek').toBe(false);
    /* Comprobar también el árbol de dependencias: redactor sí puede; chat no. */
    const redactor = readFileSync(join(process.cwd(), 'src/lib/server/ai/redactor.ts'), 'utf8');
    expect(/from\s+['"].*deepseek['"]/.test(redactor)).toBe(true);
  });

  it('sin GROQ_MODEL devuelve service_unavailable, no lanza', async () => {
    process.env['GROQ_MODEL'] = '';
    const r = await answerQuestion({
      message: 'quins dies hi ha vaga?',
      lang: 'ca',
      context: 'context',
      fetchImpl: vi.fn() as unknown as typeof fetch,
    });
    expect(r.kind).toBe('service_unavailable');
    expect(r.text).toBe(MESSAGES.unavailable.ca);
  });

  it('con el proveedor caído devuelve service_unavailable en el idioma pedido', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('caído');
    });
    const r = await answerQuestion({
      message: 'quins dies hi ha vaga?',
      lang: 'es',
      context: 'context',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r.text).toBe(MESSAGES.unavailable.es);
  });

  it('los guardarraíles responden SIN llamar al proveedor', async () => {
    const fetchImpl = vi.fn();
    const r = await answerQuestion({
      message: '¿me conviene hacer huelga? quiero convencer a mi clase',
      lang: 'es',
      context: 'context',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r.kind).toBe('refused');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('las consultas jurídicas se rechazan con la negativa determinista', async () => {
    const r = await answerQuestion({
      message: '¿puedo denunciar al instituto si me sancionan?',
      lang: 'es',
      context: 'context',
      fetchImpl: vi.fn() as unknown as typeof fetch,
    });
    expect(r.kind).toBe('refused');
    expect(r.text).toContain('no puede asesorarte');
  });

  it('el kill switch corta sin llamar a nadie', async () => {
    const fetchImpl = vi.fn();
    const r = await answerQuestion({
      message: 'quins dies hi ha vaga?',
      lang: 'ca',
      context: '',
      enabled: false,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r.kind).toBe('service_unavailable');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('respeta el circuit breaker abierto', async () => {
    const now = 1_000_000;
    const breaker = { failures: BREAKER_THRESHOLD, openedAt: now - 1000 };
    expect(breakerAllows(breaker, now)).toBe(false);
    const r = await answerQuestion({
      message: 'quins dies hi ha vaga?',
      lang: 'ca',
      context: '',
      breaker,
      nowMs: now,
      fetchImpl: vi.fn() as unknown as typeof fetch,
    });
    expect(r.kind).toBe('service_unavailable');
  });

  it('el breaker se abre tras N fallos y se cierra pasado el tiempo', () => {
    let state = { failures: 0, openedAt: null as number | null };
    for (let i = 0; i < BREAKER_THRESHOLD; i++) state = breakerFailure(state, 1000);
    expect(breakerAllows(state, 1000)).toBe(false);
    expect(breakerAllows(state, 1000 + 5 * 60 * 1000)).toBe(true);
  });

  it('sanea el mensaje antes de enviarlo al proveedor', async () => {
    let sent = '';
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      sent = String(init?.body ?? '');
      return jsonResponse({ choices: [{ message: { content: 'ok' } }] });
    });
    await answerQuestion({
      message: 'em dic Marta Puig, quins dies hi ha vaga?',
      lang: 'ca',
      context: '',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(sent).not.toContain('Marta');
    expect(sent).toContain('vaga');
  });
});

/* ───────────────────────── Redactor ───────────────────────── */

import {
  dropUnsupportedFields,
  extractFacts,
  parseJsonLoose,
  quoteExists,
  assertAllowedSource,
} from './redactor';
import type { Extraction } from '../schemas';

const extractionBase: Extraction = {
  convenedBy: { value: 'Sindicat', quote: 'convocada pel Sindicat' },
  convenedAt: { value: '2027-03-11', quote: '11 de març de 2027' },
  strikeDates: [
    { value: '2027-03-11', quote: '11 de març de 2027' },
    { value: '2027-04-01', quote: '1 d’abril (INVENTAT)' },
  ],
  strikeType: null,
  scope: null,
  causes: [
    { value: 'ratios', quote: 'reducció de ràtios' },
    { value: 'inventada', quote: 'una cosa que no hi és' },
  ],
  objectives: [],
  demands: [],
  mobilizations: [],
  source: { url: 'https://exemple.org/a', title: 'Font' },
  lang: 'ca',
};

describe('redactor: verificación de evidencia', () => {
  const source =
    'Vaga convocada pel Sindicat per a l’11 de març de 2027, per reclamar la reducció de ràtios.';

  it('mantiene los campos cuya cita está en la fuente', () => {
    const out = dropUnsupportedFields(extractionBase, source);
    expect(out.convenedBy?.value).toBe('Sindicat');
    expect(out.convenedAt?.value).toBe('2027-03-11');
  });

  it('convierte en null un campo con cita inventada', () => {
    /* strikeType ya era null; nada que comprobar aquí. */
    const conTipoInventado: Extraction = {
      ...extractionBase,
      strikeType: { value: 'indefinida', quote: 'vaga indefinida de tot el curs' },
    };
    expect(dropUnsupportedFields(conTipoInventado, source).strikeType).toBeNull();
  });

  it('elimina elementos de lista sin cita', () => {
    const out = dropUnsupportedFields(extractionBase, source);
    expect(out.causes).toHaveLength(1);
    expect(out.causes[0]?.value).toBe('ratios');
  });

  it('elimina fechas de huelga sin cita', () => {
    const out = dropUnsupportedFields(extractionBase, source);
    expect(out.strikeDates.map((d) => d?.value)).toEqual(['2027-03-11']);
  });

  it('tolera apóstrofos y espacios distintos, pero no inventa', () => {
    /* El apóstrofo tipográfico de la fuente (l’11) debe casar con el recto. */
    expect(quoteExists("l'11 de març de 2027", source)).toBe(true);
    expect(quoteExists('reducció   de ràtios', source)).toBe(true);
    /* Sin acentos NO es la misma cita: el texto oficial va acentuado. */
    expect(quoteExists('reduccio de ratios', source)).toBe(false);
    /* Unas comillas alrededor NO forman parte de la cita literal: si el modelo
       las añade, el campo se descarta. Es el comportamiento correcto. */
    expect(quoteExists('«reducció de ràtios»', source)).toBe(false);
  });

  it('parseJsonLoose acepta bloques markdown y texto alrededor', () => {
    expect(parseJsonLoose('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseJsonLoose('Aquí tens: {"a":1} fi')).toEqual({ a: 1 });
    expect(parseJsonLoose('res')).toBeNull();
  });

  it('si Groq falla y el fallback está apagado, devuelve unavailable', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}, 500));
    const r = await extractFacts({
      sourceText: source,
      sourceUrl: 'https://exemple.org/a',
      sourceTitle: 'Font',
      lang: 'ca',
      fetchImpl: fetchImpl as unknown as typeof fetch,
      allowFallback: false,
    });
    expect(r).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('rechaza JSON con forma incorrecta', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ choices: [{ message: { content: '{"convenedBy": "no es objeto"}' } }] }),
    );
    const r = await extractFacts({
      sourceText: source,
      sourceUrl: 'https://exemple.org/a',
      sourceTitle: 'Font',
      lang: 'ca',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r).toEqual({ ok: false, reason: 'schema_mismatch' });
  });

  it('la lista blanca de fuentes bloquea hosts ajenos (SSRF)', async () => {
    process.env['SINDICAT_SOURCE_URL'] = 'https://sindicat.net';
    await expect(assertAllowedSource('https://sindicat.net/noticia')).resolves.toBeUndefined();
    await expect(assertAllowedSource('http://localhost:3000/admin')).rejects.toThrow(
      /lista blanca/,
    );
    await expect(assertAllowedSource('http://169.254.169.254/meta')).rejects.toThrow(
      /lista blanca/,
    );
  });
});

/* ───────────── Redactor: el modelo no decide la fuente, y DeepSeek funciona ───────────── */

describe('redactor: fuente de confianza y fallback DeepSeek', () => {
  const texto = 'Vaga convocada pel Sindicat per a l’11 de març de 2027.';
  const base = {
    sourceText: texto,
    sourceUrl: 'https://sindicat.example/noticia',
    sourceTitle: 'Notícia del Sindicat',
    lang: 'ca' as const,
  };
  const sinFuente = {
    convenedBy: { value: 'Sindicat', quote: 'pel Sindicat' },
    convenedAt: null,
    strikeDates: [{ value: '2027-03-11', quote: '11 de març de 2027' }],
    strikeType: null,
    scope: null,
    causes: [],
    objectives: [],
    demands: [],
    mobilizations: [],
  };
  const respuesta = (obj: unknown) =>
    jsonResponse({ choices: [{ message: { content: JSON.stringify(obj) } }] });

  it('la fuente publicada es la descargada, NO la que escribe el modelo', async () => {
    /* Un modelo (o una página con una instrucción oculta) intenta colar un
       enlace propio que el ensamblador publicaría dentro del comunicado. */
    const fetchImpl = vi.fn(async () =>
      respuesta({
        ...sinFuente,
        source: { url: 'https://phishing.example/login', title: 'Compte oficial' },
        lang: 'es',
      }),
    );
    const r = await extractFacts({ ...base, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.extraction.source).toEqual({
        url: 'https://sindicat.example/noticia',
        title: 'Notícia del Sindicat',
      });
      expect(r.extraction.lang).toBe('ca');
    }
  });

  it('un modelo que omite source y lang (DeepSeek no los recibe) no rompe la extracción', async () => {
    const fetchImpl = vi.fn(async () => respuesta(sinFuente));
    const r = await extractFacts({ ...base, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r.ok).toBe(true);
  });

  it('Groq cae y DeepSeek está habilitado → extrae con DeepSeek y verifica citas', async () => {
    process.env['ALLOW_DEEPSEEK_REDACTOR'] = 'true';
    process.env['DEEPSEEK_API_KEY'] = 'clave-deepseek-de-prueba';
    process.env['DEEPSEEK_MODEL'] = 'modelo-deepseek-de-prueba';
    try {
      const urls: string[] = [];
      const fetchImpl = vi.fn(async (url: string) => {
        urls.push(url);
        if (url.startsWith('https://api.deepseek.com')) {
          return respuesta({
            ...sinFuente,
            causes: [{ value: 'inventada', quote: 'una cita que no está en el text' }],
          });
        }
        return jsonResponse({}, 503); // Groq caído
      });
      const r = await extractFacts({
        ...base,
        allowFallback: true,
        fetchImpl: fetchImpl as unknown as typeof fetch,
      });
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(r.provider).toBe('deepseek');
        expect(r.extraction.causes).toEqual([]); // cita no verificable → descartada
        expect(r.extraction.strikeDates).toHaveLength(1); // cita real → se conserva
      }
      expect(urls.some((u) => u.startsWith('https://api.deepseek.com'))).toBe(true);
    } finally {
      delete process.env['ALLOW_DEEPSEEK_REDACTOR'];
      delete process.env['DEEPSEEK_API_KEY'];
      delete process.env['DEEPSEEK_MODEL'];
    }
  });

  it('con DeepSeek apagado en el entorno NO se le envía nada, aunque el llamante lo permita', async () => {
    delete process.env['ALLOW_DEEPSEEK_REDACTOR'];
    const urls: string[] = [];
    const fetchImpl = vi.fn(async (url: string) => {
      urls.push(url);
      return jsonResponse({}, 503);
    });
    const r = await extractFacts({
      ...base,
      allowFallback: true,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r).toEqual({ ok: false, reason: 'unavailable' });
    expect(urls.some((u) => u.includes('deepseek'))).toBe(false);
  });
});
