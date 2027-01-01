# ARCHITECTURE.md — Contrato de arquitectura de la CEFA

> **Estado:** Mensaje 1 de 3 (inspección, contratos y módulos fundacionales).
> **No implementado todavía:** endpoints, workflows, panel de administración,
> publicación en GitHub y cualquier cambio visual del frontend.
>
> **Implementado y verificado en este mensaje:** esquema SQL ejecutable,
> `.env.example`, `CLAUDE.md`, `AGENTS.md` y once módulos de `src/lib/server/`
> con sus tests (186 comprobaciones, sin llamadas externas).

Este documento es la **fuente de verdad de las decisiones**. El SQL no se copia
aquí: vive en `db/migrations/0001_init.sql` (única copia, ver § 7).

---

## 1. Inspección y hechos verificados

Inspección hecha en terminal sobre el repositorio real, no sobre suposiciones.

| Hecho                  | Valor real                                                                |
| ---------------------- | ------------------------------------------------------------------------- |
| Rama de trabajo        | `arena/a822e162-web-comite`, HEAD `1f696e2`                               |
| Estado                 | árbol limpio; `main` idéntico a la rama                                   |
| Gestor de paquetes     | **npm** (`package-lock.json`); Node 22.22.3                               |
| Astro                  | **7.3.7** (`output: 'static'`, `trailingSlash: 'ignore'`)                 |
| TypeScript             | 5.9.3, extiende `astro/tsconfigs/strictest` + `noUncheckedIndexedAccess`  |
| zod                    | **4.6.7** (ya venía con Astro; no se instaló nada)                        |
| Vitest                 | 3.2.7 (ya instalado)                                                      |
| `@libsql/client`       | **0.18.0** (instalado en este mensaje)                                    |
| Adaptador de servidor  | **ninguno**: no hay `@astrojs/vercel` ni `@astrojs/node`                  |
| `vercel.json`          | **no existe**                                                             |
| Workflows              | `.github/workflows/ci.yml` y `pages.yml`                                  |
| Host actual            | **GitHub Pages** en `https://arouissi26-arch.github.io/Web_comite/`       |
| Colecciones            | `vagues` y `comunicats` (`src/content.config.ts`, loader `glob`)          |
| `computeHeroState`     | `src/lib/strike.ts:136` — firma **`(edict, now)`**                        |
| Endpoints `/api/*`     | **ninguno**                                                               |
| Panel `/admin`         | **ninguno**                                                               |
| Interfaces de frontend | `SubscriptionService`, `ContactService`, `ChatProvider` (existen)         |
| PDF de comunicados     | **no existen**; solo `window.print()` con Print CSS A4                    |
| Requisitos del centro  | **no existen** ni en el repo ni en la web del centro (§ 17, BLOQUEANTE-1) |
| JS inicial hoy         | **3,8 KB** máximo (`/ca/mapa/`); presupuesto 100 KB                       |
| Tests hoy              | 28 + los 3 de enlaces (con `dist/`)                                       |

### Contradicciones encontradas con el encargo (no se han inventado soluciones)

1. **«Desplegado en Vercel»** — el repositorio está desplegado en **GitHub
   Pages** y no tiene adaptador ni configuración de Vercel. Se resuelve en § 3 y
   § 17 (DECISIÓN-1).
2. **`computeHeroState(now, vagues)`** — la firma real es
   `computeHeroState(edict, now)`. Se respeta la real; no se cambia.
3. **«Botón Descarregar PDF con respaldo `window.print()`»** — hoy solo hay
   `window.print()`. El PDF de servidor es trabajo del Mensaje 2/3.
4. **`prerender = false` en `/api/*`** — imposible sin adaptador: con
   `output: 'static'` no hay runtime. Requiere la decisión de Vercel.
5. **«Bloque oficial de requisitos del centro»** — no existe ninguna fuente.
   **BLOQUEANTE-1**.

---

## 2. Decisiones técnicas y descartes

| Decisión                            | Motivo                                                                      | Alternativa descartada                    |
| ----------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------- |
| `@libsql/client/web` (HTTP)         | Sin binarios nativos: corre igual en Vercel y en GitHub Actions             | `better-sqlite3`, `@libsql/client` nativo |
| SQL a mano + `db/migrations/*.sql`  | Legible por estudiantes, idempotente, sin ORM que ocultar el esquema        | Prisma, Drizzle, TypeORM                  |
| zod 4 ya instalado                  | Cero dependencias nuevas para validar                                       | Validación a mano, `yup`                  |
| scrypt `node:crypto`                | Estándar, sin dependencias, parámetros explícitos                           | bcrypt, argon2 (dependencia nativa)       |
| HMAC derivado para el token de baja | Permite reconstruir el enlace sin almacenar el token en claro               | Token aleatorio guardado en claro         |
| Cola en la misma base (`job_queue`) | 100 suscriptores no justifican infraestructura; menos piezas, menos fallos  | Redis, SQS, Inngest                       |
| Sin Auth.js                         | Una sola persona administra: sesión firmada + tabla revocable es suficiente | Auth.js, Clerk, NextAuth                  |
| Circuit breaker en memoria          | El fallo del proveedor es global; 3 fallos → 5 min de respiro               | Reintentos infinitos por petición         |

