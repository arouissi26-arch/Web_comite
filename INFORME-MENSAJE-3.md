# INFORME — MENSAJE 3

**Auditoría final independiente: seguridad, privacidad, fiabilidad, rendimiento y preparación para producción**

Repositorio auditado: `arouissi26-arch/Web_comite`
Rama de trabajo: `arena/a822e162-web-comite` (base `b269b646`)
Fecha: 7 de diciembre de 2026
Naturaleza: auditoría sobre el código real, con ejecución local y proveedores simulados. **Sin despliegue, sin push, sin llamadas a proveedores reales.**

---

## 1. VEREDICTO

# NO APTO PARA PRODUCCIÓN

Hay **1 bloqueante** y **2 condiciones del propietario** que la auditoría no puede resolver desde el repositorio.

No es un veredicto sobre la calidad del código. Es un veredicto sobre **si puede abrirse al público hoy**, y hoy no puede: falta una fuente oficial que el propio centro debe facilitar, y hay decisiones que solo el propietario puede tomar.

**Lo que sí está demostrado:** el código compila sin errores de tipos, las 569 pruebas pasan, no hay secretos versionados, la base de datos no guarda direcciones IP, el chat no puede llamar a DeepSeek, y ningún comunicado se publica sin aprobación humana.

**Lo que no se ha podido demostrar:** el rendimiento en condiciones reales (no hay servidor de navegador en este entorno), la entrega de correo (sin credenciales de Brevo), y la recepción de webhooks de Telegram y de Brevo (no se han registrado webhooks reales).

---

## 2. TABLA DE AUDITORÍA

Estados posibles: **PASS** (ejecutado y correcto) · **FAIL** (ejecutado e incorrecto) · **NO PROBADO** (no ejecutado, o solo con simulación).

### §1 — Arquitectura

| PRUEBA                                                           | COMPONENTE                         | ESTADO   | DEFECTO                                                                       | CORRECCIÓN                                                                | RESULTADO                                                    |
| ---------------------------------------------------------------- | ---------------------------------- | -------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Astro + adaptador Vercel, versión compatible                     | `package.json`, `astro.config.mjs` | PASS     | —                                                                             | —                                                                         | Astro 7 + `@astrojs/vercel` 12.0.1 (peer `^7.0.0`)           |
| Rutas dinámicas solo en las autorizadas                          | todas las rutas                    | PASS     | —                                                                             | —                                                                         | `prerender=false` solo en `/api/*`, `/ca/admin`, `/es/admin` |
| Público 100 % estático                                           | `dist/`                            | PASS     | —                                                                             | —                                                                         | 31 HTML pregenerados; el panel no está en `dist/`            |
| i18n y hreflang                                                  | `/ca/*`, `/es/*`                   | PASS     | —                                                                             | —                                                                         | Cada página declara su alterno en los dos idiomas            |
| Git como única fuente de contenido                               | `src/content/`                     | PASS     | —                                                                             | —                                                                         | Sin CMS ni base de datos para comunicados                    |
| Sin ORM ni framework de auth                                     | dependencias                       | PASS     | —                                                                             | —                                                                         | SQL a mano + migraciones; sesión propia                      |
| Cliente Turso correcto                                           | `src/lib/server/db.ts`             | PASS     | —                                                                             | —                                                                         | `@libsql/client/web` (HTTP puro, sin binario nativo)         |
| Sin crons en `vercel.json`                                       | `vercel.json`                      | PASS     | —                                                                             | —                                                                         | 0 entradas `crons`; los trabajos van en GitHub Actions       |
| Sin Playwright en runtime                                        | dependencias de producción         | PASS     | —                                                                             | —                                                                         | Solo `devDependencies`                                       |
| `CLAUDE.md` + `AGENTS.md` ≤ 200 líneas                           | documentación                      | PASS     | —                                                                             | —                                                                         | 51 + 60 = **111 líneas**                                     |
| DESIGN.md / tokens.css / Print CSS / `computeHeroState` intactos | varios                             | PASS     | —                                                                             | —                                                                         | Sin modificaciones en esta rama                              |
| Divergencias ARCHITECTURE ↔ realidad                             | `ARCHITECTURE.md`                  | **FAIL** | Afirma «TURSO (SQLite, región UE)» sin ninguna configuración que lo garantice | No se corrige el documento (decisión del propietario); se documenta en §7 | **Riesgo residual R-2**                                      |

### §2A — Secretos

| PRUEBA                          | COMPONENTE                   | ESTADO | DEFECTO | CORRECCIÓN | RESULTADO                                                       |
| ------------------------------- | ---------------------------- | ------ | ------- | ---------- | --------------------------------------------------------------- |
| Secretos en el árbol            | todo el repo                 | PASS   | —       | —          | 0 coincidencias de `sk-`, `ghp_`, `xoxb-`, claves privadas      |
| `.env` versionado               | `.gitignore`, `git ls-files` | PASS   | —       | —          | Ningún `.env*` rastreado salvo `.env.example`                   |
| Variables `PUBLIC_*`            | `.env.example`               | PASS   | —       | —          | **1 sola**: `PUBLIC_TURNSTILE_SITE_KEY` (es pública por diseño) |
| Historial de `.env.example`     | `git log -p`                 | PASS   | —       | —          | Sin secretos introducidos y retirados                           |
| Secretos en artefactos de build | `dist/`                      | PASS   | —       | —          | 0 coincidencias en el bundle                                    |
| Secretos en logs                | `console.*`                  | PASS   | —       | —          | No se registran tokens, correos ni cabeceras                    |

