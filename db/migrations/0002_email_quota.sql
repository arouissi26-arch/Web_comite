-- ============================================================================
-- CCV — Migración 0002: infraestructura de envío (2A)
--
-- Añade lo que el Mensaje 2 necesita y que 0001 no tenía:
--   · estado 'processing'/'unknown' en email_sends (envío ambiguo)
--   · reserva atómica de cuota diaria de Brevo
--   · deduplicación del webhook de Brevo por id de mensaje
--
-- IDEMPOTENTE. No edita 0001: una migración aplicada no se toca (db.ts aborta
-- si cambia su checksum).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Envíos: estados de un envío ambiguo
--
-- POR QUÉ 'processing' Y 'unknown'
--   processing → la fila se reservó ANTES de llamar a Brevo.
--   unknown    → Brevo no contestó (timeout). El correo PUEDE haberse enviado:
--                reintentar a ciegas duplicaría. Se reconcilia o se deja así.
-- SQLite no permite ALTER de un CHECK: se reconstruye la tabla conservando
-- los datos existentes (aún no hay ninguno en producción).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS email_sends_v2 (
  campaign_key         TEXT NOT NULL,
  subscriber_public_id TEXT NOT NULL,
  lang                 TEXT NOT NULL CHECK (lang IN ('ca', 'es')),
  status               TEXT NOT NULL CHECK (
    status IN ('queued', 'processing', 'sent', 'failed', 'unknown', 'skipped')
  ),
  provider_message_id  TEXT,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  sent_at              TEXT,
  attempted_at         TEXT,
  PRIMARY KEY (campaign_key, subscriber_public_id)
);

INSERT OR IGNORE INTO email_sends_v2
  (campaign_key, subscriber_public_id, lang, status, provider_message_id, created_at, sent_at)
SELECT campaign_key, subscriber_public_id, lang, status, provider_message_id, created_at, sent_at
FROM email_sends;

DROP TABLE IF EXISTS email_sends;
ALTER TABLE email_sends_v2 RENAME TO email_sends;

CREATE INDEX IF NOT EXISTS idx_email_sends_status ON email_sends (status, created_at);

-- ---------------------------------------------------------------------------
-- Cuota diaria de Brevo: contador atómico por día
--
-- Se incrementa ANTES de llamar al proveedor. Si el envío falla, NO se
-- devuelve la cuota: es preferible quedarse corto a pasarse del límite del
-- plan (que puede generar cargos o bloqueo de la cuenta).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS email_quota (
  day_date TEXT NOT NULL,
  used     INTEGER NOT NULL DEFAULT 0 CHECK (used >= 0),
  PRIMARY KEY (day_date)
);

INSERT OR IGNORE INTO app_config (key, value) VALUES ('email.daily_cap_fallback', '300');

-- ---------------------------------------------------------------------------
-- Webhook de Brevo: deduplicación por hash del evento
--
-- Brevo no garantiza un id estable por evento en todas las versiones, así que
-- además de processed_webhooks(event_id) se guarda el hash del cuerpo para
-- detectar reenvíos del mismo lote.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS brevo_event_hashes (
  event_hash TEXT PRIMARY KEY,
  received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ---------------------------------------------------------------------------
-- Sesiones: limpieza y control de CSRF
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_sessions_v2 (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash   TEXT    NOT NULL UNIQUE,
  csrf_hash    TEXT    NOT NULL,
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at   TEXT    NOT NULL,
  revoked_at   TEXT,
  last_seen_at TEXT
);

INSERT OR IGNORE INTO admin_sessions_v2 (token_hash, csrf_hash, created_at, expires_at, revoked_at, last_seen_at)
SELECT token_hash, '', created_at, expires_at, revoked_at, last_seen_at FROM admin_sessions;

DROP TABLE IF EXISTS admin_sessions;
ALTER TABLE admin_sessions_v2 RENAME TO admin_sessions;

CREATE INDEX IF NOT EXISTS idx_admin_sessions_exp ON admin_sessions (expires_at);

-- ---------------------------------------------------------------------------
-- Deduplicación del detector: además del hash del contenido, la URL canónica
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sindicat_seen_urls (
  canonical_url TEXT PRIMARY KEY,
  title         TEXT,
  first_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