**Descartes explícitos:** Tailwind, React en el público, Prisma, Drizzle, Auth.js,
Redis, cualquier proveedor de correo que no sea Brevo, cualquier modelo de IA que
no sea Groq (chat/detector) y el deepseek-flash no verificado.

---

## 3. Matriz de renderizado

| Ruta                     | Modo                         | Fuente de datos           | Por qué                           |
| ------------------------ | ---------------------------- | ------------------------- | --------------------------------- |
| `/ca/**`, `/es/**`       | **Estática** (build)         | Git + Content Collections | Rendimiento y verdad única en Git |
| `/`, `/404`              | Estática                     | Build                     | Igual                             |
| `/api/subscribe`         | Dinámica (`POST`)            | Turso + Brevo             | Muta estado, exige POST           |
| `/api/confirm`           | `GET` pinta, `POST` confirma | Turso                     | **GET nunca muta**                |
| `/api/unsubscribe`       | `GET` pinta, `POST` confirma | Turso                     | Igual + RFC 8058 (one-click POST) |
| `/api/contact`           | Dinámica (`POST`)            | Brevo                     | No persiste el contenido          |
| `/api/chat`              | Dinámica (`POST`)            | Groq + índice de build    | Sin historial persistido          |
| `/api/webhooks/email`    | Dinámica (`POST`)            | Brevo → Turso             | Idempotente por `event_id`        |
| `/api/webhooks/telegram` | Dinámica (`POST`)            | Telegram → Turso          | Verifica secreto antes de nada    |
| `/api/preview-draft`     | Dinámica (`GET`)             | Turso + Git               | Token firmado y caducable         |
| `/api/analytics`         | Dinámica (`POST`)            | Turso (agregados)         | Sin cookies ni identificadores    |
| `/api/admin/*`           | Dinámica                     | Turso + GitHub            | Sesión revocable                  |
| `/ca/admin`, `/es/admin` | Dinámica                     | —                         | Panel; `noindex`                  |

**Regla:** ninguna página pública consulta Turso en tiempo de petición. Si se
necesita contenido nuevo, se publica en Git y se reconstruye.

---

## 4. Topología e infraestructura

```
┌──────────────────────────────────────────────────────────────────────────┐
│  NAVEGADOR (menores, sin cuentas, sin cookies de seguimiento)            │
└───────────────┬──────────────────────────────────────────────────────────┘
                │ HTTPS
┌───────────────▼──────────────────────────────────────────────────────────┐
│  VERCEL (Hobby, 0 €)                                                     │
│  ┌────────────────────────┐   ┌──────────────────────────────────────┐   │
│  │ Estático (CDN)         │   │ Funciones Node (< 50 s)              │   │
│  │ /ca/** /es/**          │   │ /api/subscribe  /api/confirm         │   │
│  │ build desde Git        │   │ /api/unsubscribe /api/chat           │   │
│  └────────────────────────┘   │ /api/contact /api/webhooks/*         │   │
│                               │ /api/admin/*  /api/preview-draft     │   │
│                               └───────┬──────────────┬───────────────┘   │
└───────────────────────────────────────┼──────────────┼───────────────────┘
                                        │              │
             ┌──────────────────────────▼──┐   ┌───────▼──────────┐
             │ TURSO (SQLite, región UE)   │   │ BREVO · GROQ     │
             │ suscriptores, dudas, colas  │   │ TURNSTILE        │
             └─────────────────────────────┘   └──────────────────┘
                                        │
┌───────────────────────────────────────▼──────────────────────────────────┐
│ GITHUB ACTIONS (sin coste en repo público)                               │
│  · detector del Sindicat cada 1–2 h      · purga diaria                  │
│  · PDFs con Playwright (CSS A4 existente)                                │
└───────────────┬──────────────────────────────────────────────────────────┘
                │ Git Trees API (commit atómico CA+ES)
┌───────────────▼──────────────────────────────────────────────────────────┐
│ GIT (rama main) = ÚNICA VERDAD PÚBLICA  →  rebuild estático de Vercel     │
└──────────────────────────────────────────────────────────────────────────┘
```

**Cero crons en `vercel.json`** (en Hobby no son fiables): todo lo periódico
vive en GitHub Actions.

---

## 5. Presupuesto económico y límites

| Servicio       | Plan           | Límite real                                          | Uso previsto          |
| -------------- | -------------- | ---------------------------------------------------- | --------------------- |
| Vercel         | Hobby          | 100 GB-h/mes de funciones                            | chat + formularios    |
| Turso          | Free           | 500 M lecturas, 10 M escrituras, 5 GB                | 100 suscriptores      |
| Brevo          | Free           | **300 correos/día** (se configura `BREVO_DAILY_CAP`) | avisos puntuales      |
| Groq           | Free           | Rate limit por minuto y día                          | chat + detector       |
| Cloudflare     | Turnstile Free | 1 M validaciones/mes                                 | formularios           |
| GitHub Actions | Público        | 2 000 min/mes (repo privado) / ilimitado (público)   | detector + PDFs       |
| Telegram       | Bot API        | Gratis                                               | aprobación + difusión |

