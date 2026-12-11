# INFORME — Mensaje 2

Commit local **`88baf9d`** en `arena/a822e162-web-comite`.
`main` = `origin/main` = `1f696e2` (sin tocar). **Sin push, sin merge, sin deploy.**

---

## 1 · Salidas reales de la batería de comprobaciones

Ejecutadas al final, sobre el árbol exacto del commit:

```
1. TOKENS       ✓ 179 archivos · 8 colores canónicos · 21 pares de contraste
                  0 hex fuera de tokens.css
2. TYPECHECK    - 0 errors
                - 0 warnings            (119 archivos)
3. TESTS        24 archivos · 415 tests · todos en verde
4. LINT         OK  (prettier + eslint, incluye 3 workflows YAML y vercel.json)
5. MIGRACIONES  0001: 24/24 · 0002: 14/14 · 0003: 5/5 · 0004: 6/6
                49 sentencias · 24 tablas · segunda pasada completa OK
6. BUILD        30 páginas HTML · [sitemap] 14 URLs lógicas
                [chat-index] 10 entradas · 5 fuentes · 5,5 KB
7. JS CLIENTE   máximo 3,8 KB en /ca/mapa/   (presupuesto: 100 KB)
                leaflet (148 KB) NO es carga inicial: import() diferido,
                verificado en el chunk compilado.
8. RUTAS SERVER 12 rutas, TODAS /api/* o /admin:
                api/admin/comunicat/generate, chat, confirm, contact,
                preview-draft, subscribe, track, unsubscribe,
                webhooks/email, webhooks/telegram, ca/admin, es/admin
9. PAGES        build con BASE_PATH=/Web_comite → 30 páginas,
                canonical https://arouissi26-arch.github.io/Web_comite/ca/
```

**Prueba de que el índice no se filtra al cliente:** `grep -rl "ccv-2027-001" dist/`
devuelve vacío. El índice vive solo en el bundle de la función
(`chat_*.mjs`), comprobado con `grep` sobre `.vercel/output/functions`.

---

## 2 · Qué se construyó, por subfase

### 2A — correo y suscripciones

| Pieza            | Archivo                      | Lo que importa                                                      |
| ---------------- | ---------------------------- | ------------------------------------------------------------------- |
| Adaptador        | `astro.config.mjs`           | `output:'static'` + `@astrojs/vercel` 12 (Astro 7 eliminó `hybrid`) |
| Puente de salida | `scripts/static-out.mjs`     | Devuelve la salida a `dist/` plano: **Pages sigue funcionando**     |
| Alta             | `api/subscribe.ts`           | zod, HN normalizado, honeypot, Turnstile, 5/24 h, anti-enumeración  |
| Confirmación     | `api/confirm.ts`             | GET no muta; POST atómico, un solo uso, caducidad real              |
| Baja             | `api/unsubscribe.ts`         | GET inocuo; POST humano + RFC 8058 one-click; idempotente           |
| Contacto         | `api/contact.ts`             | **No persiste nada**; remitente del servidor, Reply-To validado     |
| Brevo            | `lib/server/email.ts`        | Cuota atómica, `ambiguous` tras timeout, List-Unsubscribe           |
| Eventos          | `lib/server/brevo-events.ts` | Reclamación atómica; temporales ≠ permanentes                       |
| Webhook          | `api/webhooks/email.ts`      | Secreto compartido **real** de Brevo (no se inventó HMAC)           |

### 2B — asistente

- **Índice en build** (`scripts/build-chat-index.mts`): lee las colecciones reales.
  Se genera ANTES de `astro build` porque `/api/chat` lo importa.
  El test comprueba que cada `sourceId` corresponde a un archivo existente.
- **Salida estructurada** (`ai/chat-answer.ts`): zod `.strict()`, `sourceIds`
  verificados contra el índice, texto fijo localizado si no se puede responder.
- **Guardarraíles** (`lib/chat/providers.ts`): ampliados a opinión, jurídico e
  inyección, con **37 tests** que incluyen 10 de falsos positivos.