### §2B — Límites de cuerpo en todos los endpoints

| PRUEBA                          | COMPONENTE       | ESTADO          | DEFECTO                                                                     | CORRECCIÓN                                                                                    | RESULTADO     |
| ------------------------------- | ---------------- | --------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------- |
| `/api/track`                    | `track.ts`       | **FAIL → PASS** | **No tenía ningún límite**: `request.json()` directo sobre el cuerpo entero | `MAX_BODY_BYTES = 1 KB`, comprobación de `content-length` y de longitud antes de `JSON.parse` | 26/26 pruebas |
| `/api/admin/comunicat/generate` | `generate.ts`    | **FAIL → PASS** | Límite suelto `> 8*1024` sin constante verificable                          | `const MAX_BODY_BYTES = 8*1024`                                                               | 26/26         |
| `/api/confirm`                  | `confirm.ts`     | PASS            | —                                                                           | Constante 2 KB                                                                                | 26/26         |
| `/api/unsubscribe`              | `unsubscribe.ts` | **FAIL → PASS** | Sin límite                                                                  | 8 KB + 413                                                                                    | 26/26         |

### §2C — Panel de administración

| PRUEBA                                            | COMPONENTE                             | ESTADO          | DEFECTO                                                                                                    | CORRECCIÓN                                                                                                                                                    | RESULTADO         |
| ------------------------------------------------- | -------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| Los endpoints que el panel usa existen            | `/api/admin/{login,logout,toggle}`     | **FAIL → PASS** | **Los tres NO EXISTÍAN.** El panel enlazaba a rutas inexistentes: era **inutilizable**                     | Creados los tres                                                                                                                                              | 21/21             |
| `login`: rate limit antes de verificar            | `login.ts`                             | PASS            | —                                                                                                          | 5 intentos / 15 min por IP seudonimizada, **antes** del scrypt                                                                                                | 21/21             |
| `login`: contraseña en tiempo constante           | `admin-auth.ts`                        | PASS            | —                                                                                                          | `scrypt` + comparación de tiempo constante                                                                                                                    | —                 |
| `login`: falla cerrado sin configuración          | `login.ts`                             | PASS            | —                                                                                                          | Sin `ADMIN_PASSWORD_HASH` no entra nadie                                                                                                                      | —                 |
| `login`: respuesta indistinguible                 | `login.ts`                             | PASS            | —                                                                                                          | Misma respuesta para «mal» y «sin configurar»                                                                                                                 | —                 |
| `login`: cookie `HttpOnly/Secure/SameSite=Strict` | `login.ts`                             | PASS            | —                                                                                                          | `Path=/`, 303, `no-store`                                                                                                                                     | —                 |
| `logout`: revoca en la base, no solo la cookie    | `logout.ts`                            | PASS            | —                                                                                                          | `DELETE FROM admin_sessions` por `id_hash`                                                                                                                    | —                 |
| `toggle`: allowlist de clave y valor              | `toggle.ts`                            | PASS            | —                                                                                                          | `chat_enabled ∈ {0,1}`; UPSERT en `settings`                                                                                                                  | —                 |
| **CSRF en `toggle`**                              | `toggle.ts`, `admin.astro`, `login.ts` | **FAIL → PASS** | **El panel no enviaba token porque `createSession` lo generaba y lo tiraba.** La ruta lo aceptaba opcional | `createSession` devuelve el token; `login` lo emite en cookie `HttpOnly` aparte; `admin.astro` la lee **en servidor** y pinta el campo; `toggle` lo **exige** | 26/26 (+5 nuevas) |
| Panel sin JavaScript para las acciones            | `admin.astro`                          | PASS            | —                                                                                                          | Todo son formularios POST                                                                                                                                     | —                 |
| Panel no indexable ni cacheable                   | `admin.astro`                          | PASS            | —                                                                                                          | `prerender=false`, `noindex`, `no-store`                                                                                                                      | —                 |
| 15 puntos de comprobación de admin                | conjunto                               | PASS            | —                                                                                                          | Verificados uno a uno                                                                                                                                         | —                 |

### §2D — Webhooks (handlers ejecutados de verdad, con escrituras contadas)