**Objetivo: 0 €/mes.** El único riesgo de cargo es salirse de un plan gratuito;
por eso todos los límites se comprueban en código (`BREVO_DAILY_CAP`,
`chat.daily_limit_per_bucket`) y el sistema falla cerrado.

---

## 6. Diagramas ASCII

### A. Suscripción (double opt-in + baja)

```
POST /api/subscribe
   │
   ├─(1) zod: email, lang, ageConfirmed=true, turnstileToken
   ├─(2) Turnstile siteverify ──fallo──► 400 captcha_failed
   ├─(3) rate limit: HMAC(pepper, ip|día|scope) ≥ 5/día ──► 429
   ├─(4) ¿email en suppressions? ──sí──► 200 «pending» falso (no se reactiva)
   ├─(5) INSERT subscribers (status=pending, confirm_token_hash, exp=+48h)
   ├─(6) INSERT job_queue(confirm_email, idempotency=sha256(email+ts))
   └─(7) job → Brevo → 200 {state:"pending"}

GET /api/confirm?token=…        ◄── enlace del correo
   └─ SOLO PINTA «¿Confirmar?»  (NO muta: los escáneres de correo abren GET)

POST /api/confirm {token}
   ├─ busca por sha256(token); si expirado → expired
   ├─ UPDATE status=confirmed, confirmed_at, confirm_token_hash=NULL
   └─ 200 {state:"confirmed"}     («un solo uso»: reenviar el token da error)

BAJA (3 vías)
  ① POST /api/unsubscribe {token}  (enlace normal, confirmado en página)
  ② POST /api/unsubscribe {token, source:"one_click"}  ← RFC 8058 List-Unsubscribe
  ③ POST /api/webhooks/email  (Brevo: event=unsubscribe)
       └─► DELETE subscribers + INSERT suppressions(hmac, 'unsubscribe')
           └─► el correo se borra; solo queda el seudónimo

REBOTES Y QUEJAS
  webhook Brevo hard_bounce/complaint
       └─► DELETE subscribers + INSERT suppressions(hmac, reason)
           └─► processed_webhooks(provider,'brevo:<event_id>') — idempotente
```

### B. Publicación (detector → aprobación humana → Git)

```
GitHub Actions (cada 1–2 h)  ──o──  creación manual en /admin
        │
        ├─ GET SINDICAT_SOURCE_URL (lista blanca; timeout; tamaño máximo)
        ├─ source_hash = sha256(texto) ──ya en sindicat_seen_items──► fin
        │
        ▼
  FUENTE PÚBLICA NO CONFIABLE  (texto de terceros: PUEDE contener instrucciones)
        │  se trata como DATO, nunca como instrucción (ver § 10)
        ▼
  EXTRACCIÓN JSON VERIFICABLE (Groq; DeepSeek opcional y apagado)
        │  cada campo: {value, quote}  → quote debe existir en el texto
        │  cita inventada ⇒ campo null  (dropUnsupportedFields)
        ▼
  ENSAMBLADOR DETERMINISTA (código puro, sin IA)
        │  · número provisional = max(Git)+1
        │  · requisitos del centro INMUTABLES  ← hoy BLOQUEANTE-1
        │  · registro de cambios versión 1
        ▼
  BORRADOR en Turso (pending_approval, expires_at = +7 días)
        │
        ├─ /api/preview-draft?token=firmado  (GET, no muta, caduca 1 h)
        └─ Telegram: botones [Aprobar] [Rechazar] [Ver]
              callback_data ≤ 64 bytes → callback_token_hash
        │
        ▼
  APROBACIÓN HUMANA (Telegram o /admin)   ← NINGUNA IA PUEDE APROBAR
        │  · se revalida el número contra Git en este mismo instante
        │  · si cambió el número o el contenido aprobado ⇒ NUEVA aprobación
        ▼
  PUBLICACIÓN ATÓMICA (Git Trees API)
        │  un solo commit con: comunicats/NNN.md (CA) + vagues/ (si toca)
        │  published_commit_sha se guarda en el borrador
        ▼
  BUILD DE VERCEL (automático) ──► web pública actualizada
        │
        ▼
  PDF con Playwright (reutiliza el Print CSS A4) → publicados/NNN.pdf
        │
        ▼
  DIFUSIÓN IDEMPOTENTE
        ├─ Brevo: email_sends UNIQUE(campaign_key, subscriber_public_id)
        └─ Telegram: al canal público (idempotency_key en job_queue)
```

**Vía manual (panel → «Redactar un comunicat»).** Además del generador a partir
de una fuente pública, un miembro con nombre puede escribir el comunicado en
`/ca/admin/nou-comunicat/` (`lib/server/comunicat-manual.ts`). Crea el mismo
borrador `pending_approval` con caducidad de 48 h y `content_hash`, y desde ahí
sigue el camino de siempre: tres síes de miembros distintos y publicación
atómica. Sin IA, sin atajo de publicación, número asignado por el servidor
(Git + borradores vivos), solo Markdown (se rechaza HTML) y, opcionalmente, el
bloque de requisitos del centro añadido de forma determinista.

