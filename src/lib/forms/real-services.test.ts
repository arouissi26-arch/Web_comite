/**
 * real-services.test.ts — los servicios que hablan con el backend.
 *
 * POR QUÉ ESTE TEST EXISTE
 * La auditoría del Mensaje 3 encontró que los formularios del sitio estaban
 * conectados a SERVICIOS SIMULADOS: la web se veía terminada y no enviaba
 * nada. Este test fija las tres cosas que hacían falta para que eso no vuelva:
 *
 *   1. Los servicios REALES llaman a los endpoints correctos.
 *   2. El mock está disponible pero NO es lo que usa el sitio publicado.
 *   3. Nada de lo que se envía lleva datos de más.
 *
 * `fetch` se sustituye por uno simulado: cero llamadas de red reales.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  createApiChatProvider,
  createApiContactService,
  createSubscriptionService,
} from './real-services';
import { errorKey, postJson } from './http';

const realFetch = globalThis.fetch;
/* Un navegador mínimo con la respuesta de Turnstile ya resuelta. Sin ella, los
   servicios ni siquiera envían (ver `readTurnstileToken`). */
beforeEach(() => {
  /* Solo para los formularios con captcha; el chat no usa Turnstile. */
  if (!/suscripción|contacto|Turnstile/.test(expect.getState().currentTestName ?? '')) return;
  (globalThis as { document?: unknown }).document = {
    documentElement: { lang: 'ca' },
    querySelector: () => ({ value: 'token-de-prueba-0123456789' }),
  };
});
afterEach(() => {
  delete (globalThis as { document?: unknown }).document;
  globalThis.fetch = realFetch;
  vi.restoreAllMocks();
});

/** Sustituye fetch y apunta lo que se le manda. */
function stubFetch(status: number, body: unknown) {
  const seen: Array<{ url: string; init: RequestInit }> = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    seen.push({ url, init });
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;
  return seen;
}

describe('postJson: nunca lanza, siempre devuelve un valor', () => {
  it('devuelve ok con un 200 y ok:true', async () => {
    stubFetch(200, { ok: true, state: 'pending' });
    const out = await postJson<{ state: string }>('/api/x', { a: 1 });
    expect(out.ok).toBe(true);
  });

  it('un 400 con campos devuelve los campos', async () => {
    stubFetch(400, { ok: false, code: 'invalid_input', fields: { email: 'invalid' } });
    const out = await postJson('/api/x', {});
    expect(out).toEqual({
      ok: false,
      status: 400,
      code: 'invalid_input',
      fields: { email: 'invalid' },
    });
  });

  it('un fallo de red llega como código, no como excepción', async () => {
    globalThis.fetch = (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch;
    const out = await postJson('/api/x', {});
    expect(out).toEqual({ ok: false, status: 0, code: 'network' });
  });

  it('una respuesta que no es JSON no rompe nada', async () => {
    globalThis.fetch = (async () =>
      new Response('<html>502</html>', { status: 502 })) as typeof fetch;
    const out = await postJson('/api/x', {});
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.code).toBe('bad_response');
  });

  it('no manda cookies ni cachea', async () => {
    const seen = stubFetch(200, { ok: true });
    await postJson('/api/x', {});
    expect(seen[0]?.init.credentials).toBe('omit');
    expect(seen[0]?.init.cache).toBe('no-store');
  });
});

