-- ============================================================================
-- CCV — Migración 0001: esquema inicial
--
-- FUENTE ÚNICA DEL SQL. ARCHITECTURE.md § 7 referencia ESTE archivo; no se
-- copia el esquema en la documentación. Cualquier cambio estructural se hace
-- creando 0002_*.sql, nunca editando 0001 una vez desplegada.
--
-- IDEMPOTENTE: todo es IF NOT EXISTS. Se puede ejecutar dos veces sin error.
-- Sin transacciones explícitas: libsql aplica cada sentencia y el registro en
-- schema_migrations se hace después, con el hash del archivo (ver db.ts).
-- ============================================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------------
-- Control de migraciones
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schema_migrations (
  name       TEXT PRIMARY KEY,
  checksum   TEXT NOT NULL,
  applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ---------------------------------------------------------------------------
-- Suscriptores (double opt-in, hasta 100 personas)
--
-- PRIVACIDAD: el correo se guarda porque hay que escribirle. El hash HMAC
-- se guarda aparte como identificador seudonimizado para supresiones y
-- métricas, de modo que una baja o un rebote no obliguen a conservar el
-- correo. Ninguno de los dos es información anónima: ambos son datos
-- personales y se tratan como tales.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subscribers (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id           TEXT    NOT NULL UNIQUE,
  email               TEXT    NOT NULL UNIQUE,
  email_hash          TEXT    NOT NULL UNIQUE,
  lang                TEXT    NOT NULL CHECK (lang IN ('ca', 'es')),
  status              TEXT    NOT NULL CHECK (status IN ('pending', 'confirmed')),
  -- Art. 7 LOPDGDD: la declaración de edad no es una verificación. Se guarda
  -- el hecho declarado, no una identidad.
  consent_age_confirmed INTEGER NOT NULL CHECK (consent_age_confirmed = 1),
  -- Confirmación de alta: solo el hash. Un solo uso, 48 h.
  confirm_token_hash  TEXT,
  confirm_expires_at  TEXT,
  -- Baja: se guarda el hash del token derivado, nunca el token. Permite
  -- reconstruir el enlace en cualquier campaña futura (ver crypto.ts).
  unsub_token_hash    TEXT    NOT NULL UNIQUE,
  unsub_key_id        TEXT    NOT NULL DEFAULT 'v1',
  created_at          TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  confirmed_at        TEXT,
  CHECK (status <> 'confirmed' OR confirmed_at IS NOT NULL),
  CHECK (status <> 'pending' OR confirm_token_hash IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_subscribers_status_lang ON subscribers (status, lang);
CREATE INDEX IF NOT EXISTS idx_subscribers_confirm_exp ON subscribers (confirm_expires_at);

-- ---------------------------------------------------------------------------
-- Supresiones (rebote duro, queja, baja, manual)
--
-- La clave es el hash HMAC del correo: no hay correo en claro. Es un
-- seudónimo, no un dato anónimo, y así se documenta en el registro de
-- tratamientos.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS suppressions (
  email_hash TEXT PRIMARY KEY,
  reason     TEXT NOT NULL CHECK (reason IN ('hard_bounce', 'complaint', 'unsubscribe', 'manual')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ---------------------------------------------------------------------------
-- Envíos por campaña
--
-- UNIQUE(campaign_key, subscriber_public_id) es lo que impide mandar dos
-- veces el mismo boletín aunque el job se reintente: la segunda inserción
-- falla y el reenvío se descarta sin tocar Brevo.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS email_sends (
  campaign_key         TEXT NOT NULL,
  subscriber_public_id TEXT NOT NULL,
  lang                 TEXT NOT NULL CHECK (lang IN ('ca', 'es')),
  status               TEXT NOT NULL CHECK (status IN ('queued', 'sent', 'failed', 'skipped')),
  provider_message_id  TEXT,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  sent_at              TEXT,
  PRIMARY KEY (campaign_key, subscriber_public_id),
  FOREIGN KEY (subscriber_public_id) REFERENCES subscribers (public_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_email_sends_status ON email_sends (status, created_at);

-- ---------------------------------------------------------------------------
-- Borradores de comunicado
--
-- El número definitivo es NULL hasta publicar: nunca se reserva un número
-- para un borrador que puede rechazarse (rompería la correlatividad).
-- extracted_json guarda SOLO lo extraído con evidencia; la plantilla y los
-- requisitos del centro NO viven aquí, los inyecta el ensamblador.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS comunicat_drafts (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  source_url           TEXT    NOT NULL,
  source_hash          TEXT    NOT NULL,
  extracted_json       TEXT    NOT NULL,
  markdown_ca          TEXT    NOT NULL,
  markdown_es          TEXT    NOT NULL,
  vaga_payload_json    TEXT,
  number               INTEGER,
  year                 INTEGER,
  revision             INTEGER NOT NULL DEFAULT 1,
  callback_token_hash  TEXT    NOT NULL,
  status               TEXT    NOT NULL CHECK (
    status IN ('pending_approval', 'publishing', 'published', 'rejected', 'expired')
  ),
  approved_by          TEXT,
  approved_revision    INTEGER,
  published_commit_sha TEXT,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at           TEXT NOT NULL,
  published_at         TEXT,
  CHECK (status <> 'published' OR (number IS NOT NULL AND published_commit_sha IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS idx_drafts_status_exp ON comunicat_drafts (status, expires_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_drafts_number ON comunicat_drafts (year, number)
  WHERE number IS NOT NULL;

-- ---------------------------------------------------------------------------
-- Detector del Sindicat: memoria de lo ya visto
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sindicat_seen_items (
  source_hash   TEXT PRIMARY KEY,
  source_url    TEXT NOT NULL,
  first_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ---------------------------------------------------------------------------
-- Webhooks ya procesados (idempotencia de Brevo y Telegram)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS processed_webhooks (
  provider     TEXT NOT NULL,
  event_id     TEXT NOT NULL,
  processed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (provider, event_id)
);

-- ---------------------------------------------------------------------------
-- Preguntas sin respuesta
--
-- Minimización: NI IP, NI sesión, NI correo, NI hora exacta. Se agrupa por
-- tema normalizado y día, de modo que no se pueda reconstruir una
-- conversación ni seguir a una persona.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS unanswered_questions (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  theme           TEXT    NOT NULL,
  lang            TEXT    NOT NULL CHECK (lang IN ('ca', 'es')),
  day_date        TEXT    NOT NULL,
  occurrences     INTEGER NOT NULL DEFAULT 1,
  resolved        INTEGER NOT NULL DEFAULT 0 CHECK (resolved IN (0, 1)),
  UNIQUE (theme, lang, day_date)
);

CREATE INDEX IF NOT EXISTS idx_questions_open ON unanswered_questions (resolved, day_date);

-- ---------------------------------------------------------------------------
-- Configuración de la aplicación (kill switch del chat, límites…)
--
-- NOTA: la urgencia pública NO se guarda aquí. Su única verdad es Git
-- (src/content/vagues); duplicarla crearía dos fuentes de verdad.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS app_config (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT OR IGNORE INTO app_config (key, value) VALUES
  ('chat.enabled', 'true'),
  ('chat.daily_limit_per_bucket', '20'),
  ('subscribe.daily_limit_per_bucket', '5');

-- ---------------------------------------------------------------------------
-- Rate limit
--
-- bucket_key = HMAC(RATE_LIMIT_PEPPER, ip_normalizada | fecha | scope).
-- La IP original NO se guarda en ningún sitio.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key   TEXT    NOT NULL,
  scope        TEXT    NOT NULL,
  window_start TEXT    NOT NULL,
  hit_count    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket_key, scope, window_start)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits (window_start);

-- ---------------------------------------------------------------------------
-- Métricas diarias agregadas (sin identificadores personales)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS daily_metrics (
  day_date   TEXT    NOT NULL,
  metric_key TEXT    NOT NULL,
  lang       TEXT    NOT NULL CHECK (lang IN ('ca', 'es')),
  total      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day_date, metric_key, lang)
);

-- ---------------------------------------------------------------------------
-- Sesiones administrativas revocables
--
-- Se guarda el hash del token de sesión. Revocar = borrar la fila. La firma
-- HMAC por sí sola no permite revocar, por eso existe esta tabla.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_sessions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash TEXT    NOT NULL UNIQUE,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT    NOT NULL,
  revoked_at TEXT,
  last_seen_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_exp ON admin_sessions (expires_at);

-- ---------------------------------------------------------------------------
-- Cola persistente de trabajos (notificaciones, PDFs, difusión)
--
-- Cola sencilla en la misma base: sin Redis ni colas externas. `locked_at`
-- permite recuperar un trabajo interrumpido pasado un tiempo, sin duplicar
-- el efecto porque cada consumidor comprueba su clave de idempotencia.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS job_queue (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  kind         TEXT    NOT NULL,
  payload_json TEXT    NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  status       TEXT    NOT NULL CHECK (status IN ('queued', 'running', 'done', 'failed')),
  attempts     INTEGER NOT NULL DEFAULT 0,
  last_error   TEXT,
  run_after    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  locked_at    TEXT,
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_job_queue_pending ON job_queue (status, run_after);
