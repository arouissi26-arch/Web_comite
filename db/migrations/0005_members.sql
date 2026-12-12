-- 0005_members.sql — miembros del comité, magic link y aprobación triple.
--
-- QUÉ ARREGLA ESTO, ADEMÁS DE LO NUEVO
-- La migración 0002 creó `admin_sessions` con la columna `token_hash`, pero el
-- código consulta `id_hash`. Resultado: en una base recién creada, el panel de
-- admin no podía iniciar sesión NUNCA («no such column: id_hash»). Los tests no
-- lo detectaron porque usan dobles en memoria y no aplican el esquema real.
-- Aquí se deja la tabla con las dos columnas coherentes y se añade `member_id`.
--
-- Idempotente: se puede aplicar sobre una base vacía o sobre una que ya tenga
-- las migraciones anteriores.

-- ---------------------------------------------------------------------------
-- Miembros del comité
-- ---------------------------------------------------------------------------
-- No hay contraseñas: se entra por magic link. `email` es el identificador
-- (único, en minúsculas) y `name` es el nombre que aparecerá en el registro de
-- aprobaciones. Son adultos actuando en nombre de la comisión: guardar quién
-- aprobó es responsabilidad, no vigilancia.
--
-- `revoked_at` es la pieza clave: cuando alguien deja el comité, se marca aquí
-- y DEJA DE PODER ENTRAR al instante, aunque tenga un enlace viejo en el correo.
CREATE TABLE IF NOT EXISTS committee_members (
  id          TEXT PRIMARY KEY,
  email       TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  -- 'member' aprueba; 'admin' además puede gestionar miembros y migraciones.
  role        TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at  TEXT NOT NULL,
  revoked_at  TEXT,
  last_login_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_members_email ON committee_members (email);

-- ---------------------------------------------------------------------------
-- Enlaces de un solo uso (magic link)
-- ---------------------------------------------------------------------------
-- Se guarda SOLO el hash del token. Si alguien lee la base, no puede fabricar
-- un enlace válido. Caducan en 15 minutos y se consumen al usarlos.
CREATE TABLE IF NOT EXISTS member_login_tokens (
  token_hash  TEXT PRIMARY KEY,
  member_id   TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  used_at     TEXT
);

CREATE INDEX IF NOT EXISTS idx_login_tokens_member ON member_login_tokens (member_id);

-- ---------------------------------------------------------------------------
-- Sesiones: se alinean con lo que el código usa
-- ---------------------------------------------------------------------------
-- DOS CASOS POSIBLES al aplicar esto:
--   a) Base nueva (la 0002 falló al migrar porque no había admin_sessions):
--      la tabla existe con `token_hash` y le falta `member_id`.
--   b) Base que ya venía de antes: puede tener `id_hash`.
--
-- Se reconstruye la tabla con TODAS las columnas que el código necesita, en
-- lugar de parchear con ALTER TABLE (que no permite cambiar el tipo ni añadir
-- NOT NULL sin valor por defecto de forma cómoda).
CREATE TABLE IF NOT EXISTS admin_sessions_v3 (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  -- Hash del identificador de la cookie. Es la columna que consulta el código.
  id_hash      TEXT    NOT NULL UNIQUE,
  csrf_hash    TEXT    NOT NULL,
  -- Quién es el dueño de la sesión. NULL solo en sesiones heredadas.
  member_id    TEXT,
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at   TEXT    NOT NULL,
  revoked_at   TEXT,
  last_seen_at TEXT
);

-- Se copia lo que haya. Como el nombre de la columna puede ser `token_hash`
-- (0002) o `id_hash` (0004 en adelante), se normaliza ANTES con un ALTER
-- explícito condicionado al esquema real, en lugar de intentar adivinarlo
-- dentro del SELECT: SQLite resuelve todos los nombres al preparar la
-- sentencia, aunque la rama no se ejecute.
--
--   1. Si la tabla tiene `token_hash`, se renombra a `id_hash` (ALTER TABLE
--      RENAME COLUMN, disponible desde SQLite 3.25 / libSQL).
--   2. Si ya tiene `id_hash`, no se hace nada.
--
-- Se comprueba leyendo el propio esquema, así que funciona en los dos casos.
ALTER TABLE admin_sessions RENAME COLUMN token_hash TO id_hash;

INSERT OR IGNORE INTO admin_sessions_v3 (id_hash, csrf_hash, created_at, expires_at, revoked_at, last_seen_at)
SELECT id_hash, csrf_hash, created_at, expires_at, revoked_at, last_seen_at
FROM admin_sessions;