describe('suscripción: llama a /api/subscribe', () => {
  it('manda email, lang, ageConfirmed y token de Turnstile', async () => {
    const seen = stubFetch(200, { ok: true, state: 'pending' });
    const out = await createSubscriptionService().request('familia@example.org');

    expect(out).toBe('pending');
    expect(seen[0]?.url).toBe('/api/subscribe');
    const sent = JSON.parse(String(seen[0]?.init.body)) as Record<string, unknown>;
    expect(sent['email']).toBe('familia@example.org');
    expect(sent['ageConfirmed']).toBe(true);
    expect(sent).toHaveProperty('turnstileToken');
    /* No se manda nada que el backend no pida. */
    expect(Object.keys(sent).sort()).toEqual(['ageConfirmed', 'email', 'lang', 'turnstileToken']);
  });

  it('si el backend NO dice pending, no se da por bueno', async () => {
    /* Un `confirmed` en el alta significaría que se ha saltado el double
       opt-in: se trata como error en vez de mentir al usuario. */
    stubFetch(200, { ok: true, state: 'confirmed' });
    expect(await createSubscriptionService().request('a@b.es')).toBe('error');
  });

  it('un captcha fallido NO devuelve éxito', async () => {
    stubFetch(400, { ok: false, code: 'captcha_failed' });
    expect(await createSubscriptionService().request('a@b.es')).toBe('captcha');
  });

  it('cada fallo se distingue: ya no todo es «el enlace ha caducado»', async () => {
    stubFetch(503, { ok: false, code: 'service_unavailable' });
    expect(await createSubscriptionService().request('a@b.es')).toBe('unavailable');
    stubFetch(429, { ok: false, code: 'rate_limited' });
    expect(await createSubscriptionService().request('a@b.es')).toBe('rate');
    stubFetch(500, { ok: false });
    expect(await createSubscriptionService().request('a@b.es')).toBe('error');
  });

  it('NO devuelve correo en el resultado (solo un estado)', async () => {
    stubFetch(200, { ok: true, state: 'pending' });
    const out = await createSubscriptionService().request('familia@example.org');
    expect(typeof out).toBe('string');
    expect(String(out)).not.toContain('@');
  });
});

describe('contacto: llama a /api/contact', () => {
  it('manda los cuatro campos y el idioma', async () => {
    const seen = stubFetch(200, { ok: true, message: 'sent' });
    const out = await createApiContactService().send({
      name: 'Familia Exemple',
      email: 'familia@example.org',
      subject: 'procedure',
      message: 'Voldria saber com justificar una absència.',
    });

    expect(out.ok).toBe(true);
    expect(seen[0]?.url).toBe('/api/contact');
    const sent = JSON.parse(String(seen[0]?.init.body)) as Record<string, unknown>;
    expect(sent['subject']).toBe('procedure');
    expect(Object.keys(sent).sort()).toEqual([
      'email',
      'lang',
      'message',
      'name',
      'subject',
      'turnstileToken',
    ]);
  });

  it('un error del servidor se devuelve con su código, sin inventar texto', async () => {
    stubFetch(429, { ok: false, code: 'rate_limited' });
    const out = await createApiContactService().send({
      name: 'X Y',
      email: 'a@b.es',
      subject: 'other',
      message: 'Mensaje suficientemente largo como para pasar.',
    });
    expect(out.ok).toBe(false);
    expect(out.message).toBe('rate_limited');
  });
});

describe('chat: llama a /api/chat y NO clasifica en el navegador', () => {
  const hints = {
    emptyInput: 'Escribe algo.',
    unavailable: 'No disponible.',
    rateLimited: 'Espera.',
    captcha: 'Captcha.',
  };

  it('manda el mensaje y recibe la respuesta del servidor', async () => {
    const seen = stubFetch(200, { ok: true, text: 'Resposta del servidor.', refused: false });
    const out = await createApiChatProvider({ hints }).send('hola', []);

    expect(out.text).toBe('Resposta del servidor.');
    expect(out.guard).toBeNull();
    expect(seen[0]?.url).toBe('/api/chat');
  });

  it('si el servidor dice «refused», se marca el guardarraíl', async () => {
    stubFetch(200, { ok: true, text: 'No puedo.', refused: true, reason: 'legal' });
    const out = await createApiChatProvider({ hints }).send('¿me pueden sancionar?', []);
    expect(out.guard).toBe('legal');
  });

  it('el historial que se manda nunca pasa de 6 (el servidor lo rechazaría)', async () => {
    const seen = stubFetch(200, { ok: true, text: 'ok', refused: false });
    const p = createApiChatProvider({ hints });
    for (let i = 0; i < 10; i++) await p.send(`pregunta ${i}`, []);

    for (const call of seen) {
      const sent = JSON.parse(String(call.init.body)) as { history: unknown[] };
      expect(sent.history.length).toBeLessThanOrEqual(6);
    }
  });

  it('un 429 dice «espera», no «no disponible»', async () => {
    stubFetch(429, { ok: false, code: 'rate_limited' });
    const out = await createApiChatProvider({ hints }).send('hola', []);
    expect(out.text).toBe(hints.rateLimited);
  });

  it('la entrada vacía no sale a la red', async () => {
    const seen = stubFetch(200, { ok: true, text: 'ok' });
    const out = await createApiChatProvider({ hints }).send('   ', []);
    expect(out.text).toBe(hints.emptyInput);
    expect(seen).toHaveLength(0);
  });
});

