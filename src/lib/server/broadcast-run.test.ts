/**
 * broadcast-run.test.ts — la cola EJECUTADA, no solo leída.
 *
 * Los tests de forma (leer el archivo y buscar una cadena) se rompen cuando
 * alguien reformatea el código y pasan cuando alguien rompe la lógica sin
 * cambiar el texto. Este ejecuta `processBatch` de verdad sobre un doble que
 * entiende sus consultas.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { processBatch } from './broadcast';
import type { Db } from './db';

interface QRow {
  id: string;
  campaign: string;
  subscriber_public_id: string;
  lang: string;
  status: string;
  attempts: number;
}

/** Doble específico para la cola de difusión. */
function queueDb(rows: QRow[], subscribers: Array<{ public_id: string; email: string }>) {
  const quota = {
    used: 0,
    get cap() {
      return Number(process.env['BREVO_DAILY_CAP'] ?? '100');
    },
  };
  const db: Db = {
    execute: vi.fn(async (stmt: { sql: string; args?: readonly unknown[] }) => {
      const sql = stmt.sql.replace(/\s+/g, ' ').trim();
      const args = stmt.args ?? [];

      if (sql.startsWith('SELECT q.id')) {
        const campaign = String(args[0]);
        const limit = Number(args[2]);
        const out = rows
          .filter((r) => r.campaign === campaign && r.status === 'pending')
          .slice(0, limit)
          .map((r) => ({
            id: r.id,
            subscriber_public_id: r.subscriber_public_id,
            lang: r.lang,
            email: subscribers.find((s) => s.public_id === r.subscriber_public_id)?.email ?? '',
          }));
        return { rows: out, rowsAffected: 0 };
      }

      if (sql.includes("status = 'sending', attempts = attempts + 1")) {
        const r = rows.find((x) => x.id === args[0] && x.status === 'pending');
        if (!r) return { rows: [], rowsAffected: 0 };
        r.status = 'sending';
        r.attempts += 1;
        return { rows: [], rowsAffected: 1 };
      }
      if (sql.startsWith('SELECT 1 AS hit FROM subscribers WHERE public_id')) {
        const found = subscribers.some((s) => s.public_id === args[0]);
        return { rows: found ? [{ hit: 1 }] : [], rowsAffected: 0 };
      }
      if (sql.includes("status = 'sent'")) {
        /* args = [fecha, id]: el id es el SEGUNDO argumento. */
        const r = rows.find((x) => x.id === args[1]);
        if (r) r.status = 'sent';
        return { rows: [], rowsAffected: 1 };
      }
      if (sql.includes("status = 'unknown'")) {
        const r = rows.find((x) => x.id === args[0]);
        if (r) r.status = 'unknown';
        return { rows: [], rowsAffected: 1 };
      }
      if (sql.includes("status = 'skipped'")) {
        const r = rows.find((x) => x.id === args[0]);
        if (r) r.status = 'skipped';
        return { rows: [], rowsAffected: 1 };
      }
      if (sql.includes("SET status = 'failed'")) {
        /* OJO: args = [motivo, id]. El primer argumento NO es el id. */
        const r = rows.find((x) => x.id === args[1]);
        if (r) r.status = 'failed';
        return { rows: [], rowsAffected: 1 };
      }

      if (sql.includes("SET status = 'pending', attempts = attempts - 1")) {
        const r = rows.find((x) => x.id === args[0]);
        if (r) {
          r.status = 'pending';
          r.attempts -= 1;
        }
        return { rows: [], rowsAffected: 1 };
      }
      if (sql.startsWith('INSERT INTO email_quota')) {
        if (quota.used >= quota.cap) return { rows: [], rowsAffected: 0 };
        quota.used += 1;
        return { rows: [{ used: quota.used }], rowsAffected: 1 };
      }
      if (sql.includes('SELECT count(*) AS c FROM broadcast_queue')) {
        const c = rows.filter(
          (r) => r.campaign === args[0] && (r.status === 'pending' || r.status === 'sending'),
        ).length;
        return { rows: [{ c }], rowsAffected: 0 };
      }
      return { rows: [], rowsAffected: 0 };
    }),
  } as Db;
  return { db, quota };
}

const CAMPAIGN = {
  siteUrl: 'https://ccv.example.org',
  subject: (l: 'ca' | 'es') => (l === 'ca' ? 'Nou comunicat' : 'Nuevo comunicado'),
  html: (l: 'ca' | 'es', u: string) => `<p>${l} <a href="${u}">baixa</a></p>`,
  text: (l: 'ca' | 'es', u: string) => `${l} ${u}`,
};

const okFetch = (): typeof fetch =>
  vi.fn(async () => ({
    ok: true,
    status: 201,
    json: async () => ({ messageId: '<x@brevo>' }),
  })) as unknown as typeof fetch;

const SUBS = [
  { public_id: 's_a', email: 'a@example.com' },
  { public_id: 's_b', email: 'b@example.com' },
  { public_id: 's_c', email: 'c@example.com' },
];

beforeEach(() => {
  process.env['BREVO_API_KEY'] = 'clave-de-prueba';
  process.env['BREVO_SENDER_EMAIL'] = 'avisos@example.org';
  process.env['BREVO_DAILY_CAP'] = '100';
  process.env['TOKEN_HMAC_SECRET'] = 'secreto-de-prueba-para-tokens-0123456789';
});