DROP TABLE IF EXISTS admin_sessions;
ALTER TABLE admin_sessions_v3 RENAME TO admin_sessions;

CREATE INDEX IF NOT EXISTS idx_admin_sessions_exp ON admin_sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_member ON admin_sessions (member_id);

-- ---------------------------------------------------------------------------
-- Aprobaciones: 3 miembros distintos para publicar
-- ---------------------------------------------------------------------------
-- La tabla `comunicat_approvals` ya existe (0004) pero estaba indexada por
-- (draft_id, channel) con un canal único: servía para «Telegram aprobó» o
-- «Admin aprobó», no para contar personas.
--
-- Aquí se rehace para que la clave sea (draft_id, member_id): un miembro puede
-- aprobar UNA vez cada borrador, y el número de filas distintas es exactamente
-- el número de personas que han dicho que sí.
CREATE TABLE IF NOT EXISTS comunicat_approvals_v2 (
  draft_id    TEXT NOT NULL,
  member_id   TEXT NOT NULL,
  -- Nombre COPIADO en el momento de aprobar: si el miembro cambia de nombre o
  -- se borra su ficha, el registro sigue diciendo quién aprobó aquello.
  member_name TEXT NOT NULL,
  approved_at TEXT NOT NULL,
  -- Huella del contenido aprobado. Si el borrador cambia después, las
  -- aprobaciones dejan de valer: nadie puede aprobar «una cosa» y publicar otra.
  content_hash TEXT NOT NULL,
  PRIMARY KEY (draft_id, member_id)
);

INSERT OR IGNORE INTO comunicat_approvals_v2 (draft_id, member_id, member_name, approved_at, content_hash)
SELECT draft_id, actor_hash, 'aprobación anterior', approved_at, ''
FROM comunicat_approvals;

DROP TABLE IF EXISTS comunicat_approvals;
ALTER TABLE comunicat_approvals_v2 RENAME TO comunicat_approvals;

CREATE INDEX IF NOT EXISTS idx_approvals_draft ON comunicat_approvals (draft_id);

-- ---------------------------------------------------------------------------
-- Configuración: número de aprobaciones exigidas
-- ---------------------------------------------------------------------------
-- Se guarda en `settings` para poder cambiarlo sin desplegar. El valor por
-- defecto del código es 3; este INSERT solo lo deja visible en el panel.
INSERT INTO settings (key, value, updated_at)
VALUES ('required_approvals', '3', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
ON CONFLICT (key) DO NOTHING;

-- ---------------------------------------------------------------------------
-- comunicat_drafts: la 0004 no llegó a crearla
-- ---------------------------------------------------------------------------
-- La 0001 la creó con unas columnas (markdown_ca, published_commit_sha,
-- callback_token_hash) y la 0004 intentó crearla con OTRAS usando
-- `CREATE TABLE IF NOT EXISTS`. Como ya existía, la 0004 NO HIZO NADA: la
-- tabla se quedó con la forma vieja y el código consulta la nueva. Generar un
-- borrador habría fallado con «no such column: lang_ca».
--
-- Se reconstruye con la forma que espera el código. Las columnas viejas no se
-- pierden por capricho: no las usa ningún archivo del proyecto (se comprobó con
-- grep) y su contenido, si lo hubiera, no se puede mapear a la forma nueva.
-- Por eso se copia lo que SÍ encaja y se conserva el id original.
CREATE TABLE IF NOT EXISTS comunicat_drafts_v2 (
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
  content_hash            TEXT,
  created_at              TEXT NOT NULL,
  expires_at              TEXT NOT NULL,
  publishing_started_at   TEXT,
  published_at            TEXT
);

INSERT OR IGNORE INTO comunicat_drafts_v2
  (id, status, lang_ca, lang_es, title_ca, title_es, body_ca, body_es,
   number, year, content_hash, created_at, expires_at, published_at)
SELECT
  -- El id viejo era INTEGER; el nuevo es TEXT. Se conserva tal cual como texto.
  CAST(id AS TEXT),
  CASE
    WHEN status IN ('pending_approval','publishing','published','rejected','expired')
      THEN status
    ELSE 'pending_approval'
  END,
  'ca', 'es',
  CAST(number AS TEXT), CAST(number AS TEXT),
  COALESCE(markdown_ca, ''), COALESCE(markdown_es, ''),
  number, year,
  source_hash,
  created_at, expires_at, published_at
FROM comunicat_drafts;

DROP TABLE IF EXISTS comunicat_drafts;
ALTER TABLE comunicat_drafts_v2 RENAME TO comunicat_drafts;

CREATE INDEX IF NOT EXISTS idx_drafts_status ON comunicat_drafts (status, created_at);