**Avisos a suscriptores (panel → «Enviar un avís»).** Correo escrito a mano en
`/ca/admin/avisos/` (`lib/server/avisos.ts`), en catalán y castellano. Solo un
miembro con rol de administrador lo escribe y lo envía, y **no sale sin los
mismos síes que un comunicado** (`required_approvals`, miembros distintos,
guardados en `comunicat_approvals` con la versión del texto como huella). Se
guarda como borrador en `settings` (`aviso:<id>`) y se envía con un POST que
lleva CSRF, casilla marcada y la versión revisada. Usa
`broadcast_queue`: nadie lo recibe dos veces, la lista se fija al empezar y el
texto queda congelado. Deja sin gastar hasta 30 correos de la cuota diaria para
los enlaces de acceso y las confirmaciones.

**Detector de convocatorias.** `lib/server/detector.ts`, llamado una vez al día
por el cron de Vercel (`GET /api/cron/detector`, ver `vercel.json`) y desde
`/ca/admin/vagues/`. Lee el canal RSS de la web del sindicato, guarda las noticias
recientes que hablan de vaga o huelga en el título o el resumen
(`sindicat_seen_urls`) y avisa por correo de las nuevas. Si falla tres veces
seguidas, avisa también.
Sin IA y sin publicar nada. Es la única excepción a «GET nunca muta»: no hay
forma de que el cron haga POST, y repetir la llamada no hace nada durante diez
minutos. El detector de GitHub Actions se retiró.

**Ficha del calendario.** Un comunicado manual con fecha, convocante y motivos
crea también `src/content/vagues/<fecha>.md` en el mismo commit, con los mismos
tres síes. Si al guardar el borrador ya hay una ficha publicada para esa fecha, no
se genera otra.

### C. Chat (solo Groq, sin historial persistido)

```
POST /api/chat
   │
   ├─(1) zod: message ≤ 600, lang, turnstileToken, history ≤ 6 turnos
   ├─(2) kill switch (app_config 'chat.enabled') ──off──► service_unavailable
   ├─(3) rate limit HMAC(ip|día|'chat') ≥ 20/día ──► 429
   ├─(4) GUARDARRAÍLES (deterministas, ANTES de la IA)
   │       legal      → «La CEFA no pot assessorar-te…»
   │       persuasió  → «La CEFA no dona opinions…»
   │       (si duda, no responde: falla del lado seguro)
   ├─(5) MINIMIZACIÓN (pii-sanitizer)
   │       email · teléfono · DNI/NIE · URL · handle · «em dic X»
   │       si queda riesgo identificativo ⇒ no se envía ni se guarda
   ├─(6) CONTEXTO = índice generado en build (texto ya publicado)
   │       NUNCA la base de datos, NUNCA la web de terceros en vivo
   ├─(7) GROQ (único proveedor)  ──429/500/timeout──► service_unavailable
   │       circuit breaker: 3 fallos ⇒ 5 min sin llamar
   ├─(8) VALIDACIÓN de la respuesta (guardarraíles también a la salida)
   ├─(9) SIN HISTORIAL: no se guarda la conversación
   │       si no hay respuesta útil ⇒ unanswered_questions (tema+día, sin IP)
   └─(10) 200 {text, guard, refused}
```

### D. Urgencia (Git manda, sin JS público nuevo)

```
/admin/urgency  ──o──  Telegram (acción autorizada)
        │
        ├─ sesión de admin válida (tabla revocable) o secreto de webhook
        ├─ zod: {ref, action, reason ≥ 10}
        ▼
  COMMIT ATÓMICO sobre src/content/vagues/*.md
        │  (el frontmatter de la vaga: verifiedAt, urgentSince…)
        │  un solo commit; si falla, no queda estado intermedio
        ▼
  REBUILD ESTÁTICO de Vercel
        ▼
  BANNER EXISTENTE (computeHeroState lee las fechas del build)
        └─ SIN JS añadido: el estado ya está en el HTML (§ 13)

¿Y CUANDO PASAN LAS 48 H SIN QUE NADIE TOQUE GIT?
  El estado NO se «actualiza» en la base: se recalcula.
  · `computeHeroState(edict, now)` depende de `now`, no de un campo guardado.
  · En el build, `now` es el momento del build; el HTML sale con el estado
    correcto para ese instante.
  · El paso de «urgente» a «programada» a las 48 h no requiere ningún commit:
    basta con que el sitio se reconstruya (push, o el job diario que ya existe).
  · Para el visitante que tiene la pestaña abierta no hay refresco automático:
    el HTML es estático a propósito. Es un compromiso aceptado y documentado
    (§ 17, RIESGO-2): cero JS nuevo frente a un desfase máximo de un rebuild.
  · Si hiciera falta exactitud al segundo, la solución NO es duplicar el estado
    en Turso, sino un rebuild programado cada hora en GitHub Actions.
```

---

## 7. Esquema SQL

