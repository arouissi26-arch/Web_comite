/**
 * broadcast.ts — difusión recuperable por cola.
 *
 * EL PROBLEMA REAL
 * Enviar 200 correos en un bucle dentro de una petición HTTP funciona hasta que
 * la función se corta a los 45 s. Los 60 primeros salen, los 140 siguientes no,
 * y no queda constancia de cuáles fueron. Al día siguiente alguien «relanza» y
 * 60 personas reciben el correo dos veces.
 *
 * CÓMO SE RESUELVE
 *  1. Se ENCOLA primero, en una tabla, con `UNIQUE (campaña, suscriptor)`.
 *     Encolar dos veces la misma campaña no duplica nada.
 *  2. Se envía en lotes pequeños. Cada envío marca su fila.
 *  3. Si el proceso muere, las filas `pending` siguen ahí y el siguiente ciclo
 *     las retoma. Nada se pierde y nada se repite.
 *
 * QUÉ NO SE PROMETE
 * Exactly-once no existe sobre una red. Un timeout DESPUÉS de que Brevo acepte
 * el correo deja la fila en `unknown`: pudo salir. No se reintenta a ciegas; se
 * deja visible para que una persona decida.
 */
import type { Db } from './db';
import { randomBytes } from 'node:crypto';
import { sendEmail, reserveQuota } from './email';
import { unsubscribeUrl } from './subscriptions';

/** Cuántos correos por lote. Pequeño: cabe en el límite de tiempo de la función. */
export const BATCH_SIZE = 20;
/** Intentos antes de dar una fila por fallida. */
export const MAX_ATTEMPTS = 3;

export type EnqueueResult = { readonly enqueued: number; readonly skipped: number };

/**
 * Encola una campaña para todos los confirmados.
 *
 * `INSERT OR IGNORE` + `UNIQUE` es lo que hace idempotente relanzar la campaña.
 */
export async function enqueueCampaign(
  db: Db,
  campaign: string,
  nowMs = Date.now(),
): Promise<EnqueueResult> {
  const subs = await db.execute({
    sql: "SELECT public_id, lang FROM subscribers WHERE status = 'confirmed'",
    args: [],
  });

  let enqueued = 0;
  for (const row of subs.rows) {
    const res = await db.execute({
      sql: `INSERT INTO broadcast_queue (id, campaign, subscriber_public_id, lang, status, created_at)
            VALUES (?, ?, ?, ?, 'pending', ?)
            ON CONFLICT (campaign, subscriber_public_id) DO NOTHING`,
      args: [
        `q_${randomBytes(8).toString('hex')}`,
        campaign,
        String(row['public_id']),
        String(row['lang'] ?? 'ca'),
        new Date(nowMs).toISOString(),
      ] as const,
    });
    if ((res.rowsAffected ?? 0) > 0) enqueued += 1;
  }

  return { enqueued, skipped: subs.rows.length - enqueued };
}

export interface ProcessResult {
  readonly sent: number;
  readonly failed: number;
  readonly ambiguous: number;
  readonly remaining: number;
  readonly quotaExhausted: boolean;
}

export interface ProcessOptions {
  readonly db: Db;
  readonly campaign: string;
  readonly siteUrl: string;
  readonly subject: (lang: 'ca' | 'es') => string;
  readonly html: (lang: 'ca' | 'es', unsubUrl: string) => string;
  readonly text: (lang: 'ca' | 'es', unsubUrl: string) => string;
  readonly fetchImpl?: typeof fetch;
  readonly maxBatch?: number;
  /** Tope diario propio, menor que el general. */
  readonly cap?: number;
  /** A partir de este instante no se empieza ningún correo más. */
  readonly deadlineMs?: number;
}

/**
 * Procesa un lote.
 *
 * ORDEN DE CADA ENVÍO: cuota → reclamar → enviar → marcar.
 * La cuota va PRIMERO: si no hay, no se reclama nada y la fila sigue `pending`
 * para mañana. Reclamar antes gastaría un intento por un correo que no se
 * llegó a intentar.
 */
