-- 0003_chat.sql — contadores del asistente y detector de dudas.
--
-- QUÉ GUARDA Y QUÉ NO
--   chat_rate:   cuántos mensajes lleva una IP (seudonimizada) hoy.
--   chat_global: cuántos mensajes lleva el sitio hoy (freno de gasto).
--   chat_doubts: qué TEMAS no están cubiertos, agregados por día.
--
-- En ninguna de las tres hay correo, nombre, sesión ni el texto literal de la
-- pregunta. `chat_doubts.topic` es un tema reducido a letras, y la clave lleva
-- el hash, no el texto. La IP nunca se escribe: el código pasa un HMAC.
--
-- Idempotente: se puede ejecutar dos veces.

CREATE TABLE IF NOT EXISTS chat_rate (
  day_date    TEXT NOT NULL,
  bucket_hash TEXT NOT NULL,
  count       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day_date, bucket_hash)
);

CREATE TABLE IF NOT EXISTS chat_global (
  day_date TEXT PRIMARY KEY,
  count    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS chat_doubts (
  day_date   TEXT NOT NULL,
  topic_hash TEXT NOT NULL,
  topic      TEXT NOT NULL,
  lang       TEXT NOT NULL,
  count      INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day_date, topic_hash, lang)
);

CREATE INDEX IF NOT EXISTS idx_chat_doubts_day ON chat_doubts (day_date, count DESC);

-- Interruptores en vivo (kill switch, modo urgencia…).
-- Sin fila = función APAGADA. Es deliberado: un despliegue no debe encender
-- nada por sí solo, y apagar el chat no puede requerir otro despliegue.
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