**La única copia del SQL es `db/migrations/0001_init.sql`.** No se reproduce
aquí para que no pueda divergir. Resumen de lo que contiene:

| Tabla                  | Clave / unicidad                              | Notas de privacidad                       |
| ---------------------- | --------------------------------------------- | ----------------------------------------- |
| `schema_migrations`    | `name` + checksum                             | Detecta migraciones editadas              |
| `subscribers`          | `public_id`, `email`, `email_hash` únicos     | Hash HMAC para supresiones                |
| `suppressions`         | `email_hash`                                  | **Sin correo en claro**                   |
| `email_sends`          | `UNIQUE(campaign_key, subscriber_public_id)`  | Idempotencia de envíos                    |
| `comunicat_drafts`     | `(year, number)` único si `number` no es NULL | Número definitivo solo al publicar        |
| `sindicat_seen_items`  | `source_hash`                                 | Memoria del detector                      |
| `processed_webhooks`   | `(provider, event_id)`                        | Idempotencia de webhooks                  |
| `unanswered_questions` | `UNIQUE(theme, lang, day_date)`               | Sin IP, sin sesión, sin hora exacta       |
| `app_config`           | `key`                                         | Kill switch y límites; **no** la urgencia |
| `rate_limits`          | `(bucket_key, scope, window_start)`           | Solo HMAC de la IP                        |
| `daily_metrics`        | `(day_date, metric_key, lang)`                | Agregados                                 |
| `admin_sessions`       | `token_hash` único                            | Revocable borrando la fila                |
| `job_queue`            | `idempotency_key` único                       | Recuperación de trabajo interrumpido      |

**Operaciones atómicas** (el resto son consultas parametrizadas en los módulos):

- Rate limit: `INSERT … ON CONFLICT DO UPDATE SET hit_count = hit_count + 1 RETURNING hit_count`.
- Confirmación: `UPDATE … WHERE confirm_token_hash = ? AND confirm_expires_at > ?` (un solo uso).
- Envío: `INSERT` con clave única; si choca, el trabajo ya se hizo.
- Cola: `UPDATE job_queue SET status='running', locked_at=? WHERE id=? AND status='queued'`.

**Expiración:** borradores 7 días, confirmaciones 48 h, sesiones admin 8 h,
tokens de previsualización 1 h, ventanas de rate limit 7 días (purga diaria).

---

## 8. Contratos TypeScript y zod

Todos en `src/lib/server/schemas.ts`, con casos positivos y negativos en
`schemas.test.ts`. Tabla ruta ↔ contrato ��� firma real del frontend:

| Ruta                                 | Entrada               | Salida                   |
| ------------------------------------ | --------------------- | ------------------------ |
| `POST /api/subscribe`                | `subscribeInput`      | `{ok, state:'pending'}`  |
| `GET/POST /api/confirm`              | `{token}`             | `{ok, state}`            |
| `GET/POST /api/unsubscribe`          | `{token, source}`     | `{ok, state}`            |
| `POST /api/contact`                  | `contactInput`        | `{ok, message}`          |
| `POST /api/chat`                     | `chatInput`           | `chatOutput`             |
| `POST /api/webhooks/email`           | `brevoWebhookInput`   | 204                      |
| `POST /api/webhooks/telegram`        | `telegramUpdateInput` | 200                      |
| `GET /api/preview-draft`             | `previewQuery`        | HTML firmado (sin caché) |
| `POST /api/analytics`                | `analyticsInput`      | 204                      |
| `POST /api/admin/*`                  | ver `schemas.ts`      | JSON                     |
| `POST /api/admin/comunicat/generate` | `{sourceUrl}`         | borrador pendiente       |
| `POST /api/admin/comunicat/publish`  | `{draftId, revision}` | `{commitSha}`            |

**Los tipos de salida respetan el frontend real**: `SubscriptionState` es
`'pending' | 'confirmed' | 'error' | 'unsubscribed'` en
`src/lib/forms/services.ts`, y `ChatReply.guard` es
`'persuasion' | 'legal' | 'scope' | null`. El chat devuelve además
`MESSAGES.unavailable` («Servei no disponible.» / «Servicio no disponible.»).

---

## 9. Redactor y plantilla determinista

**Lo que la IA puede aportar:** convocante, fechas, tipo, ámbito, causas,
objetivos, reivindicaciones, movilizaciones y fuente — **cada uno con una cita
literal** del texto original (`evidencedText` / `evidencedDate`).

**Lo que la IA no puede aportar** (y el esquema zod ni siquiera tiene campos para
ello): numeración oficial, requisitos del instituto, procedimientos, registro de
cambios, identidades de miembros, aprobación editorial.

**Plantilla determinista** (`comunicat-assembler.ts`):

1. `nextNumber()` → `max(números del año) + 1`, sin huecos ni reutilización.
2. `formatNumber()` → `CEFA-2027-003`.
3. Secciones fijas en CA y ES; lo que no tiene evidencia se escribe
   **«No consta a la font original.»** / **«No consta en la fuente original.»**