export async function processBatch(opts: ProcessOptions): Promise<ProcessResult> {
  const { db } = opts;
  const limit = opts.maxBatch ?? BATCH_SIZE;

  /* Quien se dio de baja ya no está en `subscribers`: el JOIN no lo devuelve y
     su fila se quedaría «pendiente» para siempre. */
  await db.execute({
    sql: `UPDATE broadcast_queue SET status = 'skipped', last_error = 'unsubscribed'
          WHERE campaign = ? AND status = 'pending'
            AND subscriber_public_id NOT IN (SELECT public_id FROM subscribers)`,
    args: [opts.campaign],
  });

  const pending = await db.execute({
    sql: `SELECT q.id, q.subscriber_public_id, q.lang, s.email
          FROM broadcast_queue q
          JOIN subscribers s ON s.public_id = q.subscriber_public_id
          WHERE q.campaign = ? AND q.status = 'pending' AND q.attempts < ?
          ORDER BY q.created_at ASC
          LIMIT ?`,
    args: [opts.campaign, MAX_ATTEMPTS, limit],
  });

  let sent = 0;
  let failed = 0;
  let ambiguous = 0;
  let quotaExhausted = false;

  for (const row of pending.rows) {
    if (opts.deadlineMs !== undefined && Date.now() >= opts.deadlineMs) break;

    /* Cuota: si se agota a mitad del lote, se PARA. El resto queda pendiente. */
    if (!(await reserveQuota(db, opts.cap))) {
      quotaExhausted = true;
      break;
    }

    const id = String(row['id']);
    const lang = (String(row['lang']) === 'es' ? 'es' : 'ca') as 'ca' | 'es';

    /* Reclamar: si otro proceso lo cogió, `rowsAffected` es 0. */
    const claim = await db.execute({
      sql: `UPDATE broadcast_queue SET status = 'sending', attempts = attempts + 1
            WHERE id = ? AND status = 'pending'`,
      args: [id],
    });
    if ((claim.rowsAffected ?? 0) === 0) continue;

    /* Revalidar: pudo darse de baja entre el encolado y ahora. */
    const still = await db.execute({
      sql: 'SELECT 1 AS hit FROM subscribers WHERE public_id = ?',
      args: [String(row['subscriber_public_id'])],
    });
    if (still.rows.length === 0) {
      await db.execute({
        sql: "UPDATE broadcast_queue SET status = 'skipped', last_error = 'unsubscribed' WHERE id = ?",
        args: [id],
      });
      continue;
    }

    const unsub = unsubscribeUrl(String(row['subscriber_public_id']), opts.siteUrl, lang);

    const result = await sendEmail(
      {
        to: { email: String(row['email']) },
        subject: opts.subject(lang),
        html: opts.html(lang, unsub),
        text: opts.text(lang, unsub),
        unsubscribeUrl: unsub,
        tag: opts.campaign,
      },
      { fetchImpl: opts.fetchImpl },
    );

    if (result.ok) {
      await db.execute({
        sql: "UPDATE broadcast_queue SET status = 'sent', sent_at = ? WHERE id = ?",
        args: [new Date().toISOString(), id],
      });
      sent += 1;
    } else if (result.reason === 'ambiguous') {
      /* PUDO salir. Se marca y NO se reintenta: duplicar es peor que faltar,
         porque el que falta no lo sabe y el que recibe dos veces sí. */
      await db.execute({
        sql: "UPDATE broadcast_queue SET status = 'unknown', last_error = 'timeout' WHERE id = ?",
        args: [id],
      });
      ambiguous += 1;
    } else if (result.reason === 'quota_exhausted') {
      /* Sin cuota: se devuelve a pending sin gastar el intento ya consumido. */
      await db.execute({
        sql: "UPDATE broadcast_queue SET status = 'pending', attempts = attempts - 1 WHERE id = ?",
        args: [id],
      });
      quotaExhausted = true;
      break;
    } else {
      await db.execute({
        sql: "UPDATE broadcast_queue SET status = 'failed', last_error = ? WHERE id = ?",
        args: [result.reason, id],
      });
      failed += 1;
    }
  }

  const rest = await db.execute({
    sql: "SELECT count(*) AS c FROM broadcast_queue WHERE campaign = ? AND status IN ('pending', 'sending')",
    args: [opts.campaign],
  });

  return {
    sent,
    failed,
    ambiguous,
    remaining: Number(rest.rows[0]?.['c'] ?? 0),
    quotaExhausted,
  };
}