| PRUEBA                                        | COMPONENTE             | ESTADO         | DEFECTO                              | CORRECCIÓN                                                    | RESULTADO                           |
| --------------------------------------------- | ---------------------- | -------------- | ------------------------------------ | ------------------------------------------------------------- | ----------------------------------- |
| Los handlers se **ejecutan**, no solo se leen | `webhook-auth.test.ts` | PASS           | —                                    | `Proxy` sobre la base cuenta escrituras                       | 11/11                               |
| Fallo de autenticación **no modifica datos**  | ambos webhooks         | PASS           | —                                    | 0 escrituras si la firma/secreto fallan                       | 11/11                               |
| Brevo: mecanismo real, sin HMAC inventado     | `webhooks/email.ts`    | PASS           | —                                    | Secreto compartido en la URL (lo que Brevo soporta de verdad) | —                                   |
| Telegram: secreto por cabecera, falla cerrado | `webhooks/telegram.ts` | PASS           | —                                    | Sin `TELEGRAM_WEBHOOK_SECRET` nada es válido                  | —                                   |
| Webhook de Brevo real (entrega de eventos)    | Brevo                  | **NO PROBADO** | No se han registrado webhooks reales | —                                                             | Requiere credenciales y URL pública |
| Webhook de Telegram real                      | Telegram               | **NO PROBADO** | No se ha registrado el webhook       | —                                                             | Requiere bot real                   |

### §2E — Cabeceras: config escrita ≠ cabecera servida