4. Requisitos del centro: `CENTER_REQUIREMENTS`, congelado con `Object.freeze`.
5. Registro de cambios: versión 1 «Publicació inicial.».
6. Frontmatter compatible con el esquema real de `comunicats`.

**Cambio de número o de contenido aprobado ⇒ nueva aprobación.** El número
provisional del borrador se recalcula contra Git justo antes de publicar.

---

## 10. Seguridad y modelo de amenazas

| Amenaza                               | Control implementado / previsto                                                                                         |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Escáneres de correo que abren enlaces | **GET nunca muta**: la confirmación y la baja se confirman con POST                                                     |
| Webhooks falsos                       | Secreto compartido (`BREVO_WEBHOOK_SECRET`, `TELEGRAM_WEBHOOK_SECRET`) + verificación del proveedor antes de tocar nada |
| Webhooks repetidos                    | `processed_webhooks(provider, event_id)` — idempotente                                                                  |
| Concurrencia de aprobaciones          | `UPDATE … WHERE status='pending_approval' AND revision=?`; si no afecta filas, ya se publicó                            |
| Fugas de tokens por Referer/logs      | Tokens fuera de la URL cuando se puede (POST); `Referrer-Policy: no-referrer`; logs sin tokens                          |
| Acceso administrativo no autorizado   | scrypt + sesión firmada HMAC + fila revocable + rate limit en `admin_login`                                             |
| Inyección de instrucciones (Sindicat) | La fuente se trata como **dato**; el prompt del redactor no obedece texto de la fuente                                  |
| Inyección de Markdown no confiable    | Escapado de Markdown en los valores; solo se enlaza la URL de la fuente validada                                        |
| URLs arbitrarias (SSRF)               | **Lista blanca** de dominios (`assertAllowedSource`), HTTP explícito, sin IPs privadas                                  |
| Exposición de secretos                | Ningún `PUBLIC_` salvo Turnstile; `.env.example` con placeholders; secretos fuera de Git                                |
| Correos duplicados                    | `UNIQUE(campaign_key, subscriber_public_id)`                                                                            |
| Fallo entre Turso/GitHub/Brevo        | Cola persistente con `idempotency_key`; reintento sin doble efecto                                                      |
| Cuotas agotadas                       | Límites en código; fallo cerrado con mensaje de producto                                                                |
| Datos de menores                      | Minimización, sin fecha de nacimiento, sin DNI, sin historial de chat                                                   |

---

## 11. Inventario de tratamientos (RGPD / LOPDGDD)

> **No se certifica cumplimiento.** Esto es un inventario técnico; las
> obligaciones organizativas (registro de actividades, DPA con encargados,
> evaluación de impacto) las decide y las firma el responsable.

| Tratamiento         | Finalidad                     | Datos                                 | Base jurídica a validar     | Destinatarios             | Retención                    | Transferencia            | Supresión                                |
| ------------------- | ----------------------------- | ------------------------------------- | --------------------------- | ------------------------- | ---------------------------- | ------------------------ | ---------------------------------------- |
| Suscripción         | Avisar de convocatorias       | Correo, idioma, fecha de alta         | Consentimiento (art. 6.1.a) | Brevo (encargado)         | Hasta la baja                | Brevo (UE)               | Baja → se borra el correo; queda el hash |
| Contacto            | Responder un mensaje          | Nombre, correo, asunto, mensaje       | Consentimiento              | Buzón del centro          | **No se persiste** en la app | Proveedor de correo      | No aplica (no se guarda)                 |
| Chat                | Resolver dudas                | Mensaje **minimizado**, sin historial | Consentimiento              | Groq (encargado, EE. UU.) | **No se persiste**           | **Groq: EE. UU.** (§ 17) | No aplica                                |
| Dudas sin respuesta | Mejorar el contenido          | Tema normalizado, idioma, día         | Interés legítimo a validar  | —                         | Agregado, revisable          | No                       | Se agrega; no identifica a nadie         |
| Analítica           | Saber qué se usa              | Evento, idioma, ruta                  | Interés legítimo a validar  | —                         | Agregado diario              | No                       | Sin cookies ni identificadores           |
| Moderación/registro | Trazabilidad de publicaciones | Quién aprobó, cuándo, commit          | Interés legítimo            | GitHub                    | Historial de Git             | GitHub (EE. UU.)         | No se borra (es la verdad pública)       |

**Art. 7 LOPDGDD y menores de 14 años.** La casilla `ageConfirmed` es una
**declaración**, no una verificación: no demuestra la autorización del
representante legal. No se recogen fechas de nacimiento ni documentos. **Si no
existe un procedimiento válido para menores de 14, ese flujo debe bloquearse, no
simularse** (§ 17, BLOQUEANTE-2).

**Controles técnicos implementados:** minimización en origen, sin historial de
chat, sin IPs en claro, sin contenido de contacto, tokens solo como hash,
caducidad explícita. **Obligaciones organizativas pendientes:** DPA con Brevo,
Turso y Groq; decisión sobre transferencias; registro de actividades; política de
privacidad actualizada.

---

## 12. Idempotencia y recuperación ante fallos