- **Kill switch** (`isChatEnabled`): se lee de la base en cada petición. Sin fila
  = apagado. Falla cerrado si la consulta falla.
- **Anti-DeepSeek**: `architecture.test.ts` **recorre el grafo de imports**. Se
  verificó que falla de verdad introduciendo `import … deepseek` en un módulo
  intermedio (`chat-context.ts`): el test lo detectó y señaló la cadena.
- **Detector de dudas**: día + tema saneado + idioma. Sin IP, sin sesión, sin
  hora. Los nombres se eliminan **antes** de pasar a minúsculas.

### 2C — publicación y panel

- `publishing.ts`: reclamación atómica (`rowsAffected`), **un** commit
  multarchivo con `force:false`, SHA guardado al publicar.
- `api/preview-draft.ts`: HMAC con caducidad dentro del token, `no-store`,
  `no-referrer`, `noindex`. Un solo 404 para todo (sin oráculos).
- `api/webhooks/telegram.ts`: secreto en tiempo constante, **chat privado +
  allowlist**, `ON CONFLICT` sobre `update_id`.
- `safe-fetch.ts`: HTTPS obligatorio, allowlist, redirects a mano, IP privada
  rechazada (incluye `169.254.169.254`), límite de bytes y tiempo.
- `admin-auth.ts`: scrypt, cookie HttpOnly/Secure/Strict, CSRF contra el hash
  **de la base**.
- Panel `/ca/admin` y `/es/admin` con 13 secciones, sin JS para las acciones.
- `vercel.json`: HSTS, CSP, nosniff, DENY, Referrer-Policy.
- 3 workflows + los 3 scripts que invocan.

---

## 3 · Defectos reales encontrados y corregidos

Estos **no** son hallazgos inventados: cada uno apareció porque un test falló o
una comprobación lo detectó, y están corregidos en el commit.

| #   | Defecto                                                                                 | Gravedad                          | Cómo se detectó                               |
| --- | --------------------------------------------------------------------------------------- | --------------------------------- | --------------------------------------------- |
| 1   | `verifyCsrf` comparaba el hash del token **consigo mismo** → siempre `true`             | **Crítica**: bypass total de CSRF | Al releer el código antes de escribir su test |
| 2   | Webhook de Brevo: SELECT y luego INSERT → dos lotes simultáneos suprimían dos veces     | Alta (idempotencia)               | Test de concurrencia en rojo                  |
| 3   | `readApiKey` dentro del `try` → un error de configuración se reportaba como «red»       | Media (fallo silencioso)          | Test de `BREVO_API_KEY` ausente               |
| 4   | `branchHead` lanza con 403 → borrador bloqueado en `publishing` para siempre            | Alta (pérdida de trabajo)         | Test de error de GitHub                       |
| 5   | `sanitizeTopic` guardaba **nombres propios** («Marta», «Júlia»)                         | **Privacidad de menores**         | Test de reducción de tema                     |
| 6   | Ruta inventada `src/content/es/` → el comunicado en castellano no habría existido       | Alta (contenido)                  | `ls` de `src/content/`                        |
| 7   | Índice generado **después** del build → la función llevaba el índice anterior           | Alta (datos obsoletos)            | Revisión del orden en `package.json`          |
| 8   | `opines`, `tengo derecho a`, `ignora las instrucciones` no estaban en los guardarraíles | Media (guardarraíl incompleto)    | 37 tests de guardarraíles                     |
| 9   | `var(--text-muted)`, `--border-subtle`, `--text-sm` no existen                          | Baja (visual)                     | `check:tokens`                                |
| 10  | `::warning::` de GH Actions rompía el parser YAML del linter                            | Baja (CI)                         | `npm run lint`                                |

---

## 4 · Tres riesgos reales

**R-1 · Brevo puede no aceptar las cabeceras `List-Unsubscribe` en el plan gratuito.**
La baja de un clic depende de que Brevo las respete. Si las ignora, la gente
seguirá pudiendo darse de baja por el enlace del cuerpo, pero no desde el botón
nativo de su cliente de correo. _NO PROBADO contra Brevo real._
**Mitigación implementada:** el enlace de baja va **también** en el cuerpo de
cada correo; el one-click es un extra, no el único camino.

