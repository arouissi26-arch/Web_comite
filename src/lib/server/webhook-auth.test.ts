/**
 * webhook-auth.test.ts — EJECUTA los handlers, no los lee.
 *
 * La auditoría pide comprobar que un fallo de autenticación NO modifica datos.
 * Leer el código y ver un `if` no lo demuestra: hay que llamar al handler con
 * un secreto malo y comprobar que la base no recibió ni una escritura.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as telegramPost } from '../../pages/api/webhooks/telegram';
import { POST as emailPost } from '../../pages/api/webhooks/email';
import { createMemoryDb } from './testing/memory-db';
import type { Db } from './db';
import type * as DbModule from './db';

let db: ReturnType<typeof createMemoryDb>;
let writes: string[];

/* El handler llama a `getDb()`; se intercepta para usar el doble. */
vi.mock('./db', async () => {
  const actual = await vi.importActual<typeof DbModule>('./db');
  return { ...actual, getDb: () => currentDb };
});

let currentDb: Db;

beforeEach(() => {
  db = createMemoryDb();
  writes = [];
  currentDb = new Proxy(db, {
    get(target, prop) {
      if (prop === 'execute') {
        return async (stmt: { sql: string }) => {
          /* Solo se registran las ESCRITURAS. */
          if (!/^\s*SELECT/i.test(stmt.sql)) writes.push(stmt.sql.slice(0, 40));
          return target.execute(stmt as never);
        };
      }
      const value = Reflect.get(target, prop);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  }) as Db;
});

const ctx = (request: Request, url = 'https://ccv.example.org/api/webhooks/email'): never =>
  ({ request, url: new URL(url), locals: {}, cookies: { get: () => undefined } }) as never;

describe('Telegram', () => {
  beforeEach(() => {
    process.env['TELEGRAM_WEBHOOK_SECRET'] = 'secreto-webhook-de-prueba-1234567890';
    process.env['TELEGRAM_ALLOWED_USER_IDS'] = '111222333';
  });

  const update = (over: Record<string, unknown> = {}): string =>
    JSON.stringify({
      update_id: 9001,
      callback_query: {
        id: 'cb1',
        from: { id: 111222333 },
        message: { chat: { id: 111222333, type: 'private' } },
        data: 'a:d1',
        ...over,
      },
    });

  it('SIN cabecera secreta → 401 y CERO escrituras', async () => {
    const res = await telegramPost(
      ctx(new Request('https://x/', { method: 'POST', body: update() })),
    );
    expect(res.status).toBe(401);
    expect(writes).toHaveLength(0);
  });

  it('secreto INCORRECTO → 401 y CERO escrituras', async () => {
    const res = await telegramPost(
      ctx(
        new Request('https://x/', {
          method: 'POST',
          body: update(),
          headers: { 'x-telegram-bot-api-secret-token': 'otro-secreto' },
        }),
      ),
    );
    expect(res.status).toBe(401);
    expect(writes).toHaveLength(0);
  });

  it('secreto de LONGITUD DISTINTA → 401 sin romper (comparación segura)', async () => {
    const res = await telegramPost(
      ctx(
        new Request('https://x/', {
          method: 'POST',
          body: update(),
          headers: { 'x-telegram-bot-api-secret-token': 'x' },
        }),
      ),
    );
    expect(res.status).toBe(401);
    expect(writes).toHaveLength(0);
  });

  it('usuario NO autorizado → 200 (Telegram no reintenta) y CERO escrituras', async () => {
    const res = await telegramPost(
      ctx(
        new Request('https://x/', {
          method: 'POST',
          body: update({ from: { id: 999 } }),
          headers: { 'x-telegram-bot-api-secret-token': 'secreto-webhook-de-prueba-1234567890' },
        }),
      ),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ignored?: string };
    expect(body.ignored).toBe('not_authorized');
    expect(writes).toHaveLength(0);
  });

  it('chat de GRUPO → rechazado aunque el usuario esté autorizado', async () => {
    const res = await telegramPost(
      ctx(
        new Request('https://x/', {
          method: 'POST',
          body: update({ message: { chat: { id: -100, type: 'group' } } }),
          headers: { 'x-telegram-bot-api-secret-token': 'secreto-webhook-de-prueba-1234567890' },
        }),
      ),
    );
    const body = (await res.json()) as { ignored?: string };
    expect(body.ignored).toBe('not_authorized');
    expect(writes).toHaveLength(0);
  });

  it('SIN secreto configurado en el entorno → falla cerrado, no abre', async () => {
    delete process.env['TELEGRAM_WEBHOOK_SECRET'];
    const res = await telegramPost(
      ctx(
        new Request('https://x/', {
          method: 'POST',
          body: update(),
          headers: { 'x-telegram-bot-api-secret-token': '' },
        }),
      ),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok?: boolean };
    expect(body.ok).toBe(false);
    expect(writes).toHaveLength(0);
  });

  it('evento VÁLIDO de vista previa → 200 y NO muta el borrador', async () => {
    const res = await telegramPost(
      ctx(
        new Request('https://x/', {
          method: 'POST',
          body: update({ data: 'v:d1' }),
          headers: { 'x-telegram-bot-api-secret-token': 'secreto-webhook-de-prueba-1234567890' },
        }),
      ),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { action?: string };
    expect(body.action).toBe('preview');
    /* Solo se escribe el reclamo del update, ninguna mutación del borrador. */
    expect(writes.every((w) => w.includes('processed_webhooks'))).toBe(true);
  });
});

describe('Brevo', () => {
  beforeEach(() => {
    process.env['BREVO_WEBHOOK_SECRET'] = 'secreto-brevo-de-prueba-1234567890';
  });

  const event = JSON.stringify([{ event: 'hard_bounce', email: 'a@b.com', 'message-id': 'm1' }]);

  it('SIN secreto → 401 y CERO escrituras', async () => {
    const res = await emailPost(ctx(new Request('https://x/', { method: 'POST', body: event })));
    expect(res.status).toBe(401);
    expect(writes).toHaveLength(0);
  });

  it('secreto en QUERY inválido → 401 y CERO escrituras', async () => {
    const res = await emailPost(
      ctx(
        new Request('https://x/', { method: 'POST', body: event }),
        'https://ccv.example.org/api/webhooks/email?secret=malo',
      ),
    );
    expect(res.status).toBe(401);
    expect(writes).toHaveLength(0);
  });

  it('secreto en CABECERA válido → procesa (200) y suprime', async () => {
    const res = await emailPost(
      ctx(
        new Request('https://x/', {
          method: 'POST',
          body: event,
          headers: { 'x-ccv-webhook-secret': 'secreto-brevo-de-prueba-1234567890' },
        }),
      ),
    );
    expect(res.status).toBe(200);
    expect(writes.length).toBeGreaterThan(0);
    expect(db.tables.suppressions.size).toBe(1);
  });

  it('sin BREVO_WEBHOOK_SECRET configurado → 401 (falla cerrado)', async () => {
    delete process.env['BREVO_WEBHOOK_SECRET'];
    const res = await emailPost(
      ctx(
        new Request('https://x/', {
          method: 'POST',
          body: event,
          headers: { 'x-ccv-webhook-secret': 'cualquiera' },
        }),
      ),
    );
    expect(res.status).toBe(401);
    expect(writes).toHaveLength(0);
  });
});