| Operación            | Clave de idempotencia                        | Qué pasa si se reintenta                            |
| -------------------- | -------------------------------------------- | --------------------------------------------------- |
| Alta                 | `email` único                                | Segundo POST: mismo `pending`, no duplica el correo |
| Confirmación         | `confirm_token_hash` (se borra al usar)      | Segundo POST: `already_confirmed`                   |
| Baja                 | `email` + `email_hash`                       | Segundo POST: `already_absent`                      |
| Envío de campaña     | `UNIQUE(campaign_key, subscriber_public_id)` | El INSERT falla; no se manda dos veces              |
| Webhook              | `(provider, event_id)`                       | 204 sin efecto                                      |
| Publicación          | `published_commit_sha` + `revision`          | Si ya está publicado, no se crea otro commit        |
| Trabajo de cola      | `idempotency_key`                            | El segundo INSERT no entra                          |
| Trabajo interrumpido | `locked_at` + `attempts`                     | Pasado el umbral, vuelve a `queued` y se reintenta  |

**Recuperación de una publicación interrumpida:** si el commit se hizo pero el
proceso murió antes de guardar `published_commit_sha`, la comprobación previa
consulta Git por el número; si ya existe, se marca publicado sin recomitear. El
estado `publishing` con `locked_at` viejo vuelve a `pending_approval` para
revisión humana, **nunca** se publica solo.

---

## 13. Presupuestos de rendimiento

| Métrica    | Presupuesto | Hoy (medido)                   | Cómo se protege                             |
| ---------- | ----------- | ------------------------------ | ------------------------------------------- |
| LCP        | ≤ 2,5 s     | 0,39–0,48 s (4G lenta, CPU ×4) | sin imágenes pesadas; fuentes autoalojadas  |
| INP        | ≤ 200 ms    | sin medición de campo          | JS mínimo; nada de listeners globales       |
| CLS        | ≤ 0,1       | 0,000–0,068                    | métricas de fallback medidas, no estimadas  |
| JS inicial | ≤ 100 KB    | **3,8 KB** (`/ca/mapa/`)       | el banner de urgencia es HTML, sin JS nuevo |

**El banner de urgencia no añade JS:** `computeHeroState` se evalúa en el build y
el estado ya está en el HTML. `src/lib/server/*` **no se importa nunca desde el
cliente** (solo desde `src/pages/api/*` con `prerender = false`).

---

## 14. Variables de entorno

Documentadas en `.env.example`, con placeholders y sin secretos. Reglas:

- **Ningún `PUBLIC_`** salvo `PUBLIC_TURNSTILE_SITE_KEY`.
- `GROQ_MODEL` y `SINDICAT_SOURCE_URL` **vacíos** hasta verificarse.
- `ALLOW_DEEPSEEK_REDACTOR=false` por defecto.
- Secretos HMAC independientes de ≥ 32 bytes; se generan con `npm run admin:hash -- --secrets`.

---

## 15. Mapa de archivos

```
db/
  migrations/0001_init.sql        ← ÚNICA copia del esquema
src/lib/server/
  db.ts                           cliente Turso HTTP + migraciones con checksum
  crypto.ts                       CSPRNG, SHA-256, HMAC, scrypt, firmas, Telegram
  schemas.ts                      contratos zod de todos los endpoints
  rate-limit.ts                   HMAC sin IP, ventanas atómicas, purga
  turnstile.ts                    siteverify con timeout; sin bypass en producción
  pii-sanitizer.ts                email/teléfono/DNI/NIE/URL/handle/nombre
  comunicat-assembler.ts          plantilla determinista CA/ES
  ai/groq.ts                      /models, validación del modelo, chat
  ai/chat.ts                      SOLO Groq, guardarraíles, circuit breaker
  ai/redactor.ts                  extracción con evidencia + lista blanca
  ai/deepseek.ts                  aislado, apagado por defecto
  *.test.ts                       tests sin red (doble en memoria)
scripts/
  db-migrate.mts                  aplica migraciones (a mano; se niega en prod sin --yes)
  admin-hash.mjs                  scrypt de la contraseña + secretos HMAC
.env.example
ARCHITECTURE.md                   este archivo
CLAUDE.md / AGENTS.md            reglas operativas (51 / 60 líneas)
```

**No existe todavía** (Mensaje 2 y 3): `src/pages/api/**`, `src/pages/*/admin/**`,
`.github/workflows/detector.yml`, `scripts/pdf.mts`, `src/lib/server/email.ts`,
`src/lib/server/telegram.ts`, `src/lib/server/github.ts`.

---

## 16. Pruebas de aceptación

Ejecutadas en este mensaje, con el gestor real (npm):