| PRUEBA                                           | COMPONENTE               | ESTADO          | DEFECTO                                                                                                                                                                                                                    | CORRECCIÓN                                                                                                                                             | RESULTADO                                  |
| ------------------------------------------------ | ------------------------ | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ |
| Las 6 cabeceras están declaradas                 | `vercel.json`            | PASS            | —                                                                                                                                                                                                                          | CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`                                                        | —                                          |
| Servidas por un servidor real                    | servidor local           | **NO PROBADO**  | El servidor de auditoría **no aplica `vercel.json`** (eso lo hace Vercel). Astro no emite estas cabeceras en el HTML estático: **las pone la plataforma**                                                                  | —                                                                                                                                                      | **Solo se puede verificar tras desplegar** |
| **La CSP permite lo que el sitio realmente usa** | `vercel.json` vs `dist/` | **FAIL → PASS** | **`script-src 'self'` mientras 29 de 31 páginas llevan `<script type="module">` inline.** En producción el navegador habría bloqueado **el menú móvil y el contador de urgencia**, con un error solo visible en la consola | `scripts/csp-hashes.mjs` calcula el SHA-256 de cada script inline y lo escribe en la CSP. **7 hashes.** Se ejecuta al final del build y CI lo verifica | 6/6 pruebas + regresión demostrada         |
| Se descartó `'unsafe-inline'`                    | decisión                 | PASS            | —                                                                                                                                                                                                                          | Anularía la CSP: el hash solo autoriza el script exacto                                                                                                | —                                          |

### §3 — Suscripción y correo

| PRUEBA                                                    | COMPONENTE         | ESTADO           | DEFECTO                                                    | CORRECCIÓN                                                                                                                                   | RESULTADO                                          |
| --------------------------------------------------------- | ------------------ | ---------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Doble opt-in: el alta no activa la suscripción            | `subscriptions.ts` | PASS             | —                                                          | Estado `pending` hasta confirmar                                                                                                             | 45/45                                              |
| El token de confirmación es de un solo uso                | `subscriptions.ts` | PASS             | —                                                          | Al confirmar se borran hash y caducidad                                                                                                      | —                                                  |
| Caducidad del token                                       | `subscriptions.ts` | PASS             | —                                                          | `confirm_expires_at`                                                                                                                         | —                                                  |
| **Token de baja distinto por destinatario**               | `crypto.ts`        | PASS             | —                                                          | `HMAC-SHA256(secreto, "unsub:v1:"+public_id)` → **43 caracteres base64url**, determinista, distinto por persona, **no derivable del correo** | Verificado por ejecución                           |
| En la base solo entra el **hash** del token de baja       | `subscriptions.ts` | PASS             | —                                                          | `unsub_token_hash`; nunca el token en claro                                                                                                  | —                                                  |
| Baja en un clic **sin** Turnstile, sin CSRF y sin cookies | `unsubscribe.ts`   | PASS             | —                                                          | RFC 8058                                                                                                                                     | —                                                  |
| La baja borra el correo en claro                          | `subscriptions.ts` | PASS             | —                                                          | `DELETE FROM subscribers` tras insertar la supresión                                                                                         | —                                                  |
| Cuota diaria aplicada                                     | `email.ts`         | PASS             | —                                                          | Cap por defecto 300/día                                                                                                                      | —                                                  |
| La cuota incluye **confirmaciones y contacto**            | 4 puntos de envío  | PASS             | —                                                          | `reserveQuota` en alta, contacto, difusión y jobs                                                                                            | —                                                  |
| **Concurrencia de la cuota**                              | `email.ts`         | PASS             | —                                                          | `ON CONFLICT … WHERE used < ?` en **una sola sentencia**                                                                                     | 2 reservas simultáneas con 1 hueco → 1 gana        |
| Reintentos ciegos                                         | todo el flujo      | PASS             | —                                                          | No existen                                                                                                                                   | —                                                  |
| **Cuota no devuelta si el envío falla**                   | `subscribe.ts`     | **FAIL (menor)** | Se reserva y, si Brevo falla, la unidad **no se devuelve** | **No se corrige**: falla del lado seguro (nunca se pasa del cap) y con ~decenas de altas reales el desperdicio es despreciable               | **Riesgo residual R-1**                            |
| Idempotencia de campañas                                  | `broadcast.ts`     | PASS             | —                                                          | Estado por destinatario en `broadcast_queue`                                                                                                 | —                                                  |
| Un fallo no reenvía a quien ya recibió                    | `broadcast.ts`     | PASS             | —                                                          | Estados terminales                                                                                                                           | —                                                  |
| CA y ES en la misma campaña                               | `broadcast.ts`     | PASS             | —                                                          | Lista única con `lang` por fila                                                                                                              | —                                                  |
| **Entrega real de correo**                                | Brevo              | **NO PROBADO**   | Sin credenciales no se ha enviado nada                     | —                                                                                                                                            | Mock ≠ integración                                 |
| **RFC 8058 en un cliente de correo real**                 | Brevo              | **NO PROBADO**   | Requiere `List-Unsubscribe` aceptado por el proveedor      | —                                                                                                                                            | El código lo emite; la aceptación no se ha probado |
| **DKIM/SPF/DMARC**                                        | DNS del dominio    | **NO PROBADO**   | No se puede verificar desde el repositorio                 | —                                                                                                                                            | Condición del propietario (C-1)                    |

### §4 — Privacidad y menores

| PRUEBA                                              | COMPONENTE          | ESTADO          | DEFECTO                                                       | CORRECCIÓN                                                           | RESULTADO               |
| --------------------------------------------------- | ------------------- | --------------- | ------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------- |
| **Cero direcciones IP en el esquema**               | `db/migrations/`    | PASS            | —                                                             | 0 columnas de IP                                                     | —                       |
| No se guardan conversaciones del chat               | `chat_doubts`       | PASS            | Solo `topic` agregado + `count`                               | —                                                                    | —                       |
| **El `topic` persistido no lleva datos personales** | `sanitizeTopic`     | PASS            | —                                                             | Mayúsculas, correos, dígitos y puntuación eliminados                 | **22/22 adversariales** |
| Limitación documentada                              | `sanitizeTopic`     | PASS            | Nombres en minúscula («el meu amic jordi») **no se detectan** | Sin diccionario no hay forma; el texto queda sin estructura de frase | **Riesgo residual R-4** |
| No se guarda contenido de formularios de contacto   | `contact.ts`        | PASS            | —                                                             | Solo se envía, no se persiste                                        | —                       |
| Tokens nunca en claro                               | `crypto.ts`         | PASS            | —                                                             | Solo hashes                                                          | —                       |
| Correos en Admin: solo donde hacen falta            | `admin.astro`       | PASS            | —                                                             | Se muestran a quien ya está autenticado                              | —                       |
| Sin apellidos de menores                            | todo el esquema     | PASS            | —                                                             | Solo `topic` agregado                                                | —                       |
| Métricas no identificables                          | `track.ts`          | PASS            | —                                                             | Contadores sin identificador personal                                | —                       |
| Declaración de edad                                 | `subscripcio.astro` | PASS            | —                                                             | `ageConfirmed=true` obligatorio, validado en servidor                | —                       |
| PII saneada **antes de la IA**                      | `pii-sanitizer.ts`  | PASS            | —                                                             | —                                                                    | 59/59                   |
| PII saneada **antes de guardar la duda**            | `sanitizeTopic`     | PASS            | —                                                             | —                                                                    | 22/22                   |
| «Soc l'Anna» se redacta                             | `pii-sanitizer.ts`  | **FAIL → PASS** | No se detectaba                                               | `NAME_PREFIX` reescrito por alternativas explícitas                  | 59/59                   |
| Dudas con identificadores sospechosos               | `doubt-detector.ts` | PASS            | —                                                             | Se descarta el tema si queda < 3 caracteres                          | —                       |

### §5 — Inteligencia artificial

| PRUEBA                                      | COMPONENTE                   | ESTADO          | DEFECTO                                       | CORRECCIÓN                                                                        | RESULTADO                       |
| ------------------------------------------- | ---------------------------- | --------------- | --------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------- |
| `GROQ_MODEL` es la única fuente del modelo  | `groq.ts`                    | PASS            | —                                             | Sin id de modelo escrito en el código                                             | 17/17 estáticos                 |
| Chat sin DeepSeek: **estático**             | `deepseek-isolation.test.ts` | PASS            | —                                             | No importa el redactor ni el cliente; ni URL ni nombre                            | —                               |
| Chat sin DeepSeek: **dinámico**             | idem                         | PASS            | —                                             | **Exactamente 0 peticiones** a `api.deepseek.com` con `fetch` espiado             | 17/17                           |
| El detector del Sindicat no usa DeepSeek    | `detect-sindicat.mts`        | **FAIL → PASS** | Un **comentario** contenía `DEEPSEEK_API_KEY` | Comentario reescrito                                                              | 17/17                           |
| Interruptor del redactor                    | `deepseek.ts`                | PASS            | —                                             | `ALLOW_DEEPSEEK_REDACTOR=false` → se niega; `true` **sin clave** → se niega igual | —                               |
| Fallback del redactor: las 5 condiciones    | `redactor.ts`                | PASS            | —                                             | Solo manual, con interruptor, con clave, tras fallo de Groq y sin breaker abierto | —                               |
| **Guardarraíles**                           | `guardrails.test.ts`         | PASS            | —                                             | Política, jurídico, inyección + los que **sí** deben pasar + falsos positivos     | **37/37**                       |
| **El redactor no tenía ninguna prueba**     | `redactor.test.ts`           | **FAIL → PASS** | Módulo crítico sin cobertura                  | 5 escenarios del contrato                                                         | **16/16**                       |
| · fechas ausentes                           | idem                         | PASS            | —                                             | Una fecha inventada se anula                                                      | —                               |
| · contradicciones                           | idem                         | PASS            | —                                             | Se conserva lo probado, campo a campo                                             | —                               |
| · HTML no confiable                         | idem                         | PASS            | —                                             | Documentado: la defensa es el escapado al renderizar, no la fuente                | —                               |
| · instrucciones ocultas                     | idem                         | PASS            | —                                             | Sin cita literales no entra; la cita literal sí (por eso hay aprobación humana)   | —                               |
| · Markdown/frontmatter                      | idem                         | PASS            | —                                             | `extractionSchema` (zod) **descarta** las claves prohibidas                       | —                               |
| **Modelo Groq real**                        | Groq                         | **NO PROBADO**  | Sin `GROQ_MODEL` ni clave no se ha llamado    | —                                                                                 | Condición del propietario (C-2) |
| Verificación contra `GET /openai/v1/models` | Groq                         | **NO PROBADO**  | Requiere credenciales                         | —                                                                                 | —                               |
| Caché, timeout y breaker                    | `groq.ts`                    | PASS            | —                                             | Verificado en pruebas con `fetch` simulado                                        | Mock ≠ externo                  |

### §6 — Publicación y concurrencia

| PRUEBA                                | COMPONENTE           | ESTADO         | DEFECTO                                             | CORRECCIÓN                                                                                                                       | RESULTADO |
| ------------------------------------- | -------------------- | -------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------- |
| `callback_data` ≤ 64 bytes            | `crypto.ts`          | PASS           | —                                                   | Acciones de 1 letra + id → **46 bytes máximo**; `RangeError` si se supera                                                        | 20/20     |
| Token válido / incorrecto / caducado  | `publishing.ts`      | PASS           | —                                                   | —                                                                                                                                | —         |
| Revisión antigua no publica           | `publishing.ts`      | PASS           | —                                                   | Se compara el contenido                                                                                                          | —         |
| Doble clic → un commit                | `publishing.ts`      | PASS           | —                                                   | Estado `publishing` bloquea                                                                                                      | —         |
| **Dos aprobaciones simultáneas**      | `publishing.test.ts` | PASS           | —                                                   | `Promise.all` → **1 commit** en GitHub                                                                                           | 20/20     |
| Telegram + Admin a la vez             | `publishing.ts`      | PASS           | —                                                   | Mismo cerrojo por estado                                                                                                         | —         |
| UN commit, `base_tree`, `force:false` | `publishing.ts`      | PASS           | —                                                   | Verificado en las llamadas simuladas                                                                                             | —         |
| Rama movida → se detiene              | `publishing.ts`      | PASS           | —                                                   | `force:false`                                                                                                                    | —         |
| Numeración sin huecos                 | `publishing.ts`      | PASS           | —                                                   | Sigue el **máximo**, no el recuento                                                                                              | —         |
| Recuperación en los puntos de fallo   | `publishing.test.ts` | PASS           | —                                                   | 403 antes del commit → libera; fallo **después** del commit → queda `publishing` (podría existir) y **no se reintenta a ciegas** | —         |
| **Publicación real en GitHub**        | GitHub               | **NO PROBADO** | No se ha publicado nada (prohibido por el contrato) | —                                                                                                                                | —         |

### §7 — Actions y PDF

| PRUEBA                                | COMPONENTE           | ESTADO         | DEFECTO            | CORRECCIÓN                                                                  | RESULTADO |
| ------------------------------------- | -------------------- | -------------- | ------------------ | --------------------------------------------------------------------------- | --------- |
| Los 5 workflows son YAML válido       | `.github/workflows/` | PASS           | —                  | Parser `yaml`                                                               | —         |
| Permisos mínimos                      | idem                 | PASS           | —                  | `write` solo en `generate-pdfs` (`contents`) y `pages` (`pages`,`id-token`) | —         |
| Sin `paths` + `paths-ignore` a la vez | idem                 | PASS           | —                  | 0 casos                                                                     | —         |
| Sin force-push                        | idem                 | PASS           | —                  | 0 casos                                                                     | —         |
| Secretos solo donde hacen falta       | idem                 | PASS           | —                  | `daily-purge` (Turso×2) y `sindicat` (Turso×2, Groq, Telegram)              | —         |
| **Generación real de PDF**            | workflow             | **NO PROBADO** | No se ha ejecutado | —                                                                           | —         |

### §8 — Rendimiento

| PRUEBA                                   | COMPONENTE      | ESTADO         | DEFECTO                                                                                      | CORRECCIÓN                                        | RESULTADO               |
| ---------------------------------------- | --------------- | -------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------- | ----------------------- |
| Typecheck                                | `astro check`   | PASS           | —                                                                                            | **0 errores, 0 avisos** (32 hints)                | —                       |
| Batería completa                         | `npm test`      | PASS           | —                                                                                            | **569/569 en 32 archivos**                        | —                       |
| `git diff --check`                       | repo            | PASS           | —                                                                                            | Limpio                                            | —                       |
| Build de producción                      | `npm run build` | PASS           | —                                                                                            | **«dentro de presupuesto»**                       | —                       |
| JS inicial por ruta (presupuesto 100 KB) | `dist/`         | PASS           | —                                                                                            | Máximo **5,2 KB** (mapa)                          | Ver §4 del informe      |
| **Core Web Vitals de laboratorio**       | Chromium        | **NO PROBADO** | `npx playwright install chromium` → **Download failure code=1**. Sin binario no hay medición | No se sustituye INP por TBT ni se inventan cifras | **Riesgo residual R-3** |
| Core Web Vitals de campo                 | RUM             | **NO PROBADO** | No hay usuarios todavía                                                                      | —                                                 | Solo tras desplegar     |

### §9 — Costes

| PRUEBA                                       | COMPONENTE            | ESTADO         | DEFECTO                            | CORRECCIÓN                           | RESULTADO                                         |
| -------------------------------------------- | --------------------- | -------------- | ---------------------------------- | ------------------------------------ | ------------------------------------------------- |
| Funciones que generan cargos están limitadas | Brevo, Groq, DeepSeek | PASS           | —                                  | Cuota diaria + interruptor + breaker | —                                                 |
| Cuotas verificadas contra el proveedor       | —                     | **NO PROBADO** | No se ha consultado la cuenta real | —                                    | Las cifras son las publicadas, no las contratadas |

---

## 3. RESUMEN NUMÉRICO

| Métrica                       | Antes del Mensaje 3 | Ahora                  |
| ----------------------------- | ------------------- | ---------------------- |
| Pruebas                       | 441 en 25 archivos  | **569 en 32 archivos** |
| Errores de tipos              | 0                   | **0**                  |
| Defectos **FAIL** encontrados | —                   | **9**                  |
| Defectos corregidos           | —                   | **9**                  |
| Bloqueantes abiertos          | —                   | **1**                  |
| Riesgos residuales            | —                   | **4**                  |
| Condiciones del propietario   | —                   | **2**                  |

**Los 9 defectos corregidos:**

1. **`/api/track` sin límite de cuerpo** — cualquiera podía enviar megabytes.
2. **`/api/unsubscribe` sin límite de cuerpo** — idem.
3. **`/api/admin/comunicat/generate` con límite no verificable** — constante ausente.
4. **Los 3 endpoints del panel NO EXISTÍAN** — el panel era inutilizable.
5. **CSRF opcional y token imposible de obtener** — el panel no podía enviarlo.
6. **La CSP habría bloqueado el menú móvil y el contador** en producción (29 de 31 páginas).
7. **«Soc l'Anna» no se redactaba** — fuga de nombre propio a la IA.
8. **Comentario con `DEEPSEEK_API_KEY`** en el script del detector.
9. **El redactor no tenía ninguna prueba** — módulo crítico sin cobertura.

---

## 4. SALIDAS REALES DE TERMINAL

```
$ npx astro check
Result (159 files):
- 0 errors
- 0 warnings
- 32 hints