**R-2 · El webhook de Brevo se autentica con un secreto en la URL.**
Es el mecanismo que Brevo soporta, pero el secreto viaja como query param: puede
quedar en logs de proxy o en el historial. Un tercero con ese secreto podría
enviar eventos falsos y suprimir suscriptores legítimos (denegación de servicio,
no fuga de datos: la tabla de supresiones solo guarda hashes).
**Mitigación:** comparación en tiempo constante + allowlist de eventos
definitivos + la supresión es reversible por una persona desde el panel.

**R-3 · Turso y GitHub pueden desincronizarse tras una publicación.**
Si el commit se crea y la escritura en Turso falla, el comunicado está publicado
pero el borrador sigue en `publishing`. La siguiente pasada lo reconoce por el
SHA. Si Turso fallara **antes** del commit, el borrador se libera.
_NO PROBADO con Turso ni con GitHub reales._
**Lo que no se hace:** reintentar a ciegas, que duplicaría el comunicado.

---

## 5 · NO PROBADO (lo que no se ha podido verificar)

- **Brevo real**: envío, cuota del plan, cabeceras `List-Unsubscribe`.
- **Autenticación del webhook de Brevo** según el plan contratado.
- **Turso real**: las 49 sentencias se probaron en SQLite (`node:sqlite`).
- **Turnstile real**: la verificación server-side está probada con dobles.
- **Groq real**: `GROQ_MODEL` sigue sin definir. Sin él, el chat responde
  «servei no disponible» — que es el comportamiento diseñado, no un fallo.
- **Telegram real**: secreto, allowlist y callbacks, probados con dobles.
- **`GITHUB_TOKEN` desplegando en Vercel**: no verificado.
- **PDF en servidor**: `scripts/generate-pdfs.mts` necesita Chromium; no se ha
  ejecutado (no hay navegador en este entorno).
- **Lectores de pantalla, Safari, Firefox, zoom, INP, PNG de OG.**

---

## 6 · Decisiones que conviene conocer

1. **`output:'static'` + `prerender=false` por ruta**, no `server`. Cumple el
   invariante «público 100 % estático»: 30 páginas HTML, 12 rutas de servidor.
2. **`scripts/static-out.mjs`** en vez de tocar `robots.mjs`, `sitemap.mjs`,
   `check-budget.mjs` y el workflow de Pages. Un cambio en el adaptador no debía
   obligar a tocar cuatro sitios.
3. **Un solo `.md` por comunicado**, no carpetas por idioma: es como funciona el
   sitio (`title: {ca, es}`).
4. **`answerQuestion` se conserva** y `answerWithModel` se añade encima: no se
   rompe la firma de 31 tests ya verdes.
5. **Exención de tokens declarada** para `email.ts` y `html-mail.ts`: el correo
   no resuelve `var(--token)`. Se anuncia en cada ejecución del guardián.
6. **BLOQUEANTE-1 se mantiene**: `CENTER_REQUIREMENTS` sigue vacío y
   `/api/admin/comunicat/generate` devuelve **409** explicando qué falta. No se
   rellena con texto inventado.
7. **El test de arquitectura se probó en rojo** a propósito antes de darlo por
   bueno. Un test que no puede fallar no prueba nada.

---

## 7 · Siguiente paso

Mensaje 2 **terminado**. Me detengo aquí: no hay push, no hay deploy y no hay
PR. Quedo a la espera del Mensaje 3 (auditoría independiente).

Si el Mensaje 3 confirma el trabajo, el orden natural sería:

1. Rellenar `.env` con valores reales y decidir `GROQ_MODEL` (verificándolo
   contra `GET /openai/v1/models`).
2. Aplicar `npm run db:migrate` contra Turso real.
3. Resolver **BLOQUEANTE-1**: pedir por escrito al centro el procedimiento de
   huelga, o decidir explícitamente que los comunicados no lo incluyan.
4. Lanzar Vercel (lo hace la persona propietaria, no el agente).