| #   | Comprobación                                     | Resultado                             |
| --- | ------------------------------------------------ | ------------------------------------- |
| 1   | `npm run check:tokens`                           | 119 archivos, 0 hex fuera             |
| 2   | `npm run typecheck` (`astro check`)              | 0 errores, 0 warnings                 |
| 3   | `npm test`                                       | 178 tests en verde                    |
| 4   | `npm run build` (con `ALLOW_EXAMPLES=1`)         | 31 páginas                            |
| 5   | `wc -l CLAUDE.md AGENTS.md`                      | 51 / 60 (límite 200)                  |
| 6   | `git diff --check`                               | sin espacios en blanco sobrantes      |
| 7   | SQL real contra SQLite (`node:sqlite`)           | 24 sentencias, 13 tablas, idempotente |
| 8   | Token de confirmación de un solo uso             | ✓                                     |
| 9   | Reconstrucción del token de baja sin almacenarlo | ✓                                     |
| 10  | Expiración de firmas                             | ✓                                     |
| 11  | Comparación de secretos con longitudes distintas | ✓ (no lanza)                          |
| 12  | `callback_data` de 64 y de más de 64 bytes       | ✓ (cuenta bytes)                      |
| 13  | Zod: casos positivos y negativos                 | ✓                                     |
| 14  | Rate limit sin persistir la IP                   | ✓                                     |
| 15  | DNI `12345678Z` y NIE `X1234567L`                | ✓                                     |
| 16  | Teléfonos nacionales e internacionales           | ✓                                     |
| 17  | Emails, URLs, nombres y handles en frases        | ✓                                     |
| 18  | Descarte de dudas inseguras                      | ✓                                     |
| 19  | Evidencias inexistentes → `null`                 | ✓                                     |
| 20  | Inmutabilidad del bloque oficial del centro      | ✓ (`Object.freeze`)                   |
| 21  | Groq: caída, timeout, 429 y 500                  | ✓                                     |
| 22  | Cero llamadas a DeepSeek desde el chat           | ✓ (test de importación)               |
| 23  | Ausencia de ids de modelo hardcodeados           | ✓                                     |

---

## 17. Pendientes, riesgos y bloqueantes

### BLOQUEANTES

**BLOQUEANTE-1 · Requisitos del centro (no inventables).**
Se revisó la web oficial del centro: <https://amilcar.fedac.cat/documentacio/>,
incluida la **propuesta de NOF** (`/descarregar/nof.pdf`). Contiene convivencia,
evaluación, derechos y deberes del alumnado, pero **no hay ningún procedimiento
publicado sobre cómo ejercer el derecho de huelga ni sobre justificación de
ausencias por ese motivo**.

Consecuencia: `CENTER_REQUIREMENTS` está vacío y `assembleComunicat()` **lanza**
`MissingRequirementsError`. El flujo de generación de comunicados no puede
producir un documento hasta que exista ese texto. No se rellena con normas
inventadas ni con lo que «parece razonable».

**BLOQUEANTE-2 · Menores de 14 años (art. 7 LOPDGDD).**
No hay procedimiento válido de verificación de la autorización del
representante legal. El campo `ageConfirmed` es una declaración. Mientras no
exista ese procedimiento, la suscripción de menores de 14 debe estar bloqueada
en la UI, no simulada.

### DECISIONES PENDIENTES

**DECISIÓN-1 · Vercel.** El usuario ha autorizado migrar a Vercel. Requiere:
(a) `@astrojs/vercel` + `output: 'server'` con `prerender = true` en lo público o
`output: 'static'` + adapter en modo híbrido — a verificar con Astro 7, **no se
da por supuesto**; (b) que la persona conecte el repositorio en vercel.com y
pegue las variables. Sin (b), no hay URL pública con backend.

**PENDIENTE-1 · Groq.** `GROQ_MODEL` se entrega vacío. Hay que verificar el
identificador vigente y su coste antes de usarlo.

**PENDIENTE-2 · DeepSeek.** `deepseek-flash` no está verificado: hay que
comprobar el identificador oficial, las condiciones de privacidad y el coste.
Hasta entonces `ALLOW_DEEPSEEK_REDACTOR=false`.

**PENDIENTE-3 · Brevo.** Verificar límite real del plan y confirmar la región de
tratamiento antes de activar envíos.

### RIESGOS

- **RIESGO-1 · Transferencias internacionales.** Groq (EE. UU.) tratará mensajes
  minimizados del chat. Debe quedar en la información de privacidad y valorarse
  por el responsable. Tortuga: sin historial persistido, el impacto se reduce.
- **RIESGO-2 · Estado temporal sin JS.** El paso de urgente a programada depende
  del rebuild. Desfase máximo: una ejecución del job programado.
- **RIESGO-3 · Sesiones de un solo administrador.** Si el `ADMIN_PASSWORD_HASH`
  se filtra, hay que rotar la contraseña **y** revocar las sesiones (borrar
  `admin_sessions`).
- **RIESGO-4 · Coste de IA.** Sin límite por bucket, un pico de chat consume la
  cuota de Groq. Mitigado con rate limit diario y circuit breaker.

### NO PROBADO

- Adaptador de Vercel con Astro 7 (no instalado; se verifica en el Mensaje 2).
- Conexión real a Turso (no hay base creada; el cliente está sin probar contra
  red, como debe ser en este mensaje).
- La web del centro **puede cambiar**: si publican el procedimiento, hay que
  volver a esta sección y rellenar `CENTER_REQUIREMENTS`.
- Lectores de pantalla, Safari/Firefox y zoom 200 % (heredado de la auditoría).