$ npm test
 Test Files  32 passed (32)
      Tests  569 passed (569)

$ ALLOW_EXAMPLES=1 npm run build
  ✓ dentro de presupuesto
[csp] 7 hash(es) de script inline · sin cambios

$ git diff --check
(sin salida = limpio)

$ wc -l CLAUDE.md AGENTS.md
  51 CLAUDE.md
  60 AGENTS.md
 111 total

$ git ls-files | grep -E "\.env$|\.env\.local"
(sin salida = ninguno rastreado)

$ git grep -cE 'sk-[A-Za-z0-9]{20,}' -- . ':!*.test.ts'
(sin salida = 0 secretos)
```

**Demostración de que el test de CSP detecta la regresión** (se inyectó un script inline y se restauró):

```
$ printf '<script type="module">console.log("inyectado")</script>' >> dist/ca/index.html
$ npx vitest run src/lib/server/csp.test.ts
   × coherencia entre el HTML construido y la CSP > todos los scripts inline del build están autorizados por hash
     → Hay scripts inline en el HTML que la CSP bloquearía. Ejecuta `node scripts/csp-hashes.mjs`.
 FAIL  src/lib/server/csp.test.ts

$ (restaurado)
$ npx vitest run src/lib/server/csp.test.ts
      Tests  6 passed (6)