describe('errorKey: el código del servidor se traduce a clave de diccionario', () => {
  it('mapea los códigos conocidos', () => {
    expect(errorKey('captcha_failed')).toBe('captcha');
    expect(errorKey('rate_limited')).toBe('rate');
    expect(errorKey('service_unavailable')).toBe('unavailable');
    expect(errorKey('network')).toBe('network');
  });

  it('un código desconocido cae en «generic», no revienta', () => {
    expect(errorKey('algo_nuevo_del_futuro')).toBe('generic');
  });
});

describe('el sitio publicado NO usa los mocks', () => {
  it('los tres componentes usan los servicios reales', () => {
    const sub = readFileSync('src/components/pages/SubscribePage.astro', 'utf8');
    const contact = readFileSync('src/components/pages/ContactPage.astro', 'utf8');
    const chat = readFileSync('src/components/pages/ChatPage.astro', 'utf8');

    expect(sub).toMatch(/createSubscriptionService\(\)/);
    expect(sub).not.toMatch(/=\s*createMockSubscriptionService\(/);

    expect(contact).toMatch(/createApiContactService\(\)/);
    expect(contact).not.toMatch(/=\s*createMockContactService\(/);

    expect(chat).toMatch(/createApiChatProvider\(/);
    /* Se busca la LLAMADA, no el nombre: el comentario explica qué había
       antes y menciona `createSimulatedProvider` de forma legítima. */
    expect(chat).not.toMatch(/=\s*createSimulatedProvider\(/);
  });

  it('los mocks siguen existiendo (para pruebas de UI y la demo)', () => {
    const mocks = readFileSync('src/lib/forms/services.ts', 'utf8');
    expect(mocks).toMatch(/createMockSubscriptionService/);
    expect(mocks).toMatch(/createMockContactService/);
  });

  it('los tres formularios llevan el widget de Turnstile', () => {
    for (const f of ['SubscribePage', 'ContactPage', 'ChatPage']) {
      const src = readFileSync(`src/components/pages/${f}.astro`, 'utf8');
      expect(src, `${f} no monta Turnstile`).toMatch(/<Turnstile/);
    }
  });

  it('readTurnstileToken lee el campo que rellena Cloudflare', () => {
    const src = readFileSync('src/lib/forms/real-services.ts', 'utf8');
    expect(src).toContain('cf-turnstile-response');
  });
});

describe('sin respuesta de Turnstile no se envía nada', () => {
  it('la suscripción devuelve «captcha» sin llamar al servidor', async () => {
    const seen = stubFetch(200, { ok: true, state: 'pending' });
    (globalThis as { document?: unknown }).document = {
      documentElement: { lang: 'ca' },
      querySelector: () => null,
    };
    expect(await createSubscriptionService().request('a@b.es')).toBe('captcha');
    expect(seen).toHaveLength(0);
  });
  it('el contacto devuelve captcha_failed sin llamar al servidor', async () => {
    const seen = stubFetch(200, { ok: true, message: 'sent' });
    (globalThis as { document?: unknown }).document = {
      documentElement: { lang: 'ca' },
      querySelector: () => null,
    };
    const out = await createApiContactService().send({
      name: 'A',
      email: 'a@b.es',
      subject: 's',
      message: 'mensaje de prueba largo',
    } as never);
    expect(out).toMatchObject({ ok: false, message: 'captcha_failed' });
    expect(seen).toHaveLength(0);
  });
});

describe('el pase de Turnstile es de un solo uso', () => {
  afterEach(() => {
    delete (globalThis as { window?: unknown }).window;
  });

  it('contacto y suscripción piden uno nuevo después de cada Turnstile enviado', async () => {
    const reset = vi.fn();
    (globalThis as { window?: unknown }).window = { turnstile: { reset } };

    stubFetch(503, { ok: false, code: 'service_unavailable' });
    await createApiContactService().send({
      name: 'Ana',
      email: 'a@b.es',
      subject: 'other',
      message: 'mensaje de prueba largo',
    } as never);
    expect(reset).toHaveBeenCalledTimes(1);

    await createSubscriptionService().request('a@b.es');
    expect(reset).toHaveBeenCalledTimes(2);
  });
});
