/**
 * deepseek-isolation.test.ts — DINÁMICO, no solo estático.
 *
 * `architecture.test.ts` prueba el grafo de imports. Este prueba las LLAMADAS:
 * se cuenta cada `fetch` que sale durante una respuesta del chat y se comprueba
 * que ninguna va a api.deepseek.com. Un import puede estar limpio y una URL
 * estar escrita a mano; solo contando las peticiones se descarta.
 *
 * Se simulan todos los fallos que el contrato enumera: 429, 500, timeout,
 * modelo inexistente, credenciales ausentes y breaker abierto.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answerWithModel } from './chat';
import { createMemoryDb } from '../testing/memory-db';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BASE = {
  db: createMemoryDb(),
  message: 'Quin és el punt de concentració?',
  lang: 'ca' as const,
  history: [],
  context: '[comunicats/ccv-2027-001] Nota\nLa concentració és a la plaça.',
  knownSourceIds: new Set(['comunicats/ccv-2027-001']),
  breaker: { failures: 0, openedAt: null },
  apiKey: 'clave-de-prueba',
};

/** Espía TODAS las URLs pedidas, sea cual sea la respuesta. */
function spyFetch(handler: () => Promise<Response> | Response) {
  const urls: string[] = [];
  const impl = vi.fn(async (url: string | URL | Request) => {
    urls.push(typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url);
    return handler();
  }) as unknown as typeof fetch;
  return { impl, urls };
}

const okJson = (payload: unknown): Response =>
  ({
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content: JSON.stringify(payload) } }] }),
  }) as unknown as Response;

const VALID = {
  answer: 'La concentració és a la plaça.',
  isAnsweredByContext: true,
  isLegitimateSchoolQuestion: true,
  sourceIds: ['comunicats/ccv-2027-001'],
  anonymizedTopicSummary: 'punt concentracio',
};

beforeEach(() => {
  process.env['GROQ_MODEL'] = 'modelo-de-prueba';
  process.env['GROQ_API_KEY'] = 'clave-de-prueba';
  process.env['ALLOW_DEEPSEEK_REDACTOR'] = 'true';
  process.env['DEEPSEEK_API_KEY'] = 'clave-deepseek-de-prueba';
  process.env['DEEPSEEK_MODEL'] = 'modelo-de-prueba';
});

describe('el chat NUNCA llama a DeepSeek, pase lo que pase', () => {
  const escenarios: Array<[string, () => Promise<Response> | Response]> = [
    ['Groq responde 200 válido', () => okJson(VALID)],
    [
      'Groq responde 429',
      () => ({ ok: false, status: 429, json: async () => ({}) }) as unknown as Response,
    ],
    [
      'Groq responde 500',
      () => ({ ok: false, status: 500, json: async () => ({}) }) as unknown as Response,
    ],
    [
      'Groq hace timeout',
      () => {
        const e = new Error('abort');
        e.name = 'AbortError';
        throw e;
      },
    ],
    [
      'Groq devuelve basura',
      () => ({ ok: true, status: 200, json: async () => ({}) }) as unknown as Response,
    ],
  ];

  for (const [nombre, handler] of escenarios) {
    it(`${nombre} → cero peticiones a deepseek`, async () => {
      const { impl, urls } = spyFetch(handler);
      await answerWithModel({ ...BASE, fetchImpl: impl });
      expect(urls.filter((u) => /deepseek/i.test(u))).toEqual([]);
    });
  }

  it('modelo inexistente (Groq 404) → cero peticiones a deepseek', async () => {
    const { impl, urls } = spyFetch(
      () => ({ ok: false, status: 404, json: async () => ({}) }) as unknown as Response,
    );
    await answerWithModel({ ...BASE, fetchImpl: impl });
    expect(urls.filter((u) => /deepseek/i.test(u))).toEqual([]);
  });

  it('credenciales ausentes → cero peticiones a deepseek', async () => {
    delete process.env['GROQ_API_KEY'];
    const { impl, urls } = spyFetch(() => okJson(VALID));
    const out = await answerWithModel({ ...BASE, fetchImpl: impl, apiKey: undefined });
    expect(out.kind).toBe('service_unavailable');
    expect(urls.filter((u) => /deepseek/i.test(u))).toEqual([]);
  });

  it('breaker abierto → ni siquiera sale una petición', async () => {
    const { impl, urls } = spyFetch(() => okJson(VALID));
    await answerWithModel({
      ...BASE,
      fetchImpl: impl,
      breaker: { failures: 3, openedAt: Date.now() },
      nowMs: Date.now(),
    });
    expect(urls).toEqual([]);
  });

  it('con DeepSeek TOTALMENTE habilitado en el entorno, el chat sigue sin usarlo', async () => {
    /* Esta es la prueba que importa: las variables están puestas y aun así el
       chat no tiene ninguna vía hacia DeepSeek. */
    const { impl, urls } = spyFetch(
      () => ({ ok: false, status: 500, json: async () => ({}) }) as unknown as Response,
    );
    await answerWithModel({ ...BASE, fetchImpl: impl });
    expect(urls.filter((u) => /deepseek/i.test(u))).toEqual([]);
  });
});

