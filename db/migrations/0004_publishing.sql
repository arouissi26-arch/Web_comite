-- 0004_publishing.sql — borradores, publicación y aprobaciones.
--
-- UN BORRADOR TIENE SIEMPRE UN ESTADO EXPLÍCITO
--   pending_approval: esperando a una persona (nunca se publica solo)
--   publishing       → alguien lo está publicando AHORA (reclamado)
--   published        → el commit existe; commit_sha lo prueba
--   expired          → caducó sin aprobación; no se publica nunca
--
-- `publishing` es un estado PRESTADO, no un cementerio: si un proceso murió a
-- medias, la fila se reconoce por `commit_sha` o por `publishing_started_at`.
-- Lo que NO se hace es dejarlo en `pending_approval` para que otro lo reintente
-- y acabe publicando dos veces.
--
-- Idempotente.

CREATE TABLE IF NOT EXISTS comunicat_drafts (
  id                      TEXT PRIMARY KEY,
  status                  TEXT NOT NULL DEFAULT 'pending_approval',
  lang_ca                 TEXT NOT NULL,
  lang_es                 TEXT NOT NULL,
  title_ca                TEXT NOT NULL,
  title_es                TEXT NOT NULL,
  body_ca                 TEXT NOT NULL,
  body_es                 TEXT NOT NULL,
  strike_ref              TEXT,
  strike_patched          TEXT,
  number                  INTEGER,
  year                    INTEGER,
  base_sha                TEXT,
  commit_sha              TEXT,
  -- Huella del contenido: dos generaciones idénticas no duplican borrador.
  content_hash            TEXT,
  created_at              TEXT NOT NULL,
  expires_at              TEXT NOT NULL,
  publishing_started_at   TEXT,
  published_at            TEXT
);

CREATE INDEX IF NOT EXISTS idx_drafts_status ON comunicat_drafts (status, created_at);

-- Aprobaciones: quién aprobó, por qué canal y cuándo.
-- La PK impide que el mismo borrador se apruebe dos veces por el mismo canal.
CREATE TABLE IF NOT EXISTS comunicat_approvals (
  draft_id   TEXT NOT NULL,
  channel    TEXT NOT NULL,
  actor_hash TEXT NOT NULL,
  approved_at TEXT NOT NULL,
  PRIMARY KEY (draft_id, channel)
);

-- Cola de difusión: recuperable tras un reinicio o un fallo de red.
-- sent_at nulo = pendiente. attempts evita reintentos infinitos.
CREATE TABLE IF NOT EXISTS broadcast_queue (
  id          TEXT PRIMARY KEY,
  campaign    TEXT NOT NULL,
  subscriber_public_id TEXT NOT NULL,
  lang        TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending',
  attempts    INTEGER NOT NULL DEFAULT 0,
  last_error  TEXT,
  created_at  TEXT NOT NULL,
  sent_at     TEXT,
  UNIQUE (campaign, subscriber_public_id)
);

CREATE INDEX IF NOT EXISTS idx_broadcast_pending ON broadcast_queue (status, created_at);

-- Analítica privada. `visitor_hash` es un HMAC del día: no identifica a nadie
-- de un día para otro y no se puede revertir a una IP.
CREATE TABLE IF NOT EXISTS page_views (
  day_date     TEXT NOT NULL,
  page         TEXT NOT NULL,
  kind         TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  count        INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day_date, page, kind, visitor_hash)
);