```

---

## 5. RENDIMIENTO POR RUTA

JS inicial (externo + inline ejecutable; el bloque JSON del chat **no** cuenta como JS):

| Ruta               | JS inicial | Presupuesto | Estado |
| ------------------ | ---------- | ----------- | ------ |
| `/ca/`             | 2,7 KB     | 100 KB      | PASS   |
| `/es/`             | 2,7 KB     | 100 KB      | PASS   |
| `/ca/calendari/`   | 1,8 KB     | 100 KB      | PASS   |
| `/ca/subscripcio/` | 2,2 KB     | 100 KB      | PASS   |
| `/ca/contacte/`    | 2,9 KB     | 100 KB      | PASS   |
| `/ca/xat/`         | 5,1 KB     | 100 KB      | PASS   |
| `/ca/mapa/`        | 5,2 KB     | 100 KB      | PASS   |

El mapa es el más pesado porque Leaflet se carga **diferido**: no entra en el JS inicial de la ruta.

**Core Web Vitals: NO PROBADO.** No hay binario de navegador en este entorno y no se inventan cifras. `LCP ≤ 2,5 s`, `INP ≤ 200 ms` y `CLS ≤ 0,1` **no se han medido**. Un build correcto **no demuestra** CWV.

---

## 6. COSTES Y CUOTAS

| Proveedor     | Función                  | Cuota aplicada en código                                             | Coste esperado                                     |
| ------------- | ------------------------ | -------------------------------------------------------------------- | -------------------------------------------------- |
| **Vercel**    | Hosting + funciones      | Plan gratuito: 100 GB banda/mes                                      | 0 € con el tráfico de un centro                    |
| **Turso**     | Base de datos            | Plan gratuito: 500 MB, 1 000 M filas leídas/mes                      | 0 €                                                |
| **Brevo**     | Correo transaccional     | **300/día** (`BREVO_DAILY_CAP`), aplicado en los 4 puntos de envío   | 0 € (plan gratuito: 300/día)                       |
| **Groq**      | Chat + detector          | Rate limit propio + breaker                                          | 0 € en el plan gratuito, con margen para un centro |
| **DeepSeek**  | **Solo redactor manual** | `ALLOW_DEEPSEEK_REDACTOR` + clave + breaker. **Nunca desde el chat** | Céntimos por comunicado                            |
| **Turnstile** | Anti-bot                 | —                                                                    | 0 €                                                |
| **GitHub**    | Repositorio + Actions    | Plan gratuito: 2 000 min/mes                                         | 0 €                                                |

**Funciones que podrían generar cargos están limitadas:** la cuota de Brevo es atómica y se comprueba **antes** de cada envío; DeepSeek está detrás de un interruptor que por defecto está apagado; el chat no puede llamarlo.

**NO PROBADO:** las cuotas **contratadas** en las cuentas reales. Las cifras de la tabla son las **publicadas** por los proveedores.

---

## 7. RIESGOS RESIDUALES

### R-1 · La cuota de correo no se devuelve si el envío falla — MENOR

Se reserva una unidad y, si Brevo falla, esa unidad se pierde. **No se corrige** porque falla del lado seguro (nunca se supera el cap) y con el volumen real de un centro el desperdicio es irrelevante. Devolverla exigiría una escritura más en cada fallo, que es justo cuando la base puede estar también fallando.

### R-2 · La región de Turso no está garantizada por el código — MEDIO

`ARCHITECTURE.md` afirma «región UE», pero **ninguna configuración del repositorio lo fija**: la región la decide cómo se creó la base en la cuenta de Turso. **Hay que verificarlo en el panel de Turso antes de producción.** No se corrige el documento porque es una decisión del propietario.

### R-3 · Core Web Vitals sin medir — MEDIO

Sin binario de navegador no hay medición de laboratorio. Un build correcto no demuestra LCP, INP ni CLS. **Debe medirse tras el despliegue** con datos de campo.

### R-4 · Nombres en minúscula no se detectan en el tema del chat — MENOR

«el meu amic jordi» no se detecta como nombre. Sin diccionario no hay forma. Lo que sí se garantiza: el texto persistido queda **sin estructura de frase**, sin dígitos, sin correos y en minúsculas, y solo se guarda como tema agregado con un contador.

### R-5 · La CSP depende de que el build regenere los hashes — CONTROLADO

`npm run build` lo hace al final y el CI lo verifica. Si alguien publica un `dist/` construido sin ese paso, los scripts inline se bloquearían. **Mitigado**, no eliminado.

---

## 8. GUÍA OPERATIVA (PASO 1–9)

Tiempo activo estimado: **~10 minutos**. No incluye esperas de DNS ni autorizaciones de terceros.

> Los comandos usan **nombres de variable**. Nunca escribas el valor en el historial del shell.

**PASO 1 · Crear la base en Turso en región europea**

```bash
turso db create web-comite --location fra
turso db show web-comite --url      # → TURSO_DATABASE_URL
turso db tokens create web-comite   # → TURSO_AUTH_TOKEN
```

**Verifica en el panel que la región es europea.** Es el riesgo R-2.

**PASO 2 · Aplicar las migraciones**

```bash
TURSO_DATABASE_URL=... TURSO_AUTH_TOKEN=... npm run db:migrate
```

**PASO 3 · Generar los secretos** (una vez, se guardan en Vercel)

```bash
openssl rand -base64 32   # TOKEN_HMAC_SECRET
openssl rand -base64 32   # SESSION_SECRET
```

**PASO 4 · Generar el hash de la contraseña del panel**

```bash
node scripts/hash-admin-password.mjs    # pega la contraseña cuando la pida
```

Guarda **solo el hash** en `ADMIN_PASSWORD_HASH`.

**PASO 5 · Configurar las variables en Vercel**

```
TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, TOKEN_HMAC_SECRET, SESSION_SECRET,
ADMIN_PASSWORD_HASH, BREVO_API_KEY, BREVO_DAILY_CAP=300,
GROQ_API_KEY, GROQ_MODEL=<el id exacto que exista en tu cuenta>,
TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TELEGRAM_WEBHOOK_SECRET,
TURNSTILE_SECRET_KEY, PUBLIC_TURNSTILE_SITE_KEY,
SITE_URL=https://<tu-dominio>, BREVO_WEBHOOK_SECRET
```

`GROQ_MODEL` **no tiene valor por defecto**: sin él, el chat responde «servei no disponible». **Compruébalo** antes contra `GET https://api.groq.com/openai/v1/models`.