describe('el detector del Sindicat no puede usar DeepSeek', () => {
  const src = readFileSync('scripts/detect-sindicat.mts', 'utf8');

  it('no importa el redactor', () => {
    expect(src).not.toMatch(/from\s+['"][^'"]*redactor/);
  });

  it('no importa el cliente de DeepSeek', () => {
    expect(src).not.toMatch(/from\s+['"][^'"]*deepseek/);
  });

  it('no contiene la URL ni el nombre del modelo', () => {
    expect(src).not.toMatch(/api\.deepseek\.com/);
    expect(src).not.toMatch(/DEEPSEEK_API_KEY/);
  });

  it('el workflow tampoco lo declara', () => {
    const yml = readFileSync('.github/workflows/sindicat-detector.yml', 'utf8');
    const envLines = yml
      .split('\n')
      .filter((l) => l.trim().startsWith('DEEPSEEK') || l.includes('DEEPSEEK_API_KEY:'));
    expect(envLines).toEqual([]);
  });
});

describe('DeepSeek: solo el redactor, y solo con todas las condiciones', () => {
  it('con ALLOW_DEEPSEEK_REDACTOR=false el cliente se niega', async () => {
    const { readConfig } = await import('./deepseek');
    process.env['ALLOW_DEEPSEEK_REDACTOR'] = 'false';
    expect(readConfig()).toBeNull();
    process.env['ALLOW_DEEPSEEK_REDACTOR'] = 'true';
    expect(readConfig()).not.toBeNull();
  });

  it('con el interruptor en true pero SIN clave, se niega igual', async () => {
    const { readConfig } = await import('./deepseek');
    process.env['ALLOW_DEEPSEEK_REDACTOR'] = 'true';
    delete process.env['DEEPSEEK_API_KEY'];
    expect(readConfig()).toBeNull();
  });
});

describe('ningún identificador de modelo Groq está escrito en el código', () => {
  /** Modelos reales de Groq que NO deben aparecer hardcodeados. */
  const CONOCIDOS =
    /(llama-?3|llama-?4|mixtral|gemma-?[27]|qwen-?[23]|deepseek-r1|whisper-?large|compound-beta)/i;

  function sources(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) sources(full, out);
      else if (/\.(ts|mts|mjs)$/.test(name)) out.push(full);
    }
    return out;
  }

  const files = [...sources('src'), ...sources('scripts')].filter((f) => !f.endsWith('.test.ts'));

  it('hay archivos que revisar', () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it('ningún archivo de producción contiene un id de modelo Groq', () => {
    const offenders: string[] = [];
    for (const file of files) {
      const src = readFileSync(file, 'utf8');
      /* Se ignoran comentarios: documentar «ejemplo: llama-3» no es usarlo. */
      const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      if (CONOCIDOS.test(code)) offenders.push(file);
    }
    expect(offenders).toEqual([]);
  });
});
