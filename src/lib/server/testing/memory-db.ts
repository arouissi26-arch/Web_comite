/**
 * testing/memory-db.ts — doble de `Db` que entiende las consultas REALES.
 *
 * POR QUÉ NO SE MOCKEA EL SERVICIO
 * Un mock de `startSubscription` no probaría nada: los bugs que importan están
 * en el SQL (una condición WHERE que falta, un ON CONFLICT mal puesto). Este
 * doble interpreta las sentencias concretas que usa el código, y si aparece
 * una que no conoce, LANZA: mejor un test roto que un test que pasa sin
 * comprobar nada.
 *
 * No es un SQL completo: cubre exactamente lo que usan subscriptions.ts y
 * email.ts. Los cambios en esas consultas obligan a tocar este archivo, y eso
 * es intencionado.
 */
import type { Db } from '../db';

type Row = Record<string, unknown>;

export interface MemoryDb extends Db {
  readonly tables: {
    subscribers: Map<string, Row>;
    suppressions: Map<string, Row>;
    processed_webhooks: Map<string, Row>;
    email_quota: Map<string, Row>;
    email_sends: Map<string, Row>;
    brevo_event_hashes: Map<string, Row>;
  };
  readonly queries: string[];
  reset(): void;
}

export function createMemoryDb(): MemoryDb {
  const subscribers = new Map<string, Row>();
  const suppressions = new Map<string, Row>();
  const processed = new Map<string, Row>();
  const quota = new Map<string, Row>();
  const sends = new Map<string, Row>();
  const hashes = new Map<string, Row>();
  const queries: string[] = [];

  function reset(): void {
    subscribers.clear();
    suppressions.clear();
    processed.clear();
    quota.clear();
    sends.clear();
    hashes.clear();
    queries.length = 0;
  }

  const findSub = (predicate: (r: Row) => boolean): Row | undefined =>
    [...subscribers.values()].find(predicate);

  async function execute(stmt: { sql: string; args?: readonly unknown[] }) {
    const sql = stmt.sql.replace(/\s+/g, ' ').trim();
    const args = (stmt.args ?? []) as unknown[];
    queries.push(sql);

    /* ── subscribers ───────────────────────────────────────────────────── */
    if (sql.startsWith('SELECT 1 AS hit FROM suppressions WHERE email_hash')) {
      const row = suppressions.get(String(args[0]));
      return { rows: row ? [{ hit: 1 }] : [], rowsAffected: 0 };
    }

    if (sql.startsWith('SELECT public_id, status, lang FROM subscribers WHERE email')) {
      const row = findSub((r) => r['email'] === args[0]);
      return { rows: row ? [{ ...row }] : [], rowsAffected: 0 };
    }

    if (sql.startsWith('SELECT public_id, email_hash FROM subscribers WHERE unsub_token_hash')) {
      const row = findSub((r) => r['unsub_token_hash'] === args[0]);
      return { rows: row ? [{ ...row }] : [], rowsAffected: 0 };
    }

    if (sql.startsWith('SELECT public_id FROM subscribers WHERE email_hash')) {
      const row = findSub((r) => r['email_hash'] === args[0]);
      return { rows: row ? [{ public_id: row['public_id'] }] : [], rowsAffected: 0 };
    }

    if (
      sql.startsWith('SELECT status, confirm_expires_at FROM subscribers WHERE confirm_token_hash')
    ) {
      const row = findSub((r) => r['confirm_token_hash'] === args[0]);
      return {
        rows: row ? [{ status: row['status'], confirm_expires_at: row['confirm_expires_at'] }] : [],
        rowsAffected: 0,
      };
    }

    if (sql.startsWith('SELECT 1 AS hit FROM subscribers WHERE confirm_token_hash IS NULL')) {
      const row = findSub((r) => r['confirm_token_hash'] === null && r['status'] === args[0]);
      return { rows: row ? [{ hit: 1 }] : [], rowsAffected: 0 };
    }

    if (sql.startsWith('INSERT INTO subscribers')) {
      const [public_id, email, email_hash, lang, confirm_hash, expires, unsub_hash, created_at] =
        args;
      if (findSub((r) => r['email'] === email))
        throw new Error('UNIQUE constraint failed: subscribers.email');
      subscribers.set(String(public_id), {
        public_id,
        email,
        email_hash,
        lang,
        status: 'pending',
        consent_age_confirmed: 1,
        confirm_token_hash: confirm_hash,
        confirm_expires_at: expires,
        unsub_token_hash: unsub_hash,
        unsub_key_id: 'v1',
        created_at,
        confirmed_at: null,
      });
      return { rows: [], rowsAffected: 1 };
    }

    if (sql.startsWith('UPDATE subscribers SET confirm_token_hash')) {
      const [hash, expires, lang, publicId] = args;
      const row = subscribers.get(String(publicId));
      if (!row || row['status'] !== 'pending') return { rows: [], rowsAffected: 0 };
      row['confirm_token_hash'] = hash;
      row['confirm_expires_at'] = expires;
      row['lang'] = lang;
      return { rows: [], rowsAffected: 1 };
    }

    if (sql.startsWith('UPDATE subscribers SET status =') && sql.includes("status = 'confirmed'")) {
      const [nowIso, hash, nowIso2] = args;
      const row = findSub(
        (r) =>
          r['confirm_token_hash'] === hash &&
          r['status'] === 'pending' &&
          String(r['confirm_expires_at']) > String(nowIso2),
      );
      if (!row) return { rows: [], rowsAffected: 0 };
      row['status'] = 'confirmed';
      row['confirmed_at'] = nowIso;
      row['confirm_token_hash'] = null;
      row['confirm_expires_at'] = null;
      return { rows: [], rowsAffected: 1 };
    }

    if (sql.startsWith('DELETE FROM subscribers WHERE public_id')) {
      const ok = subscribers.delete(String(args[0]));
      return { rows: [], rowsAffected: ok ? 1 : 0 };
    }

    if (sql.startsWith('DELETE FROM subscribers WHERE email_hash')) {
      const row = findSub((r) => r['email_hash'] === args[0]);
      if (!row) return { rows: [], rowsAffected: 0 };
      subscribers.delete(String(row['public_id']));
      return { rows: [], rowsAffected: 1 };
    }

    /* ── suppressions ──────────────────────────────────────────────────── */
    if (sql.startsWith('INSERT INTO suppressions')) {
      const [email_hash, reason, created_at] = args;
      if (suppressions.has(String(email_hash))) return { rows: [], rowsAffected: 0 };
      suppressions.set(String(email_hash), { email_hash, reason, created_at });
      return { rows: [], rowsAffected: 1 };
    }

    /* ── webhooks ──────────────────────────────────────────────────────── */
    if (sql.startsWith('SELECT 1 AS hit FROM brevo_event_hashes')) {
      return { rows: hashes.has(String(args[0])) ? [{ hit: 1 }] : [], rowsAffected: 0 };
    }
    if (sql.startsWith('INSERT OR IGNORE INTO brevo_event_hashes')) {
      const exists = hashes.has(String(args[0]));
      if (!exists) hashes.set(String(args[0]), { event_hash: args[0] });
      return { rows: [], rowsAffected: exists ? 0 : 1 };
    }
    if (sql.startsWith('SELECT 1 AS hit FROM processed_webhooks')) {
      const key = `${String(args[0])}|${String(args[1])}`;
      return { rows: processed.has(key) ? [{ hit: 1 }] : [], rowsAffected: 0 };
    }
    /* `INSERT OR IGNORE` y `INSERT … ON CONFLICT DO NOTHING` devuelven ambos
       rowsAffected = 0 si la fila ya existía: es lo que permite reclamar un
       evento de forma atómica sin un SELECT previo. */
    if (
      sql.startsWith('INSERT OR IGNORE INTO processed_webhooks') ||
      sql.startsWith('INSERT INTO processed_webhooks')
    ) {
      const key = `${String(args[0])}|${String(args[1])}`;
      const exists = processed.has(key);
      if (!exists) processed.set(key, { provider: args[0], event_id: args[1] });
      return { rows: [], rowsAffected: exists ? 0 : 1 };
    }

    /* ── cuota ─────────────────────────────────────────────────────────── */
    if (sql.startsWith('INSERT INTO email_quota')) {
      const [day, cap] = args;
      const row = quota.get(String(day)) ?? { day_date: day, used: 0 };
      const used = Number(row['used']);
      if (used >= Number(cap)) return { rows: [], rowsAffected: 0 };
      row['used'] = used + 1;
      quota.set(String(day), row);
      return { rows: [{ used: row['used'] }], rowsAffected: 1 };
    }
    if (sql.startsWith('SELECT used FROM email_quota')) {
      const row = quota.get(String(args[0]));
      return { rows: row ? [{ used: row['used'] }] : [], rowsAffected: 0 };
    }

    /* ── email_sends ───────────────────────────────────────────────────── */
    if (sql.startsWith('INSERT INTO email_sends')) {
      const key = `${String(args[0])}|${String(args[1])}`;
      const exists = sends.has(key);
      if (!exists) {
        sends.set(key, {
          campaign_key: args[0],
          subscriber_public_id: args[1],
          lang: args[2],
          status: args[3],
          attempted_at: args[5] ?? null,
        });
      }
      return { rows: [], rowsAffected: exists ? 0 : 1 };
    }
    if (sql.startsWith('UPDATE email_sends')) {
      const [status, messageId, key, subId] = args;
      const row = sends.get(`${String(key)}|${String(subId)}`);
      if (!row) return { rows: [], rowsAffected: 0 };
      row['status'] = status;
      row['provider_message_id'] = messageId;
      return { rows: [], rowsAffected: 1 };
    }

    throw new Error(`memory-db: sentencia no soportada → ${sql.slice(0, 90)}`);
  }

  return {
    execute,
    tables: {
      subscribers,
      suppressions,
      processed_webhooks: processed,
      email_quota: quota,
      email_sends: sends,
      brevo_event_hashes: hashes,
    },
    queries,
    reset,
  };
}
