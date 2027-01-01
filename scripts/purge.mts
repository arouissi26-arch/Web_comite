/**
 * scripts/purge.mts — purga diaria.
 *
 * Cada borrado responde a un motivo legal o técnico, no a «limpiar». Lo que se
 * borra y lo que NO se borra está en el comentario de daily-purge.yml.
 *
 * Si Turso no está configurado, el script NO falla: avisa y termina con 0. Un
 * workflow diario que lleva a alguien a mirar el fallo cada mañana porque falta
 * una variable no es un workflow útil.
 */
import { createClient } from '@libsql/client/web';

const url = process.env['TURSO_DATABASE_URL']?.trim();
const token = process.env['TURSO_AUTH_TOKEN']?.trim();

if (!url || !token) {
  console.log(
    '::warning::[purge] Turso no configurado (TURSO_DATABASE_URL / TURSO_AUTH_TOKEN). Nada que hacer.',
  );
  process.exit(0);
}

const db = createClient({ url, authToken: token });

/** Ventanas de retención. Documentadas aquí y en el workflow. */
const WINDOWS = {
  pendingSubscriptionDays: 7,
  adminSessionDays: 2,
  expiredDraftDays: 30,
  stuckPublishingHours: 1,
  processedWebhookDays: 30,
} as const;

const daysAgo = (days: number): string => new Date(Date.now() - days * 86_400_000).toISOString();
const hoursAgo = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString();

const statements: Array<{ label: string; sql: string; args: string[] }> = [
  {
    label: 'suscripciones pendientes caducadas',
    sql: `DELETE FROM subscribers WHERE status = 'pending' AND created_at < ?`,
    args: [daysAgo(WINDOWS.pendingSubscriptionDays)],
  },
  {
    label: 'sesiones de administrador caducadas',
    sql: `DELETE FROM admin_sessions WHERE expires_at < ?`,
    args: [daysAgo(WINDOWS.adminSessionDays)],
  },
  {
    label: 'borradores caducados',
    sql: `DELETE FROM comunicat_drafts WHERE status IN ('expired', 'rejected') AND created_at < ?`,
    args: [daysAgo(WINDOWS.expiredDraftDays)],
  },
  {
    /* Atascados SIN commit: el proceso murió antes de escribir en GitHub.
       Con commit_sha NO se toca: hay que reconciliarlo, no borrarlo. */
    label: 'borradores atascados sin commit',
    sql: `UPDATE comunicat_drafts SET status = 'pending_approval', publishing_started_at = NULL
          WHERE status = 'publishing' AND commit_sha IS NULL AND publishing_started_at < ?`,
    args: [hoursAgo(WINDOWS.stuckPublishingHours)],
  },
  {
    label: 'eventos de webhook antiguos',
    sql: `DELETE FROM processed_webhooks WHERE processed_at < ?`,
    args: [daysAgo(WINDOWS.processedWebhookDays)],
  },
  {
    label: 'hashes de eventos de Brevo antiguos',
    sql: `DELETE FROM brevo_event_hashes WHERE created_at < ?`,
    args: [daysAgo(WINDOWS.processedWebhookDays)],
  },
];

let exitCode = 0;

for (const stmt of statements) {
  try {
    const res = await db.execute({ sql: stmt.sql, args: stmt.args });
    console.log(`[purge] ${stmt.label}: ${res.rowsAffected ?? 0}`);
  } catch (error) {
    console.error(
      `[purge] FALLO en «${stmt.label}»:`,
      error instanceof Error ? error.message : error,
    );
    exitCode = 1;
  }
}

/* Comprobación explícita de que la tabla de supresiones sigue intacta: es lo
   único que NUNCA se purga, y debe verse en el log. */
try {
  const kept = await db.execute({ sql: 'SELECT count(*) AS c FROM suppressions', args: [] });
  console.log(
    `[purge] supresiones conservadas (nunca se borran): ${Number(kept.rows[0]?.['c'] ?? 0)}`,
  );
} catch {
  /* Si la tabla no existiera, las migraciones no se han aplicado. */
  console.error(
    '[purge] no se pudo leer la tabla de supresiones: ¿están aplicadas las migraciones?',
  );
  exitCode = 1;
}

process.exit(exitCode);