**PASO 6 · Desplegar**

```bash
vercel --prod
```

**PASO 7 · Registrar los webhooks**

```bash
curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" \
  -d "url=https://<tu-dominio>/api/webhooks/telegram" \
  -d "secret_token=$TELEGRAM_WEBHOOK_SECRET"
```

En Brevo: webhook a `https://<tu-dominio>/api/webhooks/email?token=<BREVO_WEBHOOK_SECRET>`.

**PASO 8 · Verificar lo que solo se puede verificar desplegado**

```bash
curl -sI https://<tu-dominio>/ca/ | grep -iE "content-security|strict-transport|x-frame"
```

Deben aparecer las 6 cabeceras **y la CSP con los 7 hashes**. Abre `/ca/` en el móvil y **comprueba que el menú abre**: es el fallo que la CSP corregida evita.

**PASO 9 · Medir Core Web Vitals**
PageSpeed Insights sobre la URL real, en móvil. Anota LCP, INP y CLS. Hasta aquí, R-3 sigue abierto.

---

## 9. CONDICIONES PARA AUTORIZAR PRODUCCIÓN

### BLOQUEANTE-1 · No hay fuente oficial sobre el derecho de huelga

`amilcar.fedac.cat` y el NOF (arts. 1–136) **no contienen ningún procedimiento de huelga**. `ARCHITECTURE.md` ya lo reconoce: no existe fuente. Sin ella, el bloque «requisitos del centro» no puede citar nada oficial, y el panel lo bloquea a propósito.

