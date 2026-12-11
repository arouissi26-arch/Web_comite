/**
 * src/lib/server/brevo-events.ts — procesado de eventos de Brevo.
 *
 * Vive aparte del endpoint para que los tests ejerciten LA MISMA lógica que
 * corre en producción. Un test que reimplementa la clasificación no prueba
 * nada: prueba su propia copia.
 */
import type { Db } from './db';
import { suppressEmail } from './subscriptions';

/** Eventos que retiran al suscriptor de forma DEFINITIVA. */
export const DEFINITIVE_BOUNCE: ReadonlySet<string> = new Set([
  'hard_bounce',
  'hardBounce',
  'blocked',
  'invalid',
  'invalid_email',
  'spam',
  'complaint',
  'unsubscribed',
]);

/** Eventos que NO son definitivos: no deben tocar a nadie. */
export const IGNORED: ReadonlySet<string> = new Set([
  'soft_bounce',
  'softBounce',
  'deferred',
  'opened',
  'click',
  'delivered',
  'request',
]);

export interface BrevoEvent {
  readonly event: string;
  readonly email?: string;
  readonly message_id?: string;
  readonly 'message-id'?: string;
  readonly date?: string;
}

export interface ProcessResult {
  readonly processed: number;
  readonly skipped: number;
}

/**
 * Procesa un lote de eventos.
 *
 * RECLAMAR ANTES DE ACTUAR: el INSERT con ON CONFLICT es la única fuente de
 * verdad. Si `rowsAffected` es 0, el evento ya estaba reclamado por otro
 * proceso (o por un reintento de Brevo) y no se hace nada. Un SELECT previo
 * no sirve: entre el SELECT y el INSERT caben dos procesos a la vez.
 */
export async function processBrevoEvents(
  db: Db,
  events: readonly BrevoEvent[],
  fallbackIdPrefix = '',
): Promise<ProcessResult> {
  let processed = 0;
  let skipped = 0;

  for (const event of events) {
    const email = event.email;
    if (!email) {
      skipped += 1;
      continue;
    }

    const eventId =
      event['message-id'] ??
      event.message_id ??
      `${fallbackIdPrefix}${event.event}|${email}|${event.date ?? ''}`;

    const claim = await db.execute({
      sql: 'INSERT INTO processed_webhooks (provider, event_id) VALUES (?, ?) ON CONFLICT DO NOTHING',
      args: ['brevo', eventId],
    });
    if ((claim.rowsAffected ?? 0) === 0) {
      skipped += 1;
      continue;
    }

    if (IGNORED.has(event.event)) {
      skipped += 1;
      continue;
    }

    if (DEFINITIVE_BOUNCE.has(event.event)) {
      const reason =
        event.event === 'spam' || event.event === 'complaint'
          ? 'complaint'
          : event.event === 'unsubscribed'
            ? 'unsubscribe'
            : 'hard_bounce';
      await suppressEmail(db, email, reason);
      processed += 1;
    }
  }

  return { processed, skipped };
}