describe('ejecución de la cola', () => {
  it('envía los pendientes y los marca', async () => {
    const rows: QRow[] = SUBS.map((s, i) => ({
      id: `q${i}`,
      campaign: 'c1',
      subscriber_public_id: s.public_id,
      lang: 'ca',
      status: 'pending',
      attempts: 0,
    }));
    const { db } = queueDb(rows, SUBS);

    const res = await processBatch({ ...CAMPAIGN, db, campaign: 'c1', fetchImpl: okFetch() });
    expect(res.sent).toBe(3);
    expect(res.remaining).toBe(0);
    expect(rows.every((r) => r.status === 'sent')).toBe(true);
  });

  it('REANUDACIÓN: un lote cortado no repite lo ya enviado', async () => {
    const rows: QRow[] = SUBS.map((s, i) => ({
      id: `q${i}`,
      campaign: 'c1',
      subscriber_public_id: s.public_id,
      lang: 'ca',
      /* El primero ya salió en el ciclo anterior. */
      status: i === 0 ? 'sent' : 'pending',
      attempts: i === 0 ? 1 : 0,
    }));
    const { db } = queueDb(rows, SUBS);

    const res = await processBatch({ ...CAMPAIGN, db, campaign: 'c1', fetchImpl: okFetch() });
    /* Solo los dos pendientes: el enviado no se vuelve a tocar. */
    expect(res.sent).toBe(2);
    expect(rows[0]?.status).toBe('sent');
  });

  it('un suscriptor dado de baja entre encolado y envío se SALTA (no se le envía)', async () => {
    const rows: QRow[] = [
      {
        id: 'q0',
        campaign: 'c1',
        subscriber_public_id: 's_borrado',
        lang: 'ca',
        status: 'pending',
        attempts: 0,
      },
    ];
    /* El suscriptor ya no existe. */
    const { db } = queueDb(rows, []);
    const fetchImpl = okFetch();

    const res = await processBatch({ ...CAMPAIGN, db, campaign: 'c1', fetchImpl });
    expect(res.sent).toBe(0);
    expect(rows[0]?.status).toBe('skipped');
    /* Y sobre todo: no se llamó a Brevo. */
    expect((fetchImpl as unknown as { mock: { calls: unknown[] } }).mock.calls).toHaveLength(0);
  });

  it('SIN CUOTA se detiene y deja el resto pendiente para mañana', async () => {
    process.env['BREVO_DAILY_CAP'] = '0';
    const rows: QRow[] = SUBS.map((s, i) => ({
      id: `q${i}`,
      campaign: 'c1',
      subscriber_public_id: s.public_id,
      lang: 'ca',
      status: 'pending',
      attempts: 0,
    }));
    const { db } = queueDb(rows, SUBS);

    const res = await processBatch({ ...CAMPAIGN, db, campaign: 'c1', fetchImpl: okFetch() });
    expect(res.sent).toBe(0);
    expect(res.remaining).toBe(3);
    expect(rows.every((r) => r.status === 'pending')).toBe(true);
  });

  it('un timeout ambiguo queda en unknown y NO se reintenta', async () => {
    const rows: QRow[] = [
      {
        id: 'q0',
        campaign: 'c1',
        subscriber_public_id: 's_a',
        lang: 'ca',
        status: 'pending',
        attempts: 0,
      },
    ];
    const { db } = queueDb(rows, SUBS);
    const fetchImpl = vi.fn(async () => {
      const e = new Error('abort');
      e.name = 'AbortError';
      throw e;
    }) as unknown as typeof fetch;

    const res = await processBatch({ ...CAMPAIGN, db, campaign: 'c1', fetchImpl });
    expect(res.ambiguous).toBe(1);
    expect(rows[0]?.status).toBe('unknown');
  });

  it('un rechazo definitivo queda en failed con el motivo', async () => {
    const rows: QRow[] = [
      {
        id: 'q0',
        campaign: 'c1',
        subscriber_public_id: 's_a',
        lang: 'ca',
        status: 'pending',
        attempts: 0,
      },
    ];
    const { db } = queueDb(rows, SUBS);
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 400,
      json: async () => ({}),
    })) as unknown as typeof fetch;

    const res = await processBatch({ ...CAMPAIGN, db, campaign: 'c1', fetchImpl });
    expect(res.failed).toBe(1);
    expect(rows[0]?.status).toBe('failed');
  });

  it('CONCURRENCIA: dos procesos no envían el mismo correo dos veces', async () => {
    const rows: QRow[] = [
      {
        id: 'q0',
        campaign: 'c1',
        subscriber_public_id: 's_a',
        lang: 'ca',
        status: 'pending',
        attempts: 0,
      },
    ];
    const { db } = queueDb(rows, SUBS);
    const fetchImpl = okFetch();

    const [a, b] = await Promise.all([
      processBatch({ ...CAMPAIGN, db, campaign: 'c1', fetchImpl }),
      processBatch({ ...CAMPAIGN, db, campaign: 'c1', fetchImpl }),
    ]);

    /* Solo uno gana la reclamación; el otro envía 0. */
    expect(a.sent + b.sent).toBe(1);
    expect((fetchImpl as unknown as { mock: { calls: unknown[] } }).mock.calls).toHaveLength(1);
  });
});