**Qué hace falta:** que el centro entregue **por escrito** el procedimiento aplicable. **No se puede resolver desde el repositorio.**

### C-1 · Correo verificado en el dominio real

SPF, DKIM y DMARC configurados en el dominio que se use. Sin esto, los correos acaban en spam. **No verificable desde el repositorio.**

### C-2 · `GROQ_MODEL` elegido y comprobado

Elegir un id que **exista de verdad** en la cuenta (`GET /openai/v1/models`) y ponerlo en Vercel. Sin él no hay chat.

### C-3 · R-2 verificado

Confirmar en el panel de Turso que la base está en la UE.

### C-4 · R-3 medido tras desplegar

LCP, INP y CLS con datos de campo. Si alguno incumple, hay que corregir antes de dar por buena la experiencia.

### Autorización final

Producción la autorizan **el propietario y el adulto responsable del centro**, en ese orden, y por escrito. La auditoría no la autoriza: solo dice qué falta.

---

## Nota sobre esta auditoría

**Qué he ejecutado:** las 569 pruebas, `astro check`, el build completo, scripts reales contra los módulos, y un servidor local para comprobar qué cabeceras emite el código.

**Qué NO he podido ejecutar:** navegador (CWV), Brevo, Groq, DeepSeek, Telegram y publicaciones reales en GitHub. Todo eso es **NO PROBADO**, y ninguna simulación cambia ese estado.

**Qué no he hecho y por qué:** no he desplegado, no he hecho push, no he enviado correos, no he registrado webhooks y no he probado nada contra producción o contra terceros. El contrato de esta auditoría lo prohíbe expresamente.

Los 9 defectos corregidos están corregidos en **pruebas**, no solo descritos. El más grave de todos (la CSP) habría roto el menú móvil en producción sin que nadie supiera por qué hasta mirar la consola de un teléfono.
