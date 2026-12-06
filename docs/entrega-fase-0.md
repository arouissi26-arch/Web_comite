# Entrega — Fase 0
## 1. Decisiones clave

- Astro 7.4.14 con Node ≥ 22.23.4; actualización desde Astro 5 por seguridad.
- Catalán y castellano, con enlaces reales y sin redirección automática; inglés pendiente de confirmar.
- Páginas actuales de demostración, no la web final.
- Ejemplos identificados; datos no aportados pendientes; miembros solo por nombre e inicial.
- Diseño con tokens, contraste documentado y modo oscuro según preferencias del sistema.
- Sin dominio, proveedor ni credenciales inventados; cuentas técnicas a nombre de adulto pendientes.
- La web no se presenta como web oficial del centro sin confirmación.
## 2. Árbol de archivos

```text
.env.example
.gitignore
PENDENTS.md
README.md
SUPUESTOS.md
astro.config.mjs
docs/design-tokens.md
eslint.config.js
package-lock.json
package.json
scripts/check-i18n.mjs
scripts/check-zero-rule.mjs
src/components/base/Button.astro
src/components/base/Card.astro
src/components/base/Input.astro
src/components/base/StatusBadge.astro
src/config/contact.ts
src/config/site.ts
src/content.config.ts
src/content/comunicats/exemple-comunicat-01-2026-ca.md
src/content/comunicats/exemple-comunicat-01-2026-es.md
src/content/membres/aissa-r.md
src/content/membres/daniel-m.md
src/content/membres/gabriel-m.md
src/content/membres/mae-m.md
src/content/membres/martina-b.md
src/content/membres/micaela-n.md
src/content/punts/exemple-punt-ca.md
src/content/punts/exemple-punt-es.md
src/content/vagues/exemple-vaga-climatica-ca.md
src/content/vagues/exemple-vaga-climatica-es.md
src/design/global.css
src/design/tokens.css
src/env.d.ts
src/i18n/ca.ts
src/i18n/es.ts
src/i18n/ui.ts
src/layouts/BaseLayout.astro
src/pages/ca/index.astro
src/pages/es/index.astro
src/pages/index.astro
tsconfig.json
docs/entrega-fase-0.md (este informe)
```

## 3. Código completo de cada archivo

El siguiente es el contenido completo de los archivos de la fase, incluido el lockfile. Este informe no se incluye a sí mismo.

### `.env.example`

```
# =====================================================================
# Variables de entorno — Fase 0
# ---------------------------------------------------------------------
# Ningún valor real debe commitearse. Todos los valores de abajo son
# FICTICIOS y sirven solo como plantilla. La clave de la Fase 4 (chat)
# se configurará aquí SOLO cuando el cliente la entregue por un canal
# seguro (nunca por chat ni por el repo). Ver PENDENTS.md.
# =====================================================================

# --- Chat con IA (Fase 4) ---------------------------------------------
# En Fase 4 se propone modo simulado local hasta disponer de clave.
# Proveedor previsto según respuesta del cliente (P11): DeepSeek.
# PENDENT: confirmar proveedor, modelo y coste real (PEND-13).
# AI_MODE=simulated
# AI_API_KEY=
# AI_BASE_URL=https://api.deepseek.com
# AI_MODEL=

# --- Email transaccional / suscripciones (Fase 5) ---------------------
# Transporte: mailpit | json | smtp (dry-run obligatorio en Fase 5).
# PENDENT: proveedor de email (P12), dominio alineado SPF/DKIM/DMARC.
# EMAIL_TRANSPORT=json
# SMTP_HOST=
# SMTP_PORT=587
# SMTP_USER=
# SMTP_PASS=
# EMAIL_FROM=

# --- Formulario de contacto (Fase 4) ----------------------------------
# Email genérico de la comisión (P3: aún por decidir; ver contact.ts).
# CONTACT_TO=
# TURNSTILE_SECRET_KEY=

# --- Analítica ---------------------------------------------------------
# Por defecto NINGUNA (sección 8). Si se añade, sin cookies o con banner.
# ANALYTICS_MODE=none
```

### `.gitignore`

```
# Dependencias y artefactos de build
node_modules/
dist/
.astro/

# Entorno local (nunca commitear secretos; ver .env.example)
.env
.env.*
!.env.example

# Sistema operativo / editores
.DS_Store
*.log
```

### `PENDENTS.md`

```
# PENDENTS.md — Datos y decisiones pendientes (Regla Zero, sección 1.4)

Todo lo que no ha aportado explícitamente el cliente queda registrado
aquí. Nada de esta tabla puede inventarse: se integra solo cuando
llegue el dato, en el sitio indicado.

Cuestionario pre-flight (0.3) respondido por el cliente el 2026-12-06.
Resumen fiel de las respuestas (sin reinterpretar en silencio):

- P1: «sí» habrá dominio; lo titulará un adulto: su padre. Nombre del
  titular y dominio exacto: no facilitados.
- P2: la comisión está aprobada por la dirección; «algo más o menos
  serio» → comisión con visto bueno de la dirección.
- P3: el email genérico «ya se verá»; cree que será con dominio propio
  pero no lo asegura. Gestor: sin decidir.
- P4: no hay profesor/a ni AMPA que maneje la web; la maneja el propio
  cliente. (Conflicto a resolver: las cuentas técnicas deben ser de un
  adulto, sección 7; el padre como titular es el candidato natural.)
- P5: autorización de familias «aún no».
- P6: texto literal del NOFC: «no sé».
- P7: ninguna vaga real convocada o prevista.
- P8: puntos de concentración «ya lo haremos».
- P9: redes sociales oficiales: «no sé».
- P10: presupuesto 0 €/mes con pruebas gratuitas (incl. dominio
  gratuito de prueba, a concretar).
- P11: «sí hay, será una clave de DeepSeek, creo». Clave NO entregada.
- P12: sin proveedor de email preferido.
- P13: sin colores/logo del instituto que usar.
- P14: modo claro y oscuro «si queda bien»; si no, solo claro. Y que
  se pueda cambiar el idioma «de … castellano y catalán» (texto
  ambiguo: podría mencionar también inglés; ver PEND-30).

| ID | Categoría | Qué falta | Quién lo aporta | Dónde impacta | Cómo se integrará |
|---|---|---|---|---|---|
| PEND-01 | credenciales técnicas | Dominio real exacto y nombre del titular adulto (el padre del cliente) | Cliente / su padre | `astro.config.mjs` (`site`), OG, sitemap, email (SPF/DKIM/DMARC) | Rellenar `site` en la config y `SITE.siteUrl` en `src/config/site.ts`; activar URLs absolutas en Fase 6 |
| PEND-02 | autorizaciones | Confirmación escrita del visto bueno de la dirección (P2 verbal: «aprobado por la dirección») | Comisión / dirección del centro | Avís legal, tono institucional, página «Sobre aquesta web» | Archivar la confirmación y citarla en el avís legal (Fase 5/6); mientras tanto no se presenta como web oficial del centro ni se afirma el visto bueno como hecho verificado |
| PEND-03 | credenciales técnicas | Email genérico de la comisión (¿con dominio propio?) y quién lo gestiona (P3) | Cliente | `src/config/contact.ts`, formulario de contacto, derechos RGPD, security.txt | Rellenar `CONTACT.genericEmail` en un solo sitio; la web lo muestra sin tocar componentes |
| PEND-04 | credenciales técnicas | Adulto responsable de las cuentas técnicas (hosting, email, IA). Hoy: «la manejo yo» (P4), incompatible con la sección 7 (cuentas a nombre de un adulto) | Cliente / su padre / centro | Hosting, email, chat IA, suscripciones | Crear todas las cuentas a nombre del adulto acordado (candidato: el padre titular del dominio) y guardar credenciales en un gestor compartido (Fase 7) |
| PEND-05 | autorizaciones | Autorización escrita de tutores de CADA miembro para: a) cognom complet, b) foto, c) curso (P5: «aún no») | Familias/tutores vía centro/comisión | `src/content/membres/*`, página «Qui som» | Con autorización por alumno: `autoritzat: true`, `nomPublic` con cognom, `curs` y foto si aplica. Sin autorización: solo nombre + inicial, sin foto, sin curso (ya aplicado) |
| PEND-06 | textos legales | Texto literal del NOFC sobre comunicación previa de huelgas (P6: «no sé») | Comisión / dirección (copia del NOFC) | Sección «Marc legal», chat, FAQ | Añadir la cita literal marcada `data-pending="true"` hasta recibirla; mientras tanto solo se cita la LODE art. 8 (redacción LOMLOE) con carácter orientativo |
| PEND-07 | textos legales | Fecha de «última revisión» de la información legal y validación del texto por el centro | Comisión / dirección | «Marc legal», chat | Campo visible en la página legal; se rellena al validar el texto |
| PEND-08 | contenido | Primera vaga real verificada: fecha/hora, convocante, motivos atribuidos y fuente oficial (P7: ninguna de momento) | Comisión (desde la organización convocante) | Hero (máquina de estados), calendario, chat, RSS, OG | Crear entrada en `src/content/vagues/` con `status: published`, `source: client`, `fontOficialUrl` y `verificatEl`; retirar o mantener el ejemplo marcado como ejemplo |
| PEND-09 | contenido | Puntos de concentración reales: dirección exacta y/o coordenadas, hora (P8: «ya lo haremos») | Comisión | `src/content/punts/*`, mapa (Fase 3) | Rellenar entradas de punts con `adreca`/`lat`/`lng`; sin coordenadas verificadas no aparecen en el mapa, solo en lista marcada |
| PEND-10 | contenido | URLs reales de redes sociales oficiales, si existen (P9: «no sé») | Comisión | `src/config/contact.ts` (`CONTACT.social`), footer, compartir | Rellenar solo URLs facilitadas; mientras tanto no se muestra ningún enlace social |
| PEND-11 | credenciales técnicas | Cuenta de hosting gratuita a nombre de adulto (dominio gratuito de prueba u otro) y plataforma elegida (P10) | Adulto titular (PEND-04) | Despliegue, funciones serverless (Fases 4-5) | Decidir plataforma (Cloudflare Pages / Netlify / Vercel) con el adulto; documentar en MANTENIMENT.md (Fase 7) |
| PEND-12 | credenciales técnicas | Proveedor de email, dominio alineado, registros SPF + DKIM + DMARC (P12: sin preferencia) | Adulto titular + comisión | Suscripciones (Fase 5), contacto (Fase 4) | Elegir proveedor con capa gratuita y servidores UE si es posible; paso a paso en este archivo y en MANTENIMENT.md |
| PEND-13 | credenciales técnicas | Clave de API de DeepSeek (P11: «creo que habrá una»), modelo y coste real estimado. NUNCA entregar la clave por chat ni por el repo | Cliente (a nombre del adulto, PEND-04) | Chat IA (Fase 4) | Guardar en variable de entorno `AI_API_KEY` del hosting (ver `.env.example`). En Fase 4, mientras no exista clave, plantear un modo simulado marcado como ejemplo |
| PEND-14 | textos legales | Responsable del tratamiento RGPD (una comisión de estudiantes no es persona jurídica) y email para ejercer derechos | Comisión con dirección/AMPA | Política de privacidad, suscripciones, contacto | Nombrar responsable (recomendación del encargo: acordarlo con dirección o AMPA) y reflejarlo en la política de privacidad |
| PEND-15 | textos legales | Redacción exacta validada del aviso para menores de 14 años en el alta de suscripción (LOPDGDD art. 7) | Centro / comisión | Formulario de suscripción (Fase 5) | Proponer un texto en Fase 5 y sustituirlo por el validado antes de publicar |
| PEND-16 | textos legales | Plazos de retención a validar: mensajes de contacto (propuesta 12 meses), registros de chat anonimizados (≤90 días), purga de bajas de suscripción (propuesta 30 días) | Comisión / centro | Privacidad, contacto, chat, suscripciones | Aplicar los plazos acordados en servidor/cron y reflejarlos en la política de privacidad |
| PEND-17 | decisiones de diseño | Identidad visual definitiva: monograma/símbolo CCV, favicon y variantes (P13: sin logo/colores del instituto) | Comisión (propuesta de diseño Fase 1) | Header, favicon, OG, comunicados PDF | Diseñar símbolo propio sencillo (6.4) y aprobarlo; los tokens de color ya están fijados en `tokens.css` |
| PEND-18 | decisiones de diseño | ¿Turnstile u otra protección anti-spam además de honeypot + tiempo mínimo? (sección 5.5) | Comisión / adulto técnico | Formulario de contacto (Fase 4) | Decidir en Fase 4; por defecto honeypot + tiempo mínimo + rate limit, sin fricción |
| PEND-19 | decisiones de diseño | Almacenamiento de suscriptores: SQLite/Turso, KV u opción no-code, con residencia de datos en la UE (sección 7) | Adulto titular + comisión | Suscripciones (Fase 5) | Decidir en Fase 5 sopesando RGPD/residencia; documentar exportación/backup |
| PEND-20 | credenciales técnicas | Variables de entorno completas de producción (IA, email SMTP, Turnstile si aplica): ver `.env.example` | Adulto titular | Hosting (Fases 4-5) | Rellenar en el panel del hosting; el repo solo contiene `.env.example` con valores ficticios |
| PEND-21 | contenido | Textos verbatim de PROPÒSIT y PROCÉS en castellano validados por la comisión (la traducción natural es de la Fase 0/1, sección 2.2) | Comisión | Home (Fase 1) | La comisión revisa la traducción propuesta y confirma o corrige el texto |
| PEND-22 | autorizaciones | Revisión anual de autorizaciones de miembros al cambiar la composición cada curso (sección 2.1) | Comisión entrante + centro | `src/content/membres/*` | Procedimiento en MANTENIMENT.md (Fase 7): rotación anual con `autoritzat` por alumno |
| PEND-30 | decisiones de diseño | Aclarar si en P14 se pidió también inglés («idioma de ingle[s?], castellano y catalán») o solo «entre castellano y catalán». El encargo (sección 4) define solo CA/ES | Cliente | i18n completo (diccionarios, rutas, hreflang) | Por defecto CA/ES (encargo). Si se confirma inglés, sería fase extra con diccionario EN completo y paridad verificada; no se implementa a ciegas (0.4 scope creep) |
```

### `README.md`

````
# Web de la Comissió de Comunicació de Vagues

Web informativa de la Comissió de Comunicació de Vagues
(grupo de estudiantes de un instituto de Barcelona), enlace
informativo entre las organizaciones convocantes de huelga
(por ejemplo, el Sindicat d'Estudiants) y el alumnado.
No es un sindicato ni una organización política: informa y media,
no capta ni persuade.

Bilingüe completa **catalán (por defecto) / castellano**, rutas
`/ca/...` y `/es/...`, móvil primero, sin cookies de terceros por
defecto y con tratamiento prudente de datos de menores (ver
`PENDENTS.md` y `SUPUESTOS.md`).

## Estado del proyecto

Entrega por fases (encargo v2.0):

- [x] **Fase 0 — Fonaments**: estructura, tokens de diseño
  (`src/design/tokens.css` + tabla en `docs/design-tokens.md`),
  componentes base (Button, Card, Input, StatusBadge), modelo de
  contenido tipado (`src/content.config.ts`), diccionarios i18n
  CA/ES con paridad verificada, `PENDENTS.md` y `SUPUESTOS.md`.
- [ ] Fase 1 — Navegació i Inici (header, footer, hero con máquina
  de estados y cuenta atrás accesible)
- [ ] Fase 2 — Calendari i Comunicats (+ RSS, PDF/print)
- [ ] Fase 3 — Mapa interactiu (Leaflet/OSM)
- [ ] Fase 4 — Chat IA i Contacte
- [ ] Fase 5 — Subscripció per email (double opt-in)
- [ ] Fase 6 — Accessibilitat, SEO i rendiment
- [ ] Fase 7 — Documentació, QA final i traspaso

La página actual (`/ca/` y `/es/`) es la página de verificación de
la Fase 0, no la home definitiva.

## Desarrollo local

Requiere Node ≥ 22.23.4.

```bash
npm install
npm run dev        # desarrollo (Astro)
npm run build      # build de producción (valida los esquemas de contenido)
npm run preview    # previsualizar el build
npm run typecheck  # astro check (TypeScript estricto)
npm run lint       # ESLint (componentes Astro)
npm run check:i18n # paridad de claves CA/ES (falla si falta alguna)
npm run check:zero # autoverificación Regla Zero (sin lorem/TODO/FIXME)
```

## Estructura

```
src/
  components/base/   Button, Card, Input, StatusBadge (Fase 0)
  config/            site.ts (dominio pendiente), contact.ts (email pendiente)
  content/           vagues/, comunicats/, punts/, membres/ (ejemplos marcados)
  design/            tokens.css (única fuente visual), global.css
  i18n/              ca.ts, es.ts (diccionarios tipados), ui.ts (fechas Intl)
  layouts/           BaseLayout.astro
  pages/             index (selector CA/ES), ca/, es/
src/content.config.ts  Esquemas zod de las 4 colecciones
docs/design-tokens.md  Tabla de tokens con ratios de contraste (6.1)
PENDENTS.md            Todo lo que falta y quién lo aporta (Regla Zero)
SUPUESTOS.md           Decisiones sin confirmación y cómo revertirlas
.env.example           Plantilla de variables (valores ficticios)
```

## Reglas de trabajo

- **Regla Zero**: nada inventado. Todo dato de ejemplo lleva
  `[EXEMPLE]`/`[EJEMPLO]` visible y `status: example`; todo dato no
  confirmado lleva `data-pending="true"` y su fila en `PENDENTS.md`.
- Menores: nombre + inicial del apellido, sin foto ni curso público
  hasta tener autorización escrita de las familias (P5).
- Contacto público siempre genérico (formulario o email de la
  comisión), nunca de un miembro.
- Ningún secreto en el repo: solo `.env.example` con valores ficticios.
````

### `SUPUESTOS.md`

```
# SUPUESTOS.md — Decisiones sin confirmación explícita (sección 1.4)

Cada supuesto indica su impacto y cómo revertirlo. Si el cliente
confirma o corrige algo, se mueve de aquí a PENDENTS.md (resuelto) o
se corrige en el código indicado.

| # | Supuesto | Base | Impacto si es falso | Cómo revertirlo |
|---|---|---|---|---|
| S-01 | La web es de la comisión con visto bueno de la dirección (no web oficial del centro) | Respuesta P2 del cliente: «aprobado por la dirección» | El avís legal y el tono deberían ser los del centro | Cambiar el texto del avís legal (Fase 5) y el pie institucional; confirmación escrita en PEND-02 |
| S-02 | El titular del dominio será un adulto de la familia del cliente (su padre); nombre y dominio pendientes | Respuesta P1 | Hosting/email/DKIM ligados a otra persona | Rellenar `SITE.siteUrl` (`src/config/site.ts`) y `site` en `astro.config.mjs` (PEND-01) |
| S-03 | El email genérico será probablemente con dominio propio, pero no se afirma | Respuesta P3: «creo que será con dominio, pero no lo aseguro» | Contacto, derechos RGPD y security.txt usarían otro buzón | Un solo cambio en `src/config/contact.ts` (`CONTACT.genericEmail`) |
| S-04 | Forma pública de miembros: nombre + inicial del apellido, sin foto y sin curso | P5: autorización «aún no» + sección 2.3 | Con autorización se publicaría más (cognom, foto, curso) | Por alumno en `src/content/membres/*`: `autoritzat: true` + campos (PEND-05). NUNCA se han escrito cognoms completos en el repo |
| S-05 | Catalán por defecto y castellano completo; el inglés NO se implementa | Encargo sección 4 (solo CA/ES) y respuesta P14 ambigua («ingle…») | Si se confirmó inglés, faltaría el tercer idioma | Fase extra: diccionario EN + paridad + rutas `/en/` (PEND-30) |
| S-06 | Modo claro y oscuro, porque ambos cumplen AA (ratios en `docs/design-tokens.md`) | P14: «si queda bien, claro y oscuro» | Si el cliente prefiere solo claro, sobra el tema oscuro | Quitar el bloque oscuro de `src/design/tokens.css`; toggle en Fase 1 |
| S-07 | Chat con IA en modo simulado local hasta tener clave; proveedor previsto DeepSeek sin confirmar | P11: «será una clave de DeepSeek, creo» (sin clave entregada) | Producción requiere credencial real del cliente | Variable `AI_API_KEY` en hosting (`.env.example`, PEND-13); el modo simulado queda marcado `[EXEMPLE]`/`[EJEMPLO]` |
| S-08 | Presupuesto 0 €/mes con capas gratuitas; el «dominio gratuito» puede tener límites (renovación, subdominio) | P10 | Coste futuro o dominio temporal | Decidir plataforma/dominio con el adulto titular (PEND-11) |
| S-09 | Sin colores/logo del instituto: identidad propia CCV editorial (rojo boletín + azul marino + papel) | P13: «no» + secciones 3.4/6.4 | Si el centro exige su identidad, cambia la paleta | Editar solo `src/design/tokens.css` y el símbolo (Fase 1) |
| S-10 | El nombre oficial «Comissió de Comunicació de Vagues» se mantiene en catalán en la versión en castellano | Sección 4 del encargo | Preferencia contraria de la comisión | Cambiar `site.name` en `src/i18n/es.ts` |
| S-11 | Astro 7.4.14 (Content Collections con loaders glob; Node ≥ 22.23.4) | Actualización de seguridad en Fase 0: Astro 5 presentaba vulnerabilidades | Con el tiempo habrá que actualizar de major | Actualización planificada con build de verificación; el lockfile fija versiones exactas |
| S-12 | Fuentes Archivo + Fraunces self-hosted (Fontsource, OFL), subsets latin + latin-ext con `font-display: swap` | Sección 6.2 (soporte ç, ŀl, acentos) | Si la comisión prefiere otra familia del centro | Cambiar `--font-sans`/`--font-display` en `tokens.css` y los imports en `BaseLayout.astro` |
| S-13 | Sin analítica (ninguna) por defecto | Sección 8 | Si se quiere medir alcance, debe ser sin cookies o con banner | Decisión documentada + script sin cookies (Fase 6) |
| S-14 | Las traducciones al castellano de PROPÒSIT/PROCÉS son naturales, no literales, pendientes de validación | Sección 2.2 | La comisión puede preferir otra redacción | Corregir en diccionarios/home (PEND-21) |
```

### `astro.config.mjs`

```
import { defineConfig } from "astro/config";

// PENDENT: `site` (dominio real) lo aportará el cliente (P1 del cuestionario
// pre-flight). No se inventa ninguna URL: se configurará aquí cuando exista
// dominio. Ver PENDENTS.md (ID PEND-01).
export default defineConfig({
  // Sin `site` hasta tener dominio real: las URLs absolutas (OG, sitemap,
  // hreflang absolutos) se activarán en la Fase 6 con el dominio confirmado.
  i18n: {
    defaultLocale: "ca",
    locales: ["ca", "es"],
    routing: {
      // Rutas siempre con prefijo: /ca/... y /es/... (sección 4 del encargo).
      prefixDefaultLocale: true,
    },
  },
  build: {
    format: "directory",
  },
  server: {
    // Solo los hosts de previsualización de Arena, además de localhost.
    allowedHosts: [".e2b.app"],
  },
  vite: {
    server: {
      allowedHosts: [".e2b.app"],
    },
  },
});
```

### `docs/design-tokens.md`

```
# Tabla de tokens de diseño (sección 6.1) — Fase 0

Fuente única de verdad: `src/design/tokens.css`. Cambiar un color o la
tipografía = editar solo ese archivo.

Decisiones:

- **Primario combativo** `#B42318` (rojo boletín): único acento fuerte.
  Nada de gradientes lila-azul.
- **Institucional serio** `#1B2A4A` (azul marino): cabeceras, footer,
  botones secundarios.
- **Neutros**: papel cálido `#FAF6EF` + tinta `#1A1714` (editorial).
- **Estados de vaga**: color + icono + texto siempre (WCAG 1.4.1).
  Nunca solo color.
- **Modo oscuro**: SÍ, porque los ratios cumplen AA en ambos temas
  (respuesta del cliente a P14: «si queda bien, claro y oscuro»).
  Si una futura comprobación fallara, se retira el tema oscuro
  tocando solo `tokens.css` (ver SUPUESTOS.md).

Ratios calculados con la fórmula WCAG 2.x de luminancia relativa
(script de cálculo ejecutado en la Fase 0; resultados reproducibles
con cualquier calculadora de contraste introduciendo estos hex).

## Tema claro

| Token | Valor hex | Uso | Fondos donde se usa | Ratio de contraste calculado | ¿Cumple AA (≥4,5:1 texto)? |
|---|---|---|---|---|---|
| `--color-primary` | `#B42318` | Acento, enlaces, CTA principal (texto) | Blanco / papel | 6,57:1 sobre blanco | Sí |
| `--color-on-primary` sobre `--color-primary` | `#FFFFFF` sobre `#B42318` | Texto de botón primario | `#B42318` | 6,57:1 | Sí |
| `--color-primary-hover` | `#912018` | Hover CTA (blanco encima) | `#912018` | 8,66:1 | Sí |
| `--color-institutional` | `#1B2A4A` | Cabecera, footer, botón secundario | Blanco / papel | 14,22:1 sobre blanco | Sí |
| `--color-on-institutional` | `#FFFFFF` sobre `#1B2A4A` | Texto sobre institucional | `#1B2A4A` | 14,22:1 | Sí |
| `--color-ink` | `#1A1714` | Texto principal | Papel `#FAF6EF` | 16,57:1 | Sí |
| `--color-ink` | `#1A1714` | Texto principal | Blanco | 17,85:1 | Sí |
| `--color-ink-muted` | `#57534E` | Texto secundario, metadatos | Papel `#FAF6EF` | 7,08:1 | Sí |
| `--color-state-convocada-text` | `#7A3E00` sobre `#FDEBD0` | Etiqueta «Convocada» (+ icono) | `#FDEBD0` | 7,14:1 | Sí |
| `--color-state-confirmada-text` | `#14532D` sobre `#DCF2E3` | Etiqueta «Confirmada» (+ icono) | `#DCF2E3` | 7,75:1 | Sí |
| `--color-state-cancelada-text` | `#8B1E1E` sobre `#FBE3E3` | Etiqueta «Cancel·lada» (+ icono) | `#FBE3E3` | 7,47:1 | Sí |
| `--color-state-finalitzada-text` | `#3F3F46` sobre `#E9E7E2` | Etiqueta «Finalitzada» (+ icono) | `#E9E7E2` | 8,45:1 | Sí |

## Tema oscuro

| Token | Valor hex | Uso | Fondos donde se usa | Ratio de contraste calculado | ¿Cumple AA (≥4,5:1 texto)? |
|---|---|---|---|---|---|
| `--color-ink` (dark) | `#F5F0E8` | Texto principal | `#161310` | 16,31:1 | Sí |
| `--color-ink-muted` (dark) | `#C9C2B4` | Texto secundario | `#161310` | 10,45:1 | Sí |
| `--color-primary` (dark) | `#FF7A6B` | Acento, enlaces | `#161310` | 7,27:1 | Sí |
| `--color-institutional` (dark) | `#A9BEE8` | Enlaces institucionales | `#161310` | 9,89:1 | Sí |
| `--color-state-convocada-text` (dark) | `#FFC46B` sobre `#3A2A12` | Etiqueta «Convocada» (+ icono) | `#3A2A12` | 8,79:1 | Sí |
| `--color-state-confirmada-text` (dark) | `#7EE2A8` sobre `#123524` | Etiqueta «Confirmada» (+ icono) | `#123524` | 8,54:1 | Sí |
| `--color-state-cancelada-text` (dark) | `#FF9A94` sobre `#3D1717` | Etiqueta «Cancel·lada» (+ icono) | `#3D1717` | 7,73:1 | Sí |
| `--color-state-finalitzada-text` (dark) | `#C9C2B4` sobre `#2A2723` | Etiqueta «Finalitzada» (+ icono) | `#2A2723` | 8,39:1 | Sí |

## Tipografía y parrilla (secciones 6.2 y 6.3)

| Elemento | Valor | Nota |
|---|---|---|
| Display (H1-H3) | Fraunces 600/700, self-hosted woff2, subset `latin-ext` | Editorial de boletín; soporte ç, ŀl, acentos |
| Texto/UI | Archivo 400/500/600/700, self-hosted woff2, subset `latin-ext` | Grotesca seria y legible en móvil |
| `font-display` | `swap` (por defecto en los CSS de Fontsource) | Sin FOIT bloqueante |
| H1 / H2 / H3 / cuerpo / pequeño | `clamp()` en `tokens.css` (`--text-h1` … `--text-small`) | Fluida 320px → desktop |
| Medida de línea | `68ch` máx. (`--measure`) | 45-75 caracteres |
| Interlineado cuerpo | `1.6` (`--leading-body`) | ≥ 1,5 exigido |
| Espaciado | Múltiplos de 4/8px (`--space-1` … `--space-24`) | — |
| Parrilla | 4 columnas móvil / 12 desktop, contenedor 1200px | Breakpoints: 40rem, 64rem (uso en componentes) |

Breakpoints documentados: móvil-first desde 320px; `≥40rem` (640px)
ajustes intermedios; `≥64rem` (1024px) parrilla desktop y padding mayor.
```

### `eslint.config.js`

```
import pluginAstro from "eslint-plugin-astro";
import * as astroParser from "astro-eslint-parser";
import tsParser from "@typescript-eslint/parser";

export default [
  {
    ignores: ["dist/**", "node_modules/**", ".astro/**", "src/content/**"],
  },
  ...pluginAstro.configs.recommended,
  {
    files: ["**/*.astro"],
    languageOptions: {
      parser: astroParser,
      parserOptions: {
        parser: tsParser,
        extraFileExtensions: [".astro"],
      },
    },
  },
  {
    rules: {
      "astro/no-set-html-directive": "error",
    },
  },
];
```

### `package-lock.json`

```
{
  "name": "web-comite-comunicacio-vagues",
  "version": "0.1.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "web-comite-comunicacio-vagues",
      "version": "0.1.0",
      "dependencies": {
        "@fontsource/archivo": "^5.3.1",
        "@fontsource/fraunces": "^5.3.1",
        "astro": "^7.4.14",
        "zod": "^4.6.7"
      },
      "devDependencies": {
        "@astrojs/check": "^0.9.12",
        "@typescript-eslint/parser": "^8.74.0",
        "astro-eslint-parser": "^3.2.0",
        "eslint": "^10.16.0",
        "eslint-plugin-astro": "^3.2.3",
        "typescript": "^5.8.3"
      },
      "engines": {
        "node": ">=22.23.4"
      }
    },
    "node_modules/@astrojs/astro2tsx": {
      "version": "0.1.5",
      "resolved": "https://registry.npmjs.org/@astrojs/astro2tsx/-/astro2tsx-0.1.5.tgz",
      "integrity": "sha512-nr5F1A+mQK5jJifwVNMXrfEDd9cGT+cZfG2+ceMYqubuAdHsr6dX0wzEF1m+zaajqyYyS7XaHDK2Y5x1AzTzmA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@emnapi/core": "1.11.3",
        "@emnapi/runtime": "1.11.3",
        "@napi-rs/wasm-runtime": "1.2.4"
      },
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@astrojs/check": {
      "version": "0.9.12",
      "resolved": "https://registry.npmjs.org/@astrojs/check/-/check-0.9.12.tgz",
      "integrity": "sha512-hazpqxIfZWj2VhyPyR0pOEQ/IhFDM/2nIApL96zMXABdD8NrUKYDmhxTy7h+drTDl9MQG/Sd1ET/4amadVJUUA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@astrojs/language-server": "^2.17.3",
        "chokidar": "^5.0.0",
        "kleur": "^4.1.5",
        "yargs": "^18.2.0"
      },
      "bin": {
        "astro-check": "bin/astro-check.js"
      },
      "peerDependencies": {
        "typescript": "^5.0.0 || ^6.0.0"
      }
    },
    "node_modules/@astrojs/compiler-binding": {
      "version": "0.5.3",
      "resolved": "https://registry.npmjs.org/@astrojs/compiler-binding/-/compiler-binding-0.5.3.tgz",
      "integrity": "sha512-fHG6eWKvnSlV11dUMZSi4AynOGjVbNBgZZc704Hi9DW8WeKtbsS7fJQT3omz1Nba+5mccLQQGAWOQ65cnuNLtg==",
      "license": "MIT",
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      },
      "optionalDependencies": {
        "@astrojs/compiler-binding-android-arm64": "0.5.3",
        "@astrojs/compiler-binding-darwin-arm64": "0.5.3",
        "@astrojs/compiler-binding-darwin-x64": "0.5.3",
        "@astrojs/compiler-binding-linux-arm64-gnu": "0.5.3",
        "@astrojs/compiler-binding-linux-arm64-musl": "0.5.3",
        "@astrojs/compiler-binding-linux-x64-gnu": "0.5.3",
        "@astrojs/compiler-binding-linux-x64-musl": "0.5.3",
        "@astrojs/compiler-binding-wasm32-wasi": "0.5.3",
        "@astrojs/compiler-binding-win32-arm64-msvc": "0.5.3",
        "@astrojs/compiler-binding-win32-x64-msvc": "0.5.3"
      }
    },
    "node_modules/@astrojs/compiler-binding-android-arm64": {
      "version": "0.5.3",
      "resolved": "https://registry.npmjs.org/@astrojs/compiler-binding-android-arm64/-/compiler-binding-android-arm64-0.5.3.tgz",
      "integrity": "sha512-ThyoCqtrdp6UwmMvScluDll4vvj4kXwUPKHYozLbXJKPH5zrJ8sr5xQJVOk0YvgBrCvGBA/lPVVLyEp1aLuBYg==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "android"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@astrojs/compiler-binding-darwin-arm64": {
      "version": "0.5.3",
      "resolved": "https://registry.npmjs.org/@astrojs/compiler-binding-darwin-arm64/-/compiler-binding-darwin-arm64-0.5.3.tgz",
      "integrity": "sha512-zMI4ndCVCd0Wsrm8sXVcIk6uviKsgndFLnxqNd6Qx26LINSkb0lQ7SL8gKyGcTu0hJRTBwl7Y1WcpMk37aeaKQ==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@astrojs/compiler-binding-darwin-x64": {
      "version": "0.5.3",
      "resolved": "https://registry.npmjs.org/@astrojs/compiler-binding-darwin-x64/-/compiler-binding-darwin-x64-0.5.3.tgz",
      "integrity": "sha512-Ce51oGlDgBAwoVOy5Y4FeIqFkXbS/vJkIAPN5pXIYchn/3izF4c2t//KuUZJopwzD6Kblj46kKiqmxRUt/mAJg==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@astrojs/compiler-binding-linux-arm64-gnu": {
      "version": "0.5.3",
      "resolved": "https://registry.npmjs.org/@astrojs/compiler-binding-linux-arm64-gnu/-/compiler-binding-linux-arm64-gnu-0.5.3.tgz",
      "integrity": "sha512-WCBGgpmUqbuWW3KAsNOKRXDeQIAeQLftZhZ+CNyl3eg4JtkfZRXHav2qItzVg6ODyzmS2e+QkpgsQuwMSInGgA==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@astrojs/compiler-binding-linux-arm64-musl": {
      "version": "0.5.3",
      "resolved": "https://registry.npmjs.org/@astrojs/compiler-binding-linux-arm64-musl/-/compiler-binding-linux-arm64-musl-0.5.3.tgz",
      "integrity": "sha512-DRcjEOFWcMbaaTsbOEferYozr2zDUf/roDzcF6WxHSSto+rqZ1N87xxj/pjOpz0JtTBlZ3V59nZGONcNiQUSWw==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@astrojs/compiler-binding-linux-x64-gnu": {
      "version": "0.5.3",
      "resolved": "https://registry.npmjs.org/@astrojs/compiler-binding-linux-x64-gnu/-/compiler-binding-linux-x64-gnu-0.5.3.tgz",
      "integrity": "sha512-8rIMmEFtuVe5mMvwBR59uSHZL7CaJ/CPm5Hh3r3Bd5JLoSPkBbl1xk8kwUkNKJ0QSbGEFdWkUnx73JRZq46i2A==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@astrojs/compiler-binding-linux-x64-musl": {
      "version": "0.5.3",
      "resolved": "https://registry.npmjs.org/@astrojs/compiler-binding-linux-x64-musl/-/compiler-binding-linux-x64-musl-0.5.3.tgz",
      "integrity": "sha512-+sZCsIXq/PQBiemALIr+GbERKQbQ82mHW2ibJUlCDtsjyFA/8Udm8WGZhS7AGjb2P9ekQ4j7Z8dbxb0f3E0oZw==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@astrojs/compiler-binding-wasm32-wasi": {
      "version": "0.5.3",
      "resolved": "https://registry.npmjs.org/@astrojs/compiler-binding-wasm32-wasi/-/compiler-binding-wasm32-wasi-0.5.3.tgz",
      "integrity": "sha512-cEhZ7XAoZYffJdNYb3MDWci1UKhSEjPN+DMaLEB8X1tKlhlYNw9eVWUyNZTe1gb3nr7JJBVXdXDioqE00dyVLQ==",
      "cpu": [
        "wasm32"
      ],
      "license": "MIT",
      "optional": true,
      "dependencies": {
        "@emnapi/core": "1.11.3",
        "@emnapi/runtime": "1.11.3",
        "@napi-rs/wasm-runtime": "^1.2.7"
      },
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@astrojs/compiler-binding-wasm32-wasi/node_modules/@napi-rs/wasm-runtime": {
      "version": "1.2.7",
      "resolved": "https://registry.npmjs.org/@napi-rs/wasm-runtime/-/wasm-runtime-1.2.7.tgz",
      "integrity": "sha512-zJccwplOAbgfZju95IUHazLnx9RAPtPN2YGJXI6UbrgeaR9QfPjGrQL6ERkSAtnVCA4Q+83ApGyaX5zdpCaKkQ==",
      "license": "MIT",
      "optional": true,
      "dependencies": {
        "@tybys/wasm-util": "^0.10.3"
      },
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=23.5.0"
      },
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/Brooooooklyn"
      },
      "peerDependencies": {
        "@emnapi/core": "^1.7.1 || 2.0.0-beta.2 || 2.0.0-beta.3",
        "@emnapi/runtime": "^1.7.1 || 2.0.0-beta.2 || 2.0.0-beta.3"
      }
    },
    "node_modules/@astrojs/compiler-binding-win32-arm64-msvc": {
      "version": "0.5.3",
      "resolved": "https://registry.npmjs.org/@astrojs/compiler-binding-win32-arm64-msvc/-/compiler-binding-win32-arm64-msvc-0.5.3.tgz",
      "integrity": "sha512-Vcg6+NlU2SOmVGweQEmufu40MHuDuRR80dp9xNLutBWGdJG1HP0XivjGWKGkx/2EK3HN5rwB2NwPgBNDkhKsnQ==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@astrojs/compiler-binding-win32-x64-msvc": {
      "version": "0.5.3",
      "resolved": "https://registry.npmjs.org/@astrojs/compiler-binding-win32-x64-msvc/-/compiler-binding-win32-x64-msvc-0.5.3.tgz",
      "integrity": "sha512-Mt5bK4l5ZcUdNcVxJ7VVt2x5Ck46cXgxCmIhT8sVyUST04FBRYqcYTXQLvy1Py4ejglcWRxAS6z+jBVHs3LPfg==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@astrojs/compiler-rs": {
      "version": "0.5.3",
      "resolved": "https://registry.npmjs.org/@astrojs/compiler-rs/-/compiler-rs-0.5.3.tgz",
      "integrity": "sha512-rNSAYm5IcRJMpNm+cSMaaPNCmzCXIdiz67kcBwC1qN8eTmO48wEJ6hZdlGq60+0HIHwUlncfaMxti1Fk2uJu7w==",
      "license": "MIT",
      "dependencies": {
        "@astrojs/compiler-binding": "0.5.3"
      },
      "engines": {
        "node": ">=22.12.0"
      }
    },
    "node_modules/@astrojs/internal-helpers": {
      "version": "0.13.3",
      "resolved": "https://registry.npmjs.org/@astrojs/internal-helpers/-/internal-helpers-0.13.3.tgz",
      "integrity": "sha512-xRvsqnqTZB0g9JdU4RChjkwibZes5NXPND8NF+cvdT/duELN4OxstlKUTDobMsMtjkzxbSaaqiOQpXsDgXG88w==",
      "license": "MIT",
      "dependencies": {
        "@types/hast": "^3.0.5",
        "@types/mdast": "^4.0.4",
        "picomatch": "^4.0.7",
        "retext-smartypants": "^6.2.0",
        "shiki": "^4.6.0",
        "smol-toml": "^1.9.1",
        "unified": "^11.0.5",
        "yaml": "^2.9.1"
      }
    },
    "node_modules/@astrojs/language-server": {
      "version": "2.17.3",
      "resolved": "https://registry.npmjs.org/@astrojs/language-server/-/language-server-2.17.3.tgz",
      "integrity": "sha512-QIAFu1e/4quJMTPdmBOm+ZPXc5NDGZE4/YQjgR3EgjhGLl/tdidaWJDr5WmO2lesVc+BW1qN/xNBURmuePDG2A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@astrojs/astro2tsx": "^0.1.2",
        "@astrojs/yaml2ts": "^0.2.4",
        "@volar/kit": "~2.4.28",
        "@volar/language-core": "~2.4.28",
        "@volar/language-server": "~2.4.28",
        "@volar/language-service": "~2.4.28",
        "muggle-string": "^0.4.1",
        "tinyglobby": "^0.2.17",
        "volar-service-css": "0.0.71",
        "volar-service-emmet": "0.0.71",
        "volar-service-html": "0.0.71",
        "volar-service-prettier": "0.0.71",
        "volar-service-typescript": "0.0.71",
        "volar-service-typescript-twoslash-queries": "0.0.71",
        "volar-service-yaml": "0.0.71",
        "vscode-html-languageservice": "^5.6.2",
        "vscode-uri": "^3.2.0"
      },
      "bin": {
        "astro-ls": "bin/nodeServer.js"
      },
      "peerDependencies": {
        "prettier": "^3.0.0",
        "prettier-plugin-astro": ">=0.11.0"
      },
      "peerDependenciesMeta": {
        "prettier": {
          "optional": true
        },
        "prettier-plugin-astro": {
          "optional": true
        }
      }
    },
    "node_modules/@astrojs/markdown-satteri": {
      "version": "0.4.10",
      "resolved": "https://registry.npmjs.org/@astrojs/markdown-satteri/-/markdown-satteri-0.4.10.tgz",
      "integrity": "sha512-3h/wheVjZIcP/m295nkiUjOvCsCs6QpvZ3l4BfDU4ghNQcrcFrNVu1+K+I+YT61hH9tuCDQiGdF8QDzfDoG42w==",
      "license": "MIT",
      "dependencies": {
        "@astrojs/internal-helpers": "^0.13.2",
        "@astrojs/prism": "^4.1.2",
        "github-slugger": "^2.0.0",
        "satteri": "^0.11.6"
      }
    },
    "node_modules/@astrojs/prism": {
      "version": "4.1.2",
      "resolved": "https://registry.npmjs.org/@astrojs/prism/-/prism-4.1.2.tgz",
      "integrity": "sha512-jMrUEpFDarDO1KWPvVc9eSa8DSfwBlwEOHwX+8zvZQpiqXRGDxFnOXHsYqV6DP7w+0qIgTr98gS1GdQlm8ypWg==",
      "license": "MIT",
      "dependencies": {
        "prismjs": "^1.30.0"
      },
      "engines": {
        "node": ">=22.23.4"
      }
    },
    "node_modules/@astrojs/runtime": {
      "version": "0.1.3",
      "resolved": "https://registry.npmjs.org/@astrojs/runtime/-/runtime-0.1.3.tgz",
      "integrity": "sha512-fbWItJuF8vFFFqTe3Dko7NoEFVm9ixl3w69/Dgp0yZ8TMIsW487/H/RLXEtcD4EEt9C0oNYPRnQoxDHYSpZu0g==",
      "license": "MIT",
      "dependencies": {
        "@oslojs/encoding": "^1.1.0",
        "clsx": "^2.1.1"
      }
    },
    "node_modules/@astrojs/telemetry": {
      "version": "3.4.2",
      "resolved": "https://registry.npmjs.org/@astrojs/telemetry/-/telemetry-3.4.2.tgz",
      "integrity": "sha512-2JOMRUxJrBSfiVDfeKLv1wBmvSIx1Y6u2YEO8awZ9qSq3u/rNAiUyFdOYi8dHv91kHrmYEQX7pRDw0J4xyj3UA==",
      "license": "MIT",
      "dependencies": {
        "ci-info": "^4.4.0",
        "dset": "^3.1.4",
        "is-docker": "^4.0.0",
        "package-manager-detector": "^1.9.0"
      },
      "engines": {
        "node": ">=22.23.4"
      }
    },
    "node_modules/@astrojs/vite-plugin-astro": {
      "version": "0.1.4",
      "resolved": "https://registry.npmjs.org/@astrojs/vite-plugin-astro/-/vite-plugin-astro-0.1.4.tgz",
      "integrity": "sha512-NK02i7b3rfY1PHQupUegdoofU/7FBCkUXC9d7yYr8Q6sWTR632YHZEAGPgTgyUrC3nnrewxClx+yCnF8Vt1t/w==",
      "license": "MIT",
      "dependencies": {
        "@astrojs/compiler-rs": "^0.5.3",
        "@astrojs/internal-helpers": "^0.13.3",
        "@astrojs/runtime": "^0.1.3",
        "common-ancestor-path": "^2.0.0",
        "devalue": "^6.0.4",
        "magic-string": "^1.4.5",
        "rolldown": "~1.3.4",
        "smol-toml": "^1.9.1",
        "zod": "^4.6.7"
      },
      "peerDependencies": {
        "vite": "^8.3.3"
      }
    },
    "node_modules/@astrojs/yaml2ts": {
      "version": "0.2.4",
      "resolved": "https://registry.npmjs.org/@astrojs/yaml2ts/-/yaml2ts-0.2.4.tgz",
      "integrity": "sha512-8oddpOae35pJsXPQXhTkM0ypfKPskVsh2bCxRtbf7e+/Epw2nReakFYpLKjZMEr75CsoF203PMnCocpfz0s69A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "yaml": "^2.8.3"
      }
    },
    "node_modules/@babel/helper-string-parser": {
      "version": "7.29.17",
      "resolved": "https://registry.npmjs.org/@babel/helper-string-parser/-/helper-string-parser-7.29.17.tgz",
      "integrity": "sha512-iY5lvqFhfgMXp4o4zWads4NvQZXizBxzCoADPOgFMcMwk1XefAdBJbc9i1y94aflY57lokjOjRTa3AOOW9R7BQ==",
      "license": "MIT",
      "engines": {
        "node": ">=6.9.0"
      }
    },
    "node_modules/@babel/helper-validator-identifier": {
      "version": "7.29.17",
      "resolved": "https://registry.npmjs.org/@babel/helper-validator-identifier/-/helper-validator-identifier-7.29.17.tgz",
      "integrity": "sha512-AG+olLB+teKhkQ2WYJeaZqJwNLjtWTz1waQIP/tEYITzVzpdHLP7IXx2c/bH2JTsNCgvWlkqdCv91xcb8lul8Q==",
      "license": "MIT",
      "engines": {
        "node": ">=6.9.0"
      }
    },
    "node_modules/@babel/parser": {
      "version": "7.29.17",
      "resolved": "https://registry.npmjs.org/@babel/parser/-/parser-7.29.17.tgz",
      "integrity": "sha512-I+0olVqWMm9bimQJc/5B3jn1nivNDXtnMtDVs07XdHzZLcWa2N/mlCTPmAsQg95QcKoXSuFD2Yz4fwdtoyk7DQ==",
      "license": "MIT",
      "dependencies": {
        "@babel/types": "^7.29.17"
      },
      "bin": {
        "parser": "bin/babel-parser.js"
      },
      "engines": {
        "node": ">=6.0.0"
      }
    },
    "node_modules/@babel/types": {
      "version": "7.29.17",
      "resolved": "https://registry.npmjs.org/@babel/types/-/types-7.29.17.tgz",
      "integrity": "sha512-kzo3lZUbI0gARA4QvhmOTH/aws2SrZ880ECQRIjPPSrdfBM0bZCkj1U7UN2fB0GNeXayqCiLVXa2+1jAhn377Q==",
      "license": "MIT",
      "dependencies": {
        "@babel/helper-string-parser": "^7.29.17",
        "@babel/helper-validator-identifier": "^7.29.17"
      },
      "engines": {
        "node": ">=6.9.0"
      }
    },
    "node_modules/@bruits/satteri-android-arm64": {
      "version": "0.11.7",
      "resolved": "https://registry.npmjs.org/@bruits/satteri-android-arm64/-/satteri-android-arm64-0.11.7.tgz",
      "integrity": "sha512-ej+1rIKs+yb6/OtcIe1SO22OXjJV0qqUopl5VNZF8Sqc/Pj4m1DXoqBQsPxW5OUYYiDUymIy6hnnn8M78VYk2w==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "android"
      ]
    },
    "node_modules/@bruits/satteri-darwin-arm64": {
      "version": "0.11.7",
      "resolved": "https://registry.npmjs.org/@bruits/satteri-darwin-arm64/-/satteri-darwin-arm64-0.11.7.tgz",
      "integrity": "sha512-yllQOX1kVWrwqL7tamQlp4NP0loIb4KuadjuNrAe4JEOerHpgYISPRDb8DqLipgvP7Ks4e87LydZpdakMR1rhQ==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ]
    },
    "node_modules/@bruits/satteri-darwin-x64": {
      "version": "0.11.7",
      "resolved": "https://registry.npmjs.org/@bruits/satteri-darwin-x64/-/satteri-darwin-x64-0.11.7.tgz",
      "integrity": "sha512-RMQrKzEZRZSiYyLFifiSuk0nBH6uAY1TVMNR/h/aE4rr2OS6l82e4MJTpC6H/tqSMoE+3CwbkUKBQGLHIweYlg==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ]
    },
    "node_modules/@bruits/satteri-freebsd-x64": {
      "version": "0.11.7",
      "resolved": "https://registry.npmjs.org/@bruits/satteri-freebsd-x64/-/satteri-freebsd-x64-0.11.7.tgz",
      "integrity": "sha512-EFlqw+RDRo3wYdy1ZSR/dNYhfWjuZL86PYwRcpLWWEZskjfpNnhIdxS13Xw2QJE1hSjTGVq4aZaVvlUjoj8p5A==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "freebsd"
      ]
    },
    "node_modules/@bruits/satteri-linux-arm64-gnu": {
      "version": "0.11.7",
      "resolved": "https://registry.npmjs.org/@bruits/satteri-linux-arm64-gnu/-/satteri-linux-arm64-gnu-0.11.7.tgz",
      "integrity": "sha512-aeH365GHaqv01wRSiHaGUlpL28U8e9UnV9LxjIF6BOyTj71/M5bop4HKomcis4VxFZjd68fDqNyU22yFkF/h7A==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@bruits/satteri-linux-arm64-musl": {
      "version": "0.11.7",
      "resolved": "https://registry.npmjs.org/@bruits/satteri-linux-arm64-musl/-/satteri-linux-arm64-musl-0.11.7.tgz",
      "integrity": "sha512-72WlBhuwOHm+2Nv4Qf1WzfS75PHOLz81sYkDJnmj0Rm2C4Xax5faSiTDt7vWo1IcK6rDlkuRDNnWIw8uIKWuVQ==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@bruits/satteri-linux-x64-gnu": {
      "version": "0.11.7",
      "resolved": "https://registry.npmjs.org/@bruits/satteri-linux-x64-gnu/-/satteri-linux-x64-gnu-0.11.7.tgz",
      "integrity": "sha512-gDp4v1jjckeNCetLtrMUfDV4CKGYL6fayDPdoaQq09nkDCSrclxEFK7kAmRuHhoalgsao4bZMFqQr3HQtN2NEQ==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@bruits/satteri-linux-x64-musl": {
      "version": "0.11.7",
      "resolved": "https://registry.npmjs.org/@bruits/satteri-linux-x64-musl/-/satteri-linux-x64-musl-0.11.7.tgz",
      "integrity": "sha512-zqzSpQLA6V3J/TO2Vjuc1VRQPIQQdoSYmzKKFL+3GwGlbXiFQP2ZUDSLw9xlm0tTKXkCM9ANr4jMiDASZ+JGUw==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ]
    },
    "node_modules/@bruits/satteri-wasm32-wasi": {
      "version": "0.11.7",
      "resolved": "https://registry.npmjs.org/@bruits/satteri-wasm32-wasi/-/satteri-wasm32-wasi-0.11.7.tgz",
      "integrity": "sha512-L46f6rtlaBR4fsTWGCTFcXtbtka2GyM3l9TsmE0FgTxjXGq+sndYg5X3hzlhWDkNvJpRtCHCmgTRJ5+cIi4o3A==",
      "cpu": [
        "wasm32"
      ],
      "license": "MIT",
      "optional": true,
      "dependencies": {
        "@emnapi/core": "1.11.1",
        "@emnapi/runtime": "1.11.1",
        "@napi-rs/wasm-runtime": "^1.2.7"
      },
      "engines": {
        "node": ">=14.0.0"
      }
    },
    "node_modules/@bruits/satteri-wasm32-wasi/node_modules/@emnapi/core": {
      "version": "1.11.1",
      "resolved": "https://registry.npmjs.org/@emnapi/core/-/core-1.11.1.tgz",
      "integrity": "sha512-RSvbQmHzdKzNsLYa/wHrbc3KN4sYLKAdPZxqiM2HATqv/SBk2/ENSHpvXGaLOMcsAyz0poEGqkmmKYG3OWiJEQ==",
      "license": "MIT",
      "optional": true,
      "dependencies": {
        "@emnapi/wasi-threads": "1.2.2",
        "tslib": "^2.4.0"
      }
    },
    "node_modules/@bruits/satteri-wasm32-wasi/node_modules/@emnapi/runtime": {
      "version": "1.11.1",
      "resolved": "https://registry.npmjs.org/@emnapi/runtime/-/runtime-1.11.1.tgz",
      "integrity": "sha512-vgj7R3y3Wgx24IQaGPA/R6YFXLHVMOZ0uVEyIQPaWs+rd1AzfEMXlAC22FYwO1XkKR6NPsq7mUandH8oIRdZFw==",
      "license": "MIT",
      "optional": true,
      "dependencies": {
        "tslib": "^2.4.0"
      }
    },
    "node_modules/@bruits/satteri-wasm32-wasi/node_modules/@emnapi/wasi-threads": {
      "version": "1.2.2",
      "resolved": "https://registry.npmjs.org/@emnapi/wasi-threads/-/wasi-threads-1.2.2.tgz",
      "integrity": "sha512-c95qOXkHdydNKhscBTebqEC1CVAZpyqOfVfBzQ1qgzyl3gfeldUjIggDbIZgDKsHLgnsM+igH7TJ/eAasaVuMA==",
      "license": "MIT",
      "optional": true,
      "dependencies": {
        "tslib": "^2.4.0"
      }
    },
    "node_modules/@bruits/satteri-wasm32-wasi/node_modules/@napi-rs/wasm-runtime": {
      "version": "1.2.7",
      "resolved": "https://registry.npmjs.org/@napi-rs/wasm-runtime/-/wasm-runtime-1.2.7.tgz",
      "integrity": "sha512-zJccwplOAbgfZju95IUHazLnx9RAPtPN2YGJXI6UbrgeaR9QfPjGrQL6ERkSAtnVCA4Q+83ApGyaX5zdpCaKkQ==",
      "license": "MIT",
      "optional": true,
      "dependencies": {
        "@tybys/wasm-util": "^0.10.3"
      },
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=23.5.0"
      },
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/Brooooooklyn"
      },
      "peerDependencies": {
        "@emnapi/core": "^1.7.1 || 2.0.0-beta.2 || 2.0.0-beta.3",
        "@emnapi/runtime": "^1.7.1 || 2.0.0-beta.2 || 2.0.0-beta.3"
      }
    },
    "node_modules/@bruits/satteri-win32-arm64-msvc": {
      "version": "0.11.7",
      "resolved": "https://registry.npmjs.org/@bruits/satteri-win32-arm64-msvc/-/satteri-win32-arm64-msvc-0.11.7.tgz",
      "integrity": "sha512-R2+o6EbJK4pqbd086H9BGUVYAyZ5F6FnShfoyRIu0Zu9DTE3H6EU/Z+ua7p9dmYf6JQQbE9DCwwavi4xiaGAhQ==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ]
    },
    "node_modules/@bruits/satteri-win32-x64-msvc": {
      "version": "0.11.7",
      "resolved": "https://registry.npmjs.org/@bruits/satteri-win32-x64-msvc/-/satteri-win32-x64-msvc-0.11.7.tgz",
      "integrity": "sha512-OIyBFJ35uMu5CH5RWnIR3bKsZwScKZ7vXmhCohZ+qonT1SkxmHCEf4H8YRWThRL2EXdVDjkjhfOsaiA4O24Vvw==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ]
    },
    "node_modules/@cacheable/memory": {
      "version": "2.2.0",
      "resolved": "https://registry.npmjs.org/@cacheable/memory/-/memory-2.2.0.tgz",
      "integrity": "sha512-CTLKqLItRCEixEAewD3/j9DB3/o96gpTPD4eJ1v+DGOlxZRZncRQkGYqqnAGCscYd6RNeXfGeiuCphsPtqyIfQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@cacheable/utils": "^2.5.0",
        "@keyv/bigmap": "^1.3.1",
        "hookified": "^1.15.1",
        "keyv": "^5.6.0"
      }
    },
    "node_modules/@cacheable/utils": {
      "version": "2.5.0",
      "resolved": "https://registry.npmjs.org/@cacheable/utils/-/utils-2.5.0.tgz",
      "integrity": "sha512-buipgOVDkkPXNR5+xBpDw7Zk2n1EvU7qBJCNUcL7rhQ//kfpOXPAvQ511Os0vpLYJ1pZnvudNytkQt2hst3wqA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "hashery": "^1.5.1",
        "keyv": "^5.6.0"
      }
    },
    "node_modules/@capsizecss/unpack": {
      "version": "4.0.1",
      "resolved": "https://registry.npmjs.org/@capsizecss/unpack/-/unpack-4.0.1.tgz",
      "integrity": "sha512-CuNiSqg7+e1cO/GjffyMOm5Tt2jUF9CWHHnvQ/UkqvtkGfHdgwEC0wpmq7fkN3gxwpRnrAN0WzO3vREKmNolMQ==",
      "license": "MIT",
      "dependencies": {
        "fontkitten": "^1.0.3"
      },
      "engines": {
        "node": ">=18"
      }
    },
    "node_modules/@clack/core": {
      "version": "1.6.0",
      "resolved": "https://registry.npmjs.org/@clack/core/-/core-1.6.0.tgz",
      "integrity": "sha512-4GZynIB2IIe431odxesswvWTCP6orvqd6e2b07b3VFWBQRqUqIHc/EPIZwFoKS692QBp+ooPuXKaJV8g4kXuYA==",
      "license": "MIT",
      "dependencies": {
        "fast-string-width": "^3.0.2",
        "fast-wrap-ansi": "^0.2.0",
        "sisteransi": "^2.0.0"
      },
      "engines": {
        "node": ">= 20.12.0"
      }
    },
    "node_modules/@clack/prompts": {
      "version": "1.9.0",
      "resolved": "https://registry.npmjs.org/@clack/prompts/-/prompts-1.9.0.tgz",
      "integrity": "sha512-tEj8X2No2A1c9NDnZECxiiJ8TP3vmFlN9tLlLeSaMqVW4tUmVG2R4qpv/eP4zymWxnymYLkLcIYVV0VcWj3RCQ==",
      "license": "MIT",
      "dependencies": {
        "@clack/core": "1.6.0",
        "fast-string-width": "^3.0.2",
        "fast-wrap-ansi": "^0.2.0",
        "sisteransi": "^2.0.0"
      },
      "engines": {
        "node": ">= 20.12.0"
      }
    },
    "node_modules/@dual-bundle/import-meta-resolve": {
      "version": "4.2.1",
      "resolved": "https://registry.npmjs.org/@dual-bundle/import-meta-resolve/-/import-meta-resolve-4.2.1.tgz",
      "integrity": "sha512-id+7YRUgoUX6CgV0DtuhirQWodeeA7Lf4i2x71JS/vtA5pRb/hIGWlw+G6MeXvsM+MXrz0VAydTGElX1rAfgPg==",
      "dev": true,
      "license": "MIT",
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/JounQin"
      }
    },
    "node_modules/@emmetio/abbreviation": {
      "version": "2.3.3",
      "resolved": "https://registry.npmjs.org/@emmetio/abbreviation/-/abbreviation-2.3.3.tgz",
      "integrity": "sha512-mgv58UrU3rh4YgbE/TzgLQwJ3pFsHHhCLqY20aJq+9comytTXUDNGG/SMtSeMJdkpxgXSXunBGLD8Boka3JyVA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@emmetio/scanner": "^1.0.4"
      }
    },
    "node_modules/@emmetio/css-abbreviation": {
      "version": "2.1.8",
      "resolved": "https://registry.npmjs.org/@emmetio/css-abbreviation/-/css-abbreviation-2.1.8.tgz",
      "integrity": "sha512-s9yjhJ6saOO/uk1V74eifykk2CBYi01STTK3WlXWGOepyKa23ymJ053+DNQjpFcy1ingpaO7AxCcwLvHFY9tuw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@emmetio/scanner": "^1.0.4"
      }
    },
    "node_modules/@emmetio/css-parser": {
      "version": "0.4.1",
      "resolved": "https://registry.npmjs.org/@emmetio/css-parser/-/css-parser-0.4.1.tgz",
      "integrity": "sha512-2bC6m0MV/voF4CTZiAbG5MWKbq5EBmDPKu9Sb7s7nVcEzNQlrZP6mFFFlIaISM8X6514H9shWMme1fCm8cWAfQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@emmetio/stream-reader": "^2.2.0",
        "@emmetio/stream-reader-utils": "^0.1.0"
      }
    },
    "node_modules/@emmetio/html-matcher": {
      "version": "1.3.0",
      "resolved": "https://registry.npmjs.org/@emmetio/html-matcher/-/html-matcher-1.3.0.tgz",
      "integrity": "sha512-NTbsvppE5eVyBMuyGfVu2CRrLvo7J4YHb6t9sBFLyY03WYhXET37qA4zOYUjBWFCRHO7pS1B9khERtY0f5JXPQ==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "@emmetio/scanner": "^1.0.0"
      }
    },
    "node_modules/@emmetio/scanner": {
      "version": "1.0.4",
      "resolved": "https://registry.npmjs.org/@emmetio/scanner/-/scanner-1.0.4.tgz",
      "integrity": "sha512-IqRuJtQff7YHHBk4G8YZ45uB9BaAGcwQeVzgj/zj8/UdOhtQpEIupUhSk8dys6spFIWVZVeK20CzGEnqR5SbqA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@emmetio/stream-reader": {
      "version": "2.2.0",
      "resolved": "https://registry.npmjs.org/@emmetio/stream-reader/-/stream-reader-2.2.0.tgz",
      "integrity": "sha512-fXVXEyFA5Yv3M3n8sUGT7+fvecGrZP4k6FnWWMSZVQf69kAq0LLpaBQLGcPR30m3zMmKYhECP4k/ZkzvhEW5kw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@emmetio/stream-reader-utils": {
      "version": "0.1.0",
      "resolved": "https://registry.npmjs.org/@emmetio/stream-reader-utils/-/stream-reader-utils-0.1.0.tgz",
      "integrity": "sha512-ZsZ2I9Vzso3Ho/pjZFsmmZ++FWeEd/txqybHTm4OgaZzdS8V9V/YYWQwg5TC38Z7uLWUV1vavpLLbjJtKubR1A==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@emnapi/core": {
      "version": "1.11.3",
      "resolved": "https://registry.npmjs.org/@emnapi/core/-/core-1.11.3.tgz",
      "integrity": "sha512-zLpS5asjEb7lq8jYLq37N6XKaE41DIexlY1rF/z4/tIl3wo13Sqm28fRyfIsKZD+NZ8mM5RoKkpW/rBcuoSZSg==",
      "devOptional": true,
      "license": "MIT",
      "dependencies": {
        "@emnapi/wasi-threads": "1.2.3",
        "tslib": "^2.4.0"
      }
    },
    "node_modules/@emnapi/runtime": {
      "version": "1.11.3",
      "resolved": "https://registry.npmjs.org/@emnapi/runtime/-/runtime-1.11.3.tgz",
      "integrity": "sha512-Xz4Tpyki7XyrpbUK1jR1AhdAdaXyhhY4lZ3neLodmhpuWfy2PAQN5B46sAiU4liOXGLkHypn/qU+jvfWSCYYLA==",
      "devOptional": true,
      "license": "MIT",
      "dependencies": {
        "tslib": "^2.4.0"
      }
    },
    "node_modules/@emnapi/wasi-threads": {
      "version": "1.2.3",
      "resolved": "https://registry.npmjs.org/@emnapi/wasi-threads/-/wasi-threads-1.2.3.tgz",
      "integrity": "sha512-ELEBe8PsLvvJ6QMr0zLt8ffvOHW/dc1m3CEzNMg7aJUv3bMaoDtw2TXyDAwkYBuroxxuHEwhRTLJSe5sya547g==",
      "devOptional": true,
      "license": "MIT",
      "dependencies": {
        "tslib": "^2.4.0"
      }
    },
    "node_modules/@eslint-community/eslint-utils": {
      "version": "4.10.1",
      "resolved": "https://registry.npmjs.org/@eslint-community/eslint-utils/-/eslint-utils-4.10.1.tgz",
      "integrity": "sha512-cuadcxVFE8sDK6iWJbs8Sn0av2Nrh2QSGQhVlBW9AaAHqHwjWsZHT8LJ4hFGPh7ASBV2deFdM7H/DPjulmh8rg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "eslint-visitor-keys": "^3.4.3"
      },
      "engines": {
        "node": "^12.22.0 || ^14.17.0 || >=16.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/eslint"
      },
      "peerDependencies": {
        "eslint": "^6.0.0 || ^7.0.0 || >=8.0.0"
      }
    },
    "node_modules/@eslint-community/eslint-utils/node_modules/eslint-visitor-keys": {
      "version": "3.4.3",
      "resolved": "https://registry.npmjs.org/eslint-visitor-keys/-/eslint-visitor-keys-3.4.3.tgz",
      "integrity": "sha512-wpc+LXeiyiisxPlEkUzU6svyS1frIO3Mgxj1fdy7Pm8Ygzguax2N3Fa/D/ag1WqbOprdI+uY6wMUl8/a2G+iag==",
      "dev": true,
      "license": "Apache-2.0",
      "engines": {
        "node": "^12.22.0 || ^14.17.0 || >=16.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/eslint"
      }
    },
    "node_modules/@eslint-community/regexpp": {
      "version": "4.12.4",
      "resolved": "https://registry.npmjs.org/@eslint-community/regexpp/-/regexpp-4.12.4.tgz",
      "integrity": "sha512-1qH3WeISXHFS8P3QI0lntHlMrlfTh1OarxlRbPNDEkSCqoyXC3apBE7MDyRKOL8HpuW48aQtff30wvEFww/4ww==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": "^12.0.0 || ^14.0.0 || >=16.0.0"
      }
    },
    "node_modules/@eslint/config-array": {
      "version": "0.23.7",
      "resolved": "https://registry.npmjs.org/@eslint/config-array/-/config-array-0.23.7.tgz",
      "integrity": "sha512-Ix1tmZjA7/OmE7ROAfORe83hVnqlDzLpZVHFjHQt5mvLm1U03qMexpaxKqFIL362QV32SoPaZqmKQr3tdqFY2w==",
      "dev": true,
      "license": "Apache-2.0",
      "dependencies": {
        "@eslint/object-schema": "^3.0.5",
        "debug": "^4.3.1",
        "minimatch": "^11.0.5"
      },
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=24"
      }
    },
    "node_modules/@eslint/config-helpers": {
      "version": "0.7.0",
      "resolved": "https://registry.npmjs.org/@eslint/config-helpers/-/config-helpers-0.7.0.tgz",
      "integrity": "sha512-DObd/KKUsU+FaFv4PLxSRenpXfQWmPXXP3pPZ6/K1PCrMu2vQpMDMuQe/BqYeoLcz8ro0bVDF1RxOJgfVEdhUw==",
      "dev": true,
      "license": "Apache-2.0",
      "dependencies": {
        "@eslint/core": "^1.2.1"
      },
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=24"
      }
    },
    "node_modules/@eslint/core": {
      "version": "1.2.1",
      "resolved": "https://registry.npmjs.org/@eslint/core/-/core-1.2.1.tgz",
      "integrity": "sha512-MwcE1P+AZ4C6DWlpin/OmOA54mmIZ/+xZuJiQd4SyB29oAJjN30UW9wkKNptW2ctp4cEsvhlLY/CsQ1uoHDloQ==",
      "dev": true,
      "license": "Apache-2.0",
      "dependencies": {
        "@types/json-schema": "^7.0.15"
      },
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=24"
      }
    },
    "node_modules/@eslint/object-schema": {
      "version": "3.0.5",
      "resolved": "https://registry.npmjs.org/@eslint/object-schema/-/object-schema-3.0.5.tgz",
      "integrity": "sha512-vqTaUEgxzm+YDSdElad6PiRoX4t8VGDjCtt05zn4nU810UIx/uNEV7/lZJ6KwFThKZOzOxzXy48da+No7HZaMw==",
      "dev": true,
      "license": "Apache-2.0",
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=24"
      }
    },
    "node_modules/@eslint/plugin-kit": {
      "version": "0.7.3",
      "resolved": "https://registry.npmjs.org/@eslint/plugin-kit/-/plugin-kit-0.7.3.tgz",
      "integrity": "sha512-IkO+/KEUvwbVpiURZg+P7zF74z5Jxe0UgJxVni+RtoHQ6IZieXaO02kmadomap/q+l6bc/jdPGGqTjhuZnuz1Q==",
      "dev": true,
      "license": "Apache-2.0",
      "dependencies": {
        "@eslint/core": "^1.2.1",
        "levn": "^0.4.1"
      },
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=24"
      }
    },
    "node_modules/@fontsource/archivo": {
      "version": "5.3.1",
      "resolved": "https://registry.npmjs.org/@fontsource/archivo/-/archivo-5.3.1.tgz",
      "integrity": "sha512-SLs+3vQMMo7NFsXwt+gP+ufJnpuCQHRetBGzPqMyIalxUIkb9s2R6KZXIv8SwON8ujPYT4qBAPh3SO8wKm0ffw==",
      "license": "OFL-1.1",
      "funding": {
        "url": "https://github.com/sponsors/ayuhito"
      }
    },
    "node_modules/@fontsource/fraunces": {
      "version": "5.3.1",
      "resolved": "https://registry.npmjs.org/@fontsource/fraunces/-/fraunces-5.3.1.tgz",
      "integrity": "sha512-xQ5RjYmlAIBKInSZ2uRbpwxXOm6kXRSe9BsMqu7z5Tx8nIzJjPH7MmRsVUTuWODhGpDnTKjcI0TP1Y/hRCJkUg==",
      "license": "OFL-1.1",
      "funding": {
        "url": "https://github.com/sponsors/ayuhito"
      }
    },
    "node_modules/@humanfs/core": {
      "version": "0.19.2",
      "resolved": "https://registry.npmjs.org/@humanfs/core/-/core-0.19.2.tgz",
      "integrity": "sha512-UhXNm+CFMWcbChXywFwkmhqjs3PRCmcSa/hfBgLIb7oQ5HNb1wS0icWsGtSAUNgefHeI+eBrA8I1fxmbHsGdvA==",
      "dev": true,
      "license": "Apache-2.0",
      "dependencies": {
        "@humanfs/types": "^0.15.0"
      },
      "engines": {
        "node": ">=18.18.0"
      }
    },
    "node_modules/@humanfs/node": {
      "version": "0.16.8",
      "resolved": "https://registry.npmjs.org/@humanfs/node/-/node-0.16.8.tgz",
      "integrity": "sha512-gE1eQNZ3R++kTzFUpdGlpmy8kDZD/MLyHqDwqjkVQI0JMdI1D51sy1H958PNXYkM2rAac7e5/CnIKZrHtPh3BQ==",
      "dev": true,
      "license": "Apache-2.0",
      "dependencies": {
        "@humanfs/core": "^0.19.2",
        "@humanfs/types": "^0.15.0",
        "@humanwhocodes/retry": "^0.4.0"
      },
      "engines": {
        "node": ">=18.18.0"
      }
    },
    "node_modules/@humanfs/types": {
      "version": "0.15.0",
      "resolved": "https://registry.npmjs.org/@humanfs/types/-/types-0.15.0.tgz",
      "integrity": "sha512-ZZ1w0aoQkwuUuC7Yf+7sdeaNfqQiiLcSRbfI08oAxqLtpXQr9AIVX7Ay7HLDuiLYAaFPu8oBYNq/QIi9URHJ3Q==",
      "dev": true,
      "license": "Apache-2.0",
      "engines": {
        "node": ">=18.18.0"
      }
    },
    "node_modules/@humanwhocodes/module-importer": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/@humanwhocodes/module-importer/-/module-importer-1.0.1.tgz",
      "integrity": "sha512-bxveV4V8v5Yb4ncFTT3rPSgZBOpCkjfK0y4oVVVJwIuDVBRMDXrPyXRL988i5ap9m9bnyEEjWfm5WkBmtffLfA==",
      "dev": true,
      "license": "Apache-2.0",
      "engines": {
        "node": ">=12.22"
      },
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/nzakas"
      }
    },
    "node_modules/@humanwhocodes/retry": {
      "version": "0.4.3",
      "resolved": "https://registry.npmjs.org/@humanwhocodes/retry/-/retry-0.4.3.tgz",
      "integrity": "sha512-bV0Tgo9K4hfPCek+aMAn81RppFKv2ySDQeMoSZuvTASywNTnVJCArCZE2FWqpvIatKu7VMRLWlR1EazvVhDyhQ==",
      "dev": true,
      "license": "Apache-2.0",
      "engines": {
        "node": ">=18.18"
      },
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/nzakas"
      }
    },
    "node_modules/@img/colour": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/@img/colour/-/colour-1.1.0.tgz",
      "integrity": "sha512-Td76q7j57o/tLVdgS746cYARfSyxk8iEfRxewL9h4OMzYhbW4TAcppl0mT4eyqXddh6L/jwoM75mo7ixa/pCeQ==",
      "license": "MIT",
      "optional": true,
      "engines": {
        "node": ">=18"
      }
    },
    "node_modules/@img/sharp-darwin-arm64": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-darwin-arm64/-/sharp-darwin-arm64-0.35.6.tgz",
      "integrity": "sha512-KYADSb7k/uEBsH4qROTt7d3Kyw/6EhJ7U3cfAnS3lNLahelMWpLkCNkkYQEcC0fvo2B5v4zbRS+iNvcARKS57A==",
      "cpu": [
        "arm64"
      ],
      "license": "Apache-2.0",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      },
      "optionalDependencies": {
        "@img/sharp-libvips-darwin-arm64": "1.3.5"
      }
    },
    "node_modules/@img/sharp-darwin-x64": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-darwin-x64/-/sharp-darwin-x64-0.35.6.tgz",
      "integrity": "sha512-JmPryNzWaIMVgJp0wtGH9Cnzg2y9iZBCh0ZpydpjX81GrrJ6TV5fdZ2iqY/41dzXZNi7zUfNCrOEO/gyxb9WzA==",
      "cpu": [
        "x64"
      ],
      "license": "Apache-2.0",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      },
      "optionalDependencies": {
        "@img/sharp-libvips-darwin-x64": "1.3.5"
      }
    },
    "node_modules/@img/sharp-freebsd-wasm32": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-freebsd-wasm32/-/sharp-freebsd-wasm32-0.35.6.tgz",
      "integrity": "sha512-LJKJXPzEEodPm/sxojGM3Hyw+ZRLEyiGWb7kbFSKp45Myu5z6Nz8AtXvPxRPYLqrovf57fVx2vMJjp8QpyK1kw==",
      "license": "Apache-2.0",
      "optional": true,
      "os": [
        "freebsd"
      ],
      "dependencies": {
        "@img/sharp-wasm32": "0.35.6"
      },
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-libvips-darwin-arm64": {
      "version": "1.3.5",
      "resolved": "https://registry.npmjs.org/@img/sharp-libvips-darwin-arm64/-/sharp-libvips-darwin-arm64-1.3.5.tgz",
      "integrity": "sha512-MJiGpG6czDeMzK6UdnrrCLYJEouGtLtsqiZZK8MOk0i+GPuKQ+lcpt7Hdi28h5Q0PLGpgTSm1AdWtAxSn6CD+A==",
      "cpu": [
        "arm64"
      ],
      "license": "LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "darwin"
      ],
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-libvips-darwin-x64": {
      "version": "1.3.5",
      "resolved": "https://registry.npmjs.org/@img/sharp-libvips-darwin-x64/-/sharp-libvips-darwin-x64-1.3.5.tgz",
      "integrity": "sha512-jFJxbGYWkY2heVwjNBMGq0C3p/iXO185mnTXXHmMsSU++/gUJRKRaeyEkNXAMq4/G5S+0wgI9cgJi6uPI+N1xw==",
      "cpu": [
        "x64"
      ],
      "license": "LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "darwin"
      ],
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-libvips-linux-arm": {
      "version": "1.3.5",
      "resolved": "https://registry.npmjs.org/@img/sharp-libvips-linux-arm/-/sharp-libvips-linux-arm-1.3.5.tgz",
      "integrity": "sha512-rxz62CIW3nu8nVQtjNzLsxU3I590vF3KyD5WIlGAxkFRAF8SRgCxuwJDxMUDFoRXDohHFuBO9l3KNOBY4FfPzQ==",
      "cpu": [
        "arm"
      ],
      "license": "LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "linux"
      ],
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-libvips-linux-arm64": {
      "version": "1.3.5",
      "resolved": "https://registry.npmjs.org/@img/sharp-libvips-linux-arm64/-/sharp-libvips-linux-arm64-1.3.5.tgz",
      "integrity": "sha512-uobFASVW42cKPBb+Vzk/ISzq9POzJ2BurZFvZqamTctzBxcAHc8mOBg3m+kxywHoDaOFziZeTg6uCcMv3s3vkA==",
      "cpu": [
        "arm64"
      ],
      "license": "LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "linux"
      ],
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-libvips-linux-ppc64": {
      "version": "1.3.5",
      "resolved": "https://registry.npmjs.org/@img/sharp-libvips-linux-ppc64/-/sharp-libvips-linux-ppc64-1.3.5.tgz",
      "integrity": "sha512-GGNQrxW1GlzSrAYU1s0e6Uf8w24xefGnqxdeC5nebMq/3vG5zhn1nejvUOEmCP97K2W8OnE3jkz+mJiYZonR9g==",
      "cpu": [
        "ppc64"
      ],
      "license": "LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "linux"
      ],
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-libvips-linux-riscv64": {
      "version": "1.3.5",
      "resolved": "https://registry.npmjs.org/@img/sharp-libvips-linux-riscv64/-/sharp-libvips-linux-riscv64-1.3.5.tgz",
      "integrity": "sha512-GPkVkpYZ0SUIntq4rVW5rdw9MDYCMHnRk4rk7jUb9kyBHaK4hZIyzaco5c4scbcOrihrx00ju2moYIVwaQb76g==",
      "cpu": [
        "riscv64"
      ],
      "license": "LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "linux"
      ],
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-libvips-linux-s390x": {
      "version": "1.3.5",
      "resolved": "https://registry.npmjs.org/@img/sharp-libvips-linux-s390x/-/sharp-libvips-linux-s390x-1.3.5.tgz",
      "integrity": "sha512-euEyiYAiYzQsQaMiD2ozdHIhv6z7zpQAQ/+DF4U+rK+WX5O/HOtoUG4gzE9RDG3SnH14fjmb0doIETOmSXIXnQ==",
      "cpu": [
        "s390x"
      ],
      "license": "LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "linux"
      ],
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-libvips-linux-x64": {
      "version": "1.3.5",
      "resolved": "https://registry.npmjs.org/@img/sharp-libvips-linux-x64/-/sharp-libvips-linux-x64-1.3.5.tgz",
      "integrity": "sha512-3VGDsRGFGVidz6AIeLWYxNlo6yZizVkEr0O3dgex6rsNHtCm6jgIj6bseSfOamn8Nq/Hcw6JZ9TxTT5ASjy+Sg==",
      "cpu": [
        "x64"
      ],
      "license": "LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "linux"
      ],
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-libvips-linuxmusl-arm64": {
      "version": "1.3.5",
      "resolved": "https://registry.npmjs.org/@img/sharp-libvips-linuxmusl-arm64/-/sharp-libvips-linuxmusl-arm64-1.3.5.tgz",
      "integrity": "sha512-9HL8D3phclHet2O7tYDc2iCvXWwK53K2Aq8vAhyRP0sGlaaPkNrjPSIHB0Zv70OV/k2XEOfM/R/TOQZf5YqTuA==",
      "cpu": [
        "arm64"
      ],
      "license": "LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "linux"
      ],
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-libvips-linuxmusl-x64": {
      "version": "1.3.5",
      "resolved": "https://registry.npmjs.org/@img/sharp-libvips-linuxmusl-x64/-/sharp-libvips-linuxmusl-x64-1.3.5.tgz",
      "integrity": "sha512-jqKulDPZucLJvnGhItA8h48eIiV8NbN5pPhYfv2KOYAA7JhuKSLIyrkhXcSoOpeTGpp6M9ALEPWR3WSD1lWTFg==",
      "cpu": [
        "x64"
      ],
      "license": "LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "linux"
      ],
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-linux-arm": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-linux-arm/-/sharp-linux-arm-0.35.6.tgz",
      "integrity": "sha512-Bt+upJ9wz8U77LRFAX+Js8m4YV77rSJzQaproiujWp+iuGixrb5K7fiB45r4z6Ggr2bNKtwOTAAYz/QwfLtGjw==",
      "cpu": [
        "arm"
      ],
      "license": "Apache-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      },
      "optionalDependencies": {
        "@img/sharp-libvips-linux-arm": "1.3.5"
      }
    },
    "node_modules/@img/sharp-linux-arm64": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-linux-arm64/-/sharp-linux-arm64-0.35.6.tgz",
      "integrity": "sha512-XcdFuf3VFqBnbe6GzK2HJVrm4qxZFjvVt7MUO3+kIY2vVVt92/6RgnFlyYPr2jIMMYh2L0u3y6Cu51W+vlDeXg==",
      "cpu": [
        "arm64"
      ],
      "license": "Apache-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      },
      "optionalDependencies": {
        "@img/sharp-libvips-linux-arm64": "1.3.5"
      }
    },
    "node_modules/@img/sharp-linux-ppc64": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-linux-ppc64/-/sharp-linux-ppc64-0.35.6.tgz",
      "integrity": "sha512-kjOL3DyNNtMZp/yMMNjak5F0LrAB0tdkI23mq5vLBqKBbT/z4+Xm3BIt588j/1OIuj2/zT37B6HuuL65KLDUJQ==",
      "cpu": [
        "ppc64"
      ],
      "license": "Apache-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      },
      "optionalDependencies": {
        "@img/sharp-libvips-linux-ppc64": "1.3.5"
      }
    },
    "node_modules/@img/sharp-linux-riscv64": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-linux-riscv64/-/sharp-linux-riscv64-0.35.6.tgz",
      "integrity": "sha512-Py3xmzx9Kdfon125Y8mhUxty+8HT002EZvXpO/5ChlBUssL7/wTsdioqe90ssgcKUacBIY6XPWDCNy3ga3vO7g==",
      "cpu": [
        "riscv64"
      ],
      "license": "Apache-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      },
      "optionalDependencies": {
        "@img/sharp-libvips-linux-riscv64": "1.3.5"
      }
    },
    "node_modules/@img/sharp-linux-s390x": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-linux-s390x/-/sharp-linux-s390x-0.35.6.tgz",
      "integrity": "sha512-zaUowlVkx7BNhLh4FwTiR3rPK24BzgdS31V2FBdYZPVPqCjevlWj+UyoEvAjUEsaVAIBBWvJ3ykExLgMAIz/rQ==",
      "cpu": [
        "s390x"
      ],
      "license": "Apache-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      },
      "optionalDependencies": {
        "@img/sharp-libvips-linux-s390x": "1.3.5"
      }
    },
    "node_modules/@img/sharp-linux-x64": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-linux-x64/-/sharp-linux-x64-0.35.6.tgz",
      "integrity": "sha512-z3/TzV7HWy04uyYKJwZPoUIbiKeFhDZCfDbnSs8QidcXNT+EIWm5TqveYCRqcpN3prdZsG4rp58ImdPZXmeKQQ==",
      "cpu": [
        "x64"
      ],
      "license": "Apache-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      },
      "optionalDependencies": {
        "@img/sharp-libvips-linux-x64": "1.3.5"
      }
    },
    "node_modules/@img/sharp-linuxmusl-arm64": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-linuxmusl-arm64/-/sharp-linuxmusl-arm64-0.35.6.tgz",
      "integrity": "sha512-1Zm1Fls7MArY5PYUDb9NXjm12oKCmhMoT0gd2u+gIzzXURtEe00Z7iBOYmgHmeSOk2vnQt1mQ73wvnRoWLT5Ag==",
      "cpu": [
        "arm64"
      ],
      "license": "Apache-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      },
      "optionalDependencies": {
        "@img/sharp-libvips-linuxmusl-arm64": "1.3.5"
      }
    },
    "node_modules/@img/sharp-linuxmusl-x64": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-linuxmusl-x64/-/sharp-linuxmusl-x64-0.35.6.tgz",
      "integrity": "sha512-PW4giS1EckJ9xRssMaqByoapbipIlHqeisneFxzyMfe6DzWm7l0n7P/6pYXisNKVG0YCLpGi2O7SHlap0qn7Fg==",
      "cpu": [
        "x64"
      ],
      "license": "Apache-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      },
      "optionalDependencies": {
        "@img/sharp-libvips-linuxmusl-x64": "1.3.5"
      }
    },
    "node_modules/@img/sharp-wasm32": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-wasm32/-/sharp-wasm32-0.35.6.tgz",
      "integrity": "sha512-rHnklXQRJbyqcbSXK6mKSep9M9XM70xtiYQfwmlgzlWDgXutzvDXRL8Si2lYleuypW1VENqZoupsiKJEaS0kjg==",
      "license": "Apache-2.0 AND LGPL-3.0-or-later AND MIT",
      "optional": true,
      "dependencies": {
        "@emnapi/runtime": "^1.11.3"
      },
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-webcontainers-wasm32": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-webcontainers-wasm32/-/sharp-webcontainers-wasm32-0.35.6.tgz",
      "integrity": "sha512-N7Bw58M1wpNGLdW7i0PQ79Mrp9btFePJEee68kD1ucxBcMbEwbQHGrzClqDZ1S7eNDK5LuSqs661VwW9LilAlA==",
      "cpu": [
        "wasm32"
      ],
      "license": "Apache-2.0",
      "optional": true,
      "dependencies": {
        "@img/sharp-wasm32": "0.35.6"
      },
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-win32-arm64": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-win32-arm64/-/sharp-win32-arm64-0.35.6.tgz",
      "integrity": "sha512-KpzGhqW+gri4DQI2qWNSWFluXyX6Ads+9I+zAvfTzBJGPV77M8fx7pNSrt/U9LiYpgQwLFxINl0QpKckYD5h3A==",
      "cpu": [
        "arm64"
      ],
      "license": "Apache-2.0 AND LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-win32-ia32": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-win32-ia32/-/sharp-win32-ia32-0.35.6.tgz",
      "integrity": "sha512-c/6yly6sQDY0C4f95WJ798K6pkzVETMrxCoWeaZAS7G/GKdQAgJXZZ410KhTle0xsmVYn1APJgiuSERRIgX4FQ==",
      "cpu": [
        "ia32"
      ],
      "license": "Apache-2.0 AND LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": "^20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@img/sharp-win32-x64": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/@img/sharp-win32-x64/-/sharp-win32-x64-0.35.6.tgz",
      "integrity": "sha512-EUgDbmorr4LYwGXHxhioVad3HkCu3kFVuuDzIQqEKrk6XwOCxXEIgqQchMdZpzfb1rnWLa/jDlC2ZLU5hz6zNQ==",
      "cpu": [
        "x64"
      ],
      "license": "Apache-2.0 AND LGPL-3.0-or-later",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      }
    },
    "node_modules/@isaacs/nonrecursive-glob-match": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/@isaacs/nonrecursive-glob-match/-/nonrecursive-glob-match-1.1.0.tgz",
      "integrity": "sha512-GPm/Dbvk5RLmhRnxXIa7nTpK0xtl4E0wj0MslsuNiJ1FIROU+2+9lgUC/dgF7Ey4QCWhfEsgxilMRMCdHPfDfw==",
      "dev": true,
      "license": "BlueOak-1.0.0"
    },
    "node_modules/@jridgewell/sourcemap-codec": {
      "version": "1.6.0",
      "resolved": "https://registry.npmjs.org/@jridgewell/sourcemap-codec/-/sourcemap-codec-1.6.0.tgz",
      "integrity": "sha512-T7jf+5zgsZHwNJ4lvQ7/aezbyk0nNX+zJVWpmHA7VYsEx7a7qr5Rg5IbtJFqkgze5Y2sruq1RUY8Q837Od7iFw==",
      "license": "MIT"
    },
    "node_modules/@keyv/bigmap": {
      "version": "1.3.1",
      "resolved": "https://registry.npmjs.org/@keyv/bigmap/-/bigmap-1.3.1.tgz",
      "integrity": "sha512-WbzE9sdmQtKy8vrNPa9BRnwZh5UF4s1KTmSK0KUVLo3eff5BlQNNWDnFOouNpKfPKDnms9xynJjsMYjMaT/aFQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "hashery": "^1.4.0",
        "hookified": "^1.15.0"
      },
      "engines": {
        "node": ">= 18"
      },
      "peerDependencies": {
        "keyv": "^5.6.0"
      }
    },
    "node_modules/@keyv/serialize": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/@keyv/serialize/-/serialize-1.1.1.tgz",
      "integrity": "sha512-dXn3FZhPv0US+7dtJsIi2R+c7qWYiReoEh5zUntWCf4oSpMNib8FDhSoed6m3QyZdx5hK7iLFkYk3rNxwt8vTA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@napi-rs/wasm-runtime": {
      "version": "1.2.4",
      "resolved": "https://registry.npmjs.org/@napi-rs/wasm-runtime/-/wasm-runtime-1.2.4.tgz",
      "integrity": "sha512-AJxoUD2/15ESHbvpcyjU274nsAPLuOtPHCk0vKJM5pj//Fg/B1FXNWjPnXTT9PymCYYiHo4zPj0ZomXBKhoy7g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@tybys/wasm-util": "^0.10.3"
      },
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=23.5.0"
      },
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/Brooooooklyn"
      },
      "peerDependencies": {
        "@emnapi/core": "^1.7.1 || ^2.0.0-alpha.4",
        "@emnapi/runtime": "^1.7.1 || ^2.0.0-alpha.4"
      }
    },
    "node_modules/@oslojs/encoding": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/@oslojs/encoding/-/encoding-1.1.0.tgz",
      "integrity": "sha512-70wQhgYmndg4GCPxPPxPGevRKqTIJ2Nh4OkiMWmDAVYsTQ+Ta7Sq+rPevXyXGdzr30/qZBnyOalCszoMxlyldQ==",
      "license": "MIT"
    },
    "node_modules/@oxc-project/types": {
      "version": "0.160.0",
      "resolved": "https://registry.npmjs.org/@oxc-project/types/-/types-0.160.0.tgz",
      "integrity": "sha512-gw4k9syEmnckbOgw2A2FU1TBDdX9hfwV9jEn/uio65pguPzwWiXQS3OIJDMEhv9m06tj9XiEe6RoD0YA+LgreA==",
      "license": "MIT",
      "funding": {
        "url": "https://github.com/sponsors/oxc-project"
      }
    },
    "node_modules/@pkgr/core": {
      "version": "0.3.6",
      "resolved": "https://registry.npmjs.org/@pkgr/core/-/core-0.3.6.tgz",
      "integrity": "sha512-SEeaJLb3qBNF/OaXnaR1NmmBbFYk1zC0ZH/52fATcRPLFg/p791YrcyFFy44Bo9sLaGuSuLp5Q6axbb/O+v/RA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": "^14.18.0 || >=16.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/pkgr"
      }
    },
    "node_modules/@rolldown/binding-android-arm-eabi": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-android-arm-eabi/-/binding-android-arm-eabi-1.3.4.tgz",
      "integrity": "sha512-xCW8CkL/ualx/SbYqeG9iK87lJCZGDQ0soE+kaORJ0Bd+pHALyE4qK7BStmEAyYWLEzZ3/biSIpA6/7GDFvzIg==",
      "cpu": [
        "arm"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "android"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-android-arm64": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-android-arm64/-/binding-android-arm64-1.3.4.tgz",
      "integrity": "sha512-5lifIO+b/prcM9sx/bkPN4w6UEToEfQ3gjhx0+0neuL+dkYskI792CfAq03T51jc8JFcaYXs2hi3l8RjiH/VWQ==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "android"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-darwin-arm64": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-darwin-arm64/-/binding-darwin-arm64-1.3.4.tgz",
      "integrity": "sha512-RCgxTI4AJQxhVF//BI3ImQOsXTHrF4Eg+f99jBy8WoETA2kSEGFxpnrVmW0leQq/2aBR4R5AC6csmy3rc66e3Q==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-darwin-x64": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-darwin-x64/-/binding-darwin-x64-1.3.4.tgz",
      "integrity": "sha512-zNPJVVPUaDEj+L0lImoK3rFv2b+Z5gNijI6DWu/fcD3/1TfmRXKb9ZyxbSN+2AhlctqjbNzUvCsMa+EBhnEM4Q==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-freebsd-x64": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-freebsd-x64/-/binding-freebsd-x64-1.3.4.tgz",
      "integrity": "sha512-upP6g7ZIRy5by1RDQ/EphHIdJ5xK0eUD7sUgfZFWJ49s4XdbYsIvIlAPtrFpayR70Hhf9J22lb4Pm8/9FhrZmg==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "freebsd"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-arm-gnueabihf": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-arm-gnueabihf/-/binding-linux-arm-gnueabihf-1.3.4.tgz",
      "integrity": "sha512-SAX5C5+poMLCxu8dkPF6h5yst40rkzs+9Y3cbPn2OFSydmHjAEprrGi64zGgnYyPIVZfdGUFqJ2fJbfbnHI+mA==",
      "cpu": [
        "arm"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-arm64-gnu": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-arm64-gnu/-/binding-linux-arm64-gnu-1.3.4.tgz",
      "integrity": "sha512-nwHqdlRZS6GWBef3dG5/pMY6RNTBBUjj7s0Da+m6xsFpe7jx6IC46SLZcCu8f46JOfCovZmwnrz51EzGE+7Fyw==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-arm64-musl": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-arm64-musl/-/binding-linux-arm64-musl-1.3.4.tgz",
      "integrity": "sha512-Gr78X2ur/AgLCkmZgHffk/FerIX8S5zb/eII4bCcvJo0ANzeXhTShahdNbpnY6bpiszIAgIfiuKS9ziziWsamw==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-ppc64-gnu": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-ppc64-gnu/-/binding-linux-ppc64-gnu-1.3.4.tgz",
      "integrity": "sha512-o9Wcn8nWrsQasaBRYM4d//FwhlBsTJYWkPVlhlt6FwzpwEoovY4IopRZjk5Fq3+ntRuSDORJjF/nA8sFeF2q6w==",
      "cpu": [
        "ppc64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-s390x-gnu": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-s390x-gnu/-/binding-linux-s390x-gnu-1.3.4.tgz",
      "integrity": "sha512-UDWu4jkVcx2kiBKm3Ec//4lVCbeTWj8gmJ9SyLWCdLWtTlyq7fQVeVV/14nXvRtSLErvJ2+yA/Ux5taS31Y17Q==",
      "cpu": [
        "s390x"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-x64-gnu": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-x64-gnu/-/binding-linux-x64-gnu-1.3.4.tgz",
      "integrity": "sha512-W9mGtTa0w4fWh8RLMNPyaEhhcuqUfO07Q4I1bBc4PDMNg7gQSw0yPQNQ3D0qwbkXwxbyL4YrIzc8n6k1vuFExQ==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-x64-musl": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-x64-musl/-/binding-linux-x64-musl-1.3.4.tgz",
      "integrity": "sha512-8B+ofyQZ7/aCmkqnyMonPr5zKLqMVNczhRGFNtdIuItiwNn8iQWJawMq2E58r7bxD1XEbtRRsULY/eCWwZQ01Q==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-openharmony-arm64": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-openharmony-arm64/-/binding-openharmony-arm64-1.3.4.tgz",
      "integrity": "sha512-TlD0FSZaC7o2B4NCe9V5N11ugTnhzTM9ksj4sgRLvrKosDzjEkvlsTX3ehkw4ZlPv8AADimZZTvJGEa16pfXug==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "openharmony"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-wasm32-wasi": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-wasm32-wasi/-/binding-wasm32-wasi-1.3.4.tgz",
      "integrity": "sha512-jwO8P3o53ygo7b5061B7BeaJ1BGv3BKZ6jroFdw/01qWry7Z+qNBlDvulzbTle5s/A0Fc1FRgsTxrke9DvsSbA==",
      "cpu": [
        "wasm32"
      ],
      "license": "MIT",
      "optional": true,
      "dependencies": {
        "@oxc-project/types": "0.160.0"
      },
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=23.5.0"
      }
    },
    "node_modules/@rolldown/binding-win32-arm64-msvc": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-win32-arm64-msvc/-/binding-win32-arm64-msvc-1.3.4.tgz",
      "integrity": "sha512-8adGMrNtrdzi2WD1ozhYapER59gD8Q/DV6SCKJlyG2HqULPdeQUBvMa33lTsiEYwIqTZUaIU2MmvPp5f1wbtXA==",
      "cpu": [
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-win32-x64-msvc": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-win32-x64-msvc/-/binding-win32-x64-msvc-1.3.4.tgz",
      "integrity": "sha512-rIMjtESdXJCIoOiUTroQ1Y1rjVDZkuUVRUxs3APX2vNv175D7TDWvzdELiIhzGq9cUNUFat+co+PTmPHPqSREg==",
      "cpu": [
        "x64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/pluginutils": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/@rolldown/pluginutils/-/pluginutils-1.1.1.tgz",
      "integrity": "sha512-glFIJDvLNDtJhT9qrMFWLPbvS+skxgt4L0K8Ei2YtnhPysAJnsI7nyxSJxKj4ADeKX0OLjC4ntRkwpLOoS3rwA==",
      "license": "MIT"
    },
    "node_modules/@shikijs/core": {
      "version": "4.6.0",
      "resolved": "https://registry.npmjs.org/@shikijs/core/-/core-4.6.0.tgz",
      "integrity": "sha512-bfd4OKgvoyXYiYmMRuleA656P4V7M/Du9lcTl38Ngm6KszMj7bq4J1IGZwSYR4c95Tv5UQALtYNWUwaI9UT3xw==",
      "license": "MIT",
      "dependencies": {
        "@shikijs/primitive": "4.6.0",
        "@shikijs/types": "4.6.0",
        "@shikijs/vscode-textmate": "^10.1.0",
        "@types/hast": "^3.0.5",
        "hast-util-to-html": "^9.0.6"
      },
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/@shikijs/engine-javascript": {
      "version": "4.6.0",
      "resolved": "https://registry.npmjs.org/@shikijs/engine-javascript/-/engine-javascript-4.6.0.tgz",
      "integrity": "sha512-K0oqxFoL+kEMdz89mHLFO15Tsbv3kFZ6WR1cXZKMvLSc+oqaM00A6pyga1qSeXB22dP0tTiSApRcGBaKWsEccg==",
      "license": "MIT",
      "dependencies": {
        "@shikijs/types": "4.6.0",
        "@shikijs/vscode-textmate": "^10.1.0",
        "oniguruma-to-es": "^4.3.6"
      },
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/@shikijs/engine-oniguruma": {
      "version": "4.6.0",
      "resolved": "https://registry.npmjs.org/@shikijs/engine-oniguruma/-/engine-oniguruma-4.6.0.tgz",
      "integrity": "sha512-aggd6Q7SuJOXNnsUbfG2XesxBJKBMAw/PDTUo9PyRjMaaJJ2dNrI+q0C+25ARXAK9yLHAlwxc9oRT2u68YKZ7w==",
      "license": "MIT",
      "dependencies": {
        "@shikijs/types": "4.6.0",
        "@shikijs/vscode-textmate": "^10.1.0"
      },
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/@shikijs/langs": {
      "version": "4.6.0",
      "resolved": "https://registry.npmjs.org/@shikijs/langs/-/langs-4.6.0.tgz",
      "integrity": "sha512-1yMEX3oCVV54LUq/ovfpRkDQoYDkcvjSWFFa/YLUDMiSoRzMi2uxLJYbv41ahT8Lu9lFMaa7hecd3Q39trqUyg==",
      "license": "MIT",
      "dependencies": {
        "@shikijs/types": "4.6.0"
      },
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/@shikijs/primitive": {
      "version": "4.6.0",
      "resolved": "https://registry.npmjs.org/@shikijs/primitive/-/primitive-4.6.0.tgz",
      "integrity": "sha512-c54+TQEo9ToqgfL/AU8FpjnV09+GA9Oa7M5ROkkXteZfp5XzpAJGXjjvZQFQioJOwm/w/6Z3lIzQstAkl8coag==",
      "license": "MIT",
      "dependencies": {
        "@shikijs/types": "4.6.0",
        "@shikijs/vscode-textmate": "^10.1.0",
        "@types/hast": "^3.0.5"
      },
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/@shikijs/themes": {
      "version": "4.6.0",
      "resolved": "https://registry.npmjs.org/@shikijs/themes/-/themes-4.6.0.tgz",
      "integrity": "sha512-qHAVAs80RiGD+IRuH9G+JPDOEc9A/kHsng4EzCUCwB9bLzW6Z0y9WETh2YyCcADJBmfrIaJ1Jp7KBNP6FHkgtQ==",
      "license": "MIT",
      "dependencies": {
        "@shikijs/types": "4.6.0"
      },
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/@shikijs/types": {
      "version": "4.6.0",
      "resolved": "https://registry.npmjs.org/@shikijs/types/-/types-4.6.0.tgz",
      "integrity": "sha512-+ENG1adsKt/X7cRYw1Nl7BEpBmPOjmQ7bR/eGmHuMlT8gtOFf3KEi5l31DJYyAWhW6Y6bjP1plU7FmaxWGENFw==",
      "license": "MIT",
      "dependencies": {
        "@shikijs/vscode-textmate": "^10.1.0",
        "@types/hast": "^3.0.5"
      },
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/@shikijs/vscode-textmate": {
      "version": "10.1.0",
      "resolved": "https://registry.npmjs.org/@shikijs/vscode-textmate/-/vscode-textmate-10.1.0.tgz",
      "integrity": "sha512-cVBuhDQjBZaNMTwBquYfPydrUP+E3hE6oYGasx8h6ZrODIM7/r+gxLDXdd66oszbrggZHEntdE6j+5gYIVyMWQ==",
      "license": "MIT"
    },
    "node_modules/@tybys/wasm-util": {
      "version": "0.10.5",
      "resolved": "https://registry.npmjs.org/@tybys/wasm-util/-/wasm-util-0.10.5.tgz",
      "integrity": "sha512-dOGOPxlaNV+G046mZzN+9C0dAcQZeSKcXiVaM0TYy/LM4ttTmgSBDxYfovcYI8Em3+eAbiAYpvWLOv8+ZVRJKA==",
      "devOptional": true,
      "license": "MIT",
      "dependencies": {
        "tslib": "^2.4.0"
      }
    },
    "node_modules/@types/esrecurse": {
      "version": "4.3.1",
      "resolved": "https://registry.npmjs.org/@types/esrecurse/-/esrecurse-4.3.1.tgz",
      "integrity": "sha512-xJBAbDifo5hpffDBuHl0Y8ywswbiAp/Wi7Y/GtAgSlZyIABppyurxVueOPE8LUQOxdlgi6Zqce7uoEpqNTeiUw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@types/estree": {
      "version": "1.0.11",
      "resolved": "https://registry.npmjs.org/@types/estree/-/estree-1.0.11.tgz",
      "integrity": "sha512-YBdNe5JcjYR0sPhJW1QIeRCmI11YhYvaRuGCs9+WCeTTb+Yhb2BE2XMe5/wAqF10FK5g3+q1PDhQABfT7aX0gg==",
      "license": "MIT"
    },
    "node_modules/@types/estree-jsx": {
      "version": "1.0.5",
      "resolved": "https://registry.npmjs.org/@types/estree-jsx/-/estree-jsx-1.0.5.tgz",
      "integrity": "sha512-52CcUVNFyfb1A2ALocQw/Dd1BQFNmSdkuC3BkZ6iqhdMfQz7JWOFRuJFloOzjk+6WijU56m9oKXFAXc7o3Towg==",
      "license": "MIT",
      "dependencies": {
        "@types/estree": "*"
      }
    },
    "node_modules/@types/hast": {
      "version": "3.0.5",
      "resolved": "https://registry.npmjs.org/@types/hast/-/hast-3.0.5.tgz",
      "integrity": "sha512-rp/ezSWaD1m44dPKICGhiskI13nVr7qTloFwDa/IYkhhf5nzwP+zIQcIJh3WIFSBOy/H1PzB40jPjMDksN4F+g==",
      "license": "MIT",
      "dependencies": {
        "@types/unist": "*"
      }
    },
    "node_modules/@types/json-schema": {
      "version": "7.0.15",
      "resolved": "https://registry.npmjs.org/@types/json-schema/-/json-schema-7.0.15.tgz",
      "integrity": "sha512-5+fP8P8MFNC+AyZCDxrB2pkZFPGzqQWUzpSeuuVLvm8VMcorNYavBqoFcxK8bQz4Qsbn4oUEEem4wDLfcysGHA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@types/mdast": {
      "version": "4.0.4",
      "resolved": "https://registry.npmjs.org/@types/mdast/-/mdast-4.0.4.tgz",
      "integrity": "sha512-kGaNbPh1k7AFzgpud/gMdvIm5xuECykRR+JnWKQno9TAXVa6WIVCGTPvYGekIDL4uwCZQSYbUxNBSb1aUo79oA==",
      "license": "MIT",
      "dependencies": {
        "@types/unist": "*"
      }
    },
    "node_modules/@types/nlcst": {
      "version": "2.0.3",
      "resolved": "https://registry.npmjs.org/@types/nlcst/-/nlcst-2.0.3.tgz",
      "integrity": "sha512-vSYNSDe6Ix3q+6Z7ri9lyWqgGhJTmzRjZRqyq15N0Z/1/UnVsno9G/N40NBijoYx2seFDIl0+B2mgAb9mezUCA==",
      "license": "MIT",
      "dependencies": {
        "@types/unist": "*"
      }
    },
    "node_modules/@types/unist": {
      "version": "3.0.3",
      "resolved": "https://registry.npmjs.org/@types/unist/-/unist-3.0.3.tgz",
      "integrity": "sha512-ko/gIFJRv177XgZsZcBwnqJN5x/Gien8qNOn0D5bQU/zAzVf9Zt3BlcUiLqhV9y4ARk0GbT3tnUiPNgnTXzc/Q==",
      "license": "MIT"
    },
    "node_modules/@typescript-eslint/parser": {
      "version": "8.74.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/parser/-/parser-8.74.0.tgz",
      "integrity": "sha512-ecr8AYdig7avVkxaHdQvxHnIJ/mOyliO4Gv/uWF8q69vBew/z3sexqBwHUZX5Vql+Ns0w4sH6gBLkICGbOvJkA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@typescript-eslint/scope-manager": "8.74.0",
        "@typescript-eslint/types": "8.74.0",
        "@typescript-eslint/typescript-estree": "8.74.0",
        "@typescript-eslint/visitor-keys": "8.74.0",
        "debug": "^4.4.3"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      },
      "peerDependencies": {
        "eslint": "^8.57.0 || ^9.0.0 || ^10.0.0",
        "typescript": ">=4.8.4 <6.1.0"
      }
    },
    "node_modules/@typescript-eslint/project-service": {
      "version": "8.74.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/project-service/-/project-service-8.74.0.tgz",
      "integrity": "sha512-z/mymuE+JlEeSFIv3Mo70EvgG1Zz74Hl0IDfExfXutARAP834bt+MppTD7mVAwmZO0GdxdOAi0jbTam749eH6g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@typescript-eslint/tsconfig-utils": "^8.74.0",
        "@typescript-eslint/types": "^8.74.0",
        "debug": "^4.4.3"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      },
      "peerDependencies": {
        "typescript": ">=4.8.4 <6.1.0"
      }
    },
    "node_modules/@typescript-eslint/scope-manager": {
      "version": "8.74.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/scope-manager/-/scope-manager-8.74.0.tgz",
      "integrity": "sha512-kpOdpu4CpWN5U38ox3f727DwWRBtUAVhyUJtqTBYe5gf2wYoxac7PgKP14txrxN7ICVtcjlLdzjqfRgpSnDKvQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@typescript-eslint/types": "8.74.0",
        "@typescript-eslint/visitor-keys": "8.74.0"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      }
    },
    "node_modules/@typescript-eslint/tsconfig-utils": {
      "version": "8.74.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/tsconfig-utils/-/tsconfig-utils-8.74.0.tgz",
      "integrity": "sha512-p07wAuaS6BjCYgOSXKJi4YhvTnAf7fiG37e9THcpnYaQEt2QiTTYZWKwUFNgeRiywiMudazhzgddAirZ0GgHtQ==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      },
      "peerDependencies": {
        "typescript": ">=4.8.4 <6.1.0"
      }
    },
    "node_modules/@typescript-eslint/types": {
      "version": "8.74.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/types/-/types-8.74.0.tgz",
      "integrity": "sha512-MpnMrJCVNpP1iVL8NiHkQZgQqIMBH5ewDGUPBh1pqQXwFtMFjsl1M03QcYPXmv6stCKEiF0PN7CGbU1ZbXFzEA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      }
    },
    "node_modules/@typescript-eslint/typescript-estree": {
      "version": "8.74.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/typescript-estree/-/typescript-estree-8.74.0.tgz",
      "integrity": "sha512-wL348k6l92DNG+kPP5rVpKwNBoz7a3xRZy3TPKc1uymQttd7u7gcMv3eENmcuh4CjC4mO3FTM0DYstFXMyDLuw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@typescript-eslint/project-service": "8.74.0",
        "@typescript-eslint/tsconfig-utils": "8.74.0",
        "@typescript-eslint/types": "8.74.0",
        "@typescript-eslint/visitor-keys": "8.74.0",
        "debug": "^4.4.3",
        "minimatch": "^11.0.1",
        "semver": "^7.7.3",
        "tinyglobby": "^0.2.15",
        "ts-api-utils": "^2.5.0"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      },
      "peerDependencies": {
        "@typescript/native": "npm:typescript@>=7.1.0-dev.20261009.1 || >=7.1.0-beta <7.1.0-dev",
        "typescript": ">=4.8.4 <6.1.0"
      },
      "peerDependenciesMeta": {
        "@typescript/native": {
          "optional": true
        }
      }
    },
    "node_modules/@typescript-eslint/visitor-keys": {
      "version": "8.74.0",
      "resolved": "https://registry.npmjs.org/@typescript-eslint/visitor-keys/-/visitor-keys-8.74.0.tgz",
      "integrity": "sha512-XSZmOtMUbWCBIM+2BK134FyMFxmll1mW2mPLk/PSwYQYzGIPMgJAqL929U4qXVizLv7Xq5b7r41/o7Ombuwk0g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@typescript-eslint/types": "8.74.0",
        "eslint-visitor-keys": "^5.0.0"
      },
      "engines": {
        "node": "^18.18.0 || ^20.9.0 || >=21.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/typescript-eslint"
      }
    },
    "node_modules/@ungap/structured-clone": {
      "version": "1.4.0",
      "resolved": "https://registry.npmjs.org/@ungap/structured-clone/-/structured-clone-1.4.0.tgz",
      "integrity": "sha512-1mEZtMKPM09vDmQt5y7YvmN2+DFTP7Tg0EWXdic8/C6VRnpb33e4ghisCIE3WZjsE2N8mf+QV1Zqh7ZFYLWInQ==",
      "license": "ISC"
    },
    "node_modules/@volar/kit": {
      "version": "2.4.32",
      "resolved": "https://registry.npmjs.org/@volar/kit/-/kit-2.4.32.tgz",
      "integrity": "sha512-Vb/8QZSLmEXo4yn07mfcKkMFznMjLrjhOp2miDccBccCSfCmIpdwWCET2daSGLEPVHzp0Mwlb3Y3jgRSM6eO8A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@volar/language-service": "2.4.32",
        "@volar/typescript": "2.4.32",
        "typesafe-path": "^0.2.2",
        "vscode-languageserver-textdocument": "^1.0.11",
        "vscode-uri": "^3.0.8"
      },
      "peerDependencies": {
        "typescript": "<7"
      }
    },
    "node_modules/@volar/language-core": {
      "version": "2.4.32",
      "resolved": "https://registry.npmjs.org/@volar/language-core/-/language-core-2.4.32.tgz",
      "integrity": "sha512-Jsd5/I3vFwAEYCdlITJXPgWF5ZRDhRqGkgs27itCp9lE5ZBA4YaE+Q9w9gM8YUJhJUXR9jygXhhcWQ525fwuaw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@volar/source-map": "2.4.32"
      }
    },
    "node_modules/@volar/language-server": {
      "version": "2.4.32",
      "resolved": "https://registry.npmjs.org/@volar/language-server/-/language-server-2.4.32.tgz",
      "integrity": "sha512-pFmhlLq7H9dQo2nqsORAKUHyaUKB+AHIj+cXm+R6sppOU25NhzS7JFlJX/Tx9jWgU2cmi05kPmoBiY9x5MpVig==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@volar/language-core": "2.4.32",
        "@volar/language-service": "2.4.32",
        "@volar/typescript": "2.4.32",
        "path-browserify": "^1.0.1",
        "request-light": "^0.7.0",
        "vscode-languageserver": "^9.0.1",
        "vscode-languageserver-protocol": "^3.17.5",
        "vscode-languageserver-textdocument": "^1.0.11",
        "vscode-uri": "^3.0.8"
      },
      "peerDependencies": {
        "typescript": "<7"
      },
      "peerDependenciesMeta": {
        "typescript": {
          "optional": true
        }
      }
    },
    "node_modules/@volar/language-service": {
      "version": "2.4.32",
      "resolved": "https://registry.npmjs.org/@volar/language-service/-/language-service-2.4.32.tgz",
      "integrity": "sha512-8rHrkFj+/WX0jE+hecqYafnso2WXO0DADnoi3+GrNb6vN10k7le4GDnLJSG1JYm8VZTEhnFJBlao2CTCyLj6MQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@volar/language-core": "2.4.32",
        "vscode-languageserver-protocol": "^3.17.5",
        "vscode-languageserver-textdocument": "^1.0.11",
        "vscode-uri": "^3.0.8"
      },
      "peerDependencies": {
        "typescript": "<7"
      },
      "peerDependenciesMeta": {
        "typescript": {
          "optional": true
        }
      }
    },
    "node_modules/@volar/source-map": {
      "version": "2.4.32",
      "resolved": "https://registry.npmjs.org/@volar/source-map/-/source-map-2.4.32.tgz",
      "integrity": "sha512-RtDBL6WaJZC2k2H1ivuaqlaya+7jJ3XYU7xM4gjlD6gy0CyjmSUyyjllBCrOD9KdRPxKyVE9yeL6m9dZLKPY+A==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@volar/typescript": {
      "version": "2.4.32",
      "resolved": "https://registry.npmjs.org/@volar/typescript/-/typescript-2.4.32.tgz",
      "integrity": "sha512-8VpCMsGqLoI0Gr5YsrkKP0cmbq5pRQLtaGIxmMZammrMKvs/DPtvFWjhimkS7RpynhKMY1aV2fgLftA5nHBvqQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@volar/language-core": "2.4.32",
        "@volar/language-service": "2.4.32",
        "path-browserify": "^1.0.1",
        "vscode-uri": "^3.0.8"
      },
      "peerDependencies": {
        "typescript": "<7"
      },
      "peerDependenciesMeta": {
        "typescript": {
          "optional": true
        }
      }
    },
    "node_modules/@vscode/emmet-helper": {
      "version": "2.11.0",
      "resolved": "https://registry.npmjs.org/@vscode/emmet-helper/-/emmet-helper-2.11.0.tgz",
      "integrity": "sha512-QLxjQR3imPZPQltfbWRnHU6JecWTF1QSWhx3GAKQpslx7y3Dp6sIIXhKjiUJ/BR9FX8PVthjr9PD6pNwOJfAzw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "emmet": "^2.4.3",
        "jsonc-parser": "^2.3.0",
        "vscode-languageserver-textdocument": "^1.0.1",
        "vscode-languageserver-types": "^3.15.1",
        "vscode-uri": "^3.0.8"
      }
    },
    "node_modules/@vscode/l10n": {
      "version": "0.0.18",
      "resolved": "https://registry.npmjs.org/@vscode/l10n/-/l10n-0.0.18.tgz",
      "integrity": "sha512-KYSIHVmslkaCDyw013pphY+d7x1qV8IZupYfeIfzNA+nsaWHbn5uPuQRvdRFsa9zFzGeudPuoGoZ1Op4jrJXIQ==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/acorn": {
      "version": "8.19.0",
      "resolved": "https://registry.npmjs.org/acorn/-/acorn-8.19.0.tgz",
      "integrity": "sha512-oJlA3XiRm7Cyk6qFD2Jn8ak9B7jSy0qy00ADO3+8dpT0LSjFihQYv4C02LFCSYJV3Q37xYwwRy5m+IpIiUzqWw==",
      "dev": true,
      "license": "MIT",
      "bin": {
        "acorn": "bin/acorn"
      },
      "engines": {
        "node": ">=0.4.0"
      }
    },
    "node_modules/acorn-jsx": {
      "version": "5.3.2",
      "resolved": "https://registry.npmjs.org/acorn-jsx/-/acorn-jsx-5.3.2.tgz",
      "integrity": "sha512-rq9s+JNhf0IChjtDXxllJ7g41oZk5SlXtp0LHwyA5cejwn7vKmKp4pPri6YEePv2PU65sAsegbXtIinmDFDXgQ==",
      "dev": true,
      "license": "MIT",
      "peerDependencies": {
        "acorn": "^6.0.0 || ^7.0.0 || ^8.0.0"
      }
    },
    "node_modules/ajv": {
      "version": "6.15.0",
      "resolved": "https://registry.npmjs.org/ajv/-/ajv-6.15.0.tgz",
      "integrity": "sha512-fgFx7Hfoq60ytK2c7DhnF8jIvzYgOMxfugjLOSMHjLIPgenqa7S7oaagATUq99mV6IYvN2tRmC0wnTYX6iPbMw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "fast-deep-equal": "^3.1.1",
        "fast-json-stable-stringify": "^2.0.0",
        "json-schema-traverse": "^0.4.1",
        "uri-js": "^4.2.2"
      },
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/epoberezkin"
      }
    },
    "node_modules/am-i-vibing": {
      "version": "0.5.0",
      "resolved": "https://registry.npmjs.org/am-i-vibing/-/am-i-vibing-0.5.0.tgz",
      "integrity": "sha512-KLcsDhqf1XRrJmJr+9I/C0EX2K+sGrAGZFgkmd84c8TJO9zJBu+/kFInjazu1KfJWFhWDKdRWkpBzEs7s35DVA==",
      "license": "MIT",
      "dependencies": {
        "process-ancestry": "^0.1.0"
      },
      "bin": {
        "am-i-vibing": "dist/cli.mjs"
      }
    },
    "node_modules/ansi-regex": {
      "version": "6.6.0",
      "resolved": "https://registry.npmjs.org/ansi-regex/-/ansi-regex-6.6.0.tgz",
      "integrity": "sha512-XZ5apbzreCbXSKwPjJstu8R0zOi247w3XYwWxtwBXgpZrCyc1Ka7p9/xY0A9/diMewmHbEKz+FIraWaEWjlN5g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/chalk/ansi-regex?sponsor=1"
      }
    },
    "node_modules/ansi-styles": {
      "version": "6.2.3",
      "resolved": "https://registry.npmjs.org/ansi-styles/-/ansi-styles-6.2.3.tgz",
      "integrity": "sha512-4Dj6M28JB+oAH8kFkTLUo+a2jwOFkuqb3yucU0CANcRRUbxS0cP0nZYCGjcc3BNXwRIsUVmDGgzawme7zvJHvg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/chalk/ansi-styles?sponsor=1"
      }
    },
    "node_modules/anymatch": {
      "version": "3.1.3",
      "resolved": "https://registry.npmjs.org/anymatch/-/anymatch-3.1.3.tgz",
      "integrity": "sha512-KMReFUr0B4t+D+OBkjR3KYqvocp2XaSzO55UcB6mgQMd3KbcE+mWTyvVV7D/zsdEbNnV6acZUutkiHQXvTr1Rw==",
      "license": "ISC",
      "dependencies": {
        "normalize-path": "^3.0.0",
        "picomatch": "^2.0.4"
      },
      "engines": {
        "node": ">= 8"
      }
    },
    "node_modules/anymatch/node_modules/picomatch": {
      "version": "2.3.2",
      "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-2.3.2.tgz",
      "integrity": "sha512-V7+vQEJ06Z+c5tSye8S+nHUfI51xoXIXjHQ99cQtKUkQqqO1kO/KCJUfZXuB47h/YBlDhah2H3hdUGXn8ie0oA==",
      "license": "MIT",
      "engines": {
        "node": ">=8.6"
      },
      "funding": {
        "url": "https://github.com/sponsors/jonschlinkert"
      }
    },
    "node_modules/aria-query": {
      "version": "5.3.2",
      "resolved": "https://registry.npmjs.org/aria-query/-/aria-query-5.3.2.tgz",
      "integrity": "sha512-COROpnaoap1E2F000S62r6A60uHZnmlvomhfyT2DlTcrY1OrBKn2UhH7qn5wTC9zMvD0AY7csdPSNwKP+7WiQw==",
      "license": "Apache-2.0",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/astro": {
      "version": "7.4.14",
      "resolved": "https://registry.npmjs.org/astro/-/astro-7.4.14.tgz",
      "integrity": "sha512-sMmTJj1MqMUTp0XgV0Hiz9K1KQoS5nEzMNYNtUV23fMdExW0a10P1Z+Or8hm+znnEwcivHO5iuH1LwH6Gp+txg==",
      "license": "MIT",
      "dependencies": {
        "@astrojs/compiler-rs": "^0.5.3",
        "@astrojs/internal-helpers": "^0.13.3",
        "@astrojs/markdown-satteri": "^0.4.10",
        "@astrojs/runtime": "^0.1.3",
        "@astrojs/telemetry": "^3.4.2",
        "@astrojs/vite-plugin-astro": "^0.1.4",
        "@capsizecss/unpack": "^4.0.1",
        "@clack/prompts": "^1.9.0",
        "@oslojs/encoding": "^1.1.0",
        "am-i-vibing": "^0.5.0",
        "aria-query": "^5.3.2",
        "axobject-query": "^4.1.0",
        "ci-info": "^4.5.0",
        "cookie": "^2.0.2",
        "devalue": "^6.0.4",
        "diff": "^9.0.0",
        "dset": "^3.1.4",
        "es-module-lexer": "^3.0.5",
        "flattie": "^1.1.1",
        "fontace": "~0.4.1",
        "get-tsconfig": "5.0.0-beta.6",
        "github-slugger": "^2.0.0",
        "html-escaper": "3.0.3",
        "http-cache-semantics": "^4.3.0",
        "jsonc-parser": "^3.3.1",
        "magic-string": "^1.4.5",
        "magicast": "^0.5.5",
        "mri": "^1.2.0",
        "mrmime": "^2.0.1",
        "neotraverse": "^1.0.2",
        "obug": "^3.0.0",
        "p-limit": "^7.3.3",
        "p-queue": "^10.0.0",
        "package-manager-detector": "^1.9.0",
        "piccolore": "^0.1.3",
        "picomatch": "^4.0.7",
        "rolldown": "~1.3.4",
        "shiki": "^4.6.0",
        "smol-toml": "^1.9.1",
        "svgo": "^4.1.0",
        "tinyclip": "^1.0.3",
        "tinyexec": "^1.4.0",
        "tinyglobby": "^0.2.17",
        "tinyps": "^0.5.2",
        "ultrahtml": "^1.7.0",
        "unifont": "^1.0.3",
        "unstorage": "^1.17.6",
        "verkit": "^0.5.0",
        "vite": "^8.4.0",
        "vitefu": "^1.1.4",
        "xxhash-wasm": "^1.1.0",
        "zod": "^4.6.7"
      },
      "bin": {
        "astro": "bin/astro.mjs"
      },
      "engines": {
        "node": ">=22.23.4",
        "npm": ">=9.6.5",
        "pnpm": ">=7.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/astrodotbuild"
      },
      "optionalDependencies": {
        "sharp": "^0.35.4"
      },
      "peerDependencies": {
        "@astrojs/markdown-remark": "^7.3.0"
      },
      "peerDependenciesMeta": {
        "@astrojs/markdown-remark": {
          "optional": true
        }
      }
    },
    "node_modules/astro-eslint-parser": {
      "version": "3.2.0",
      "resolved": "https://registry.npmjs.org/astro-eslint-parser/-/astro-eslint-parser-3.2.0.tgz",
      "integrity": "sha512-WavQUarfgwSbpCq4xsdcIBdX5KArfI2d6DD8EIloJIMthnB1508iNpx4C77EhUyMd03LpEt8HAPzwF/cG0V39g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@astrojs/compiler-rs": "^0.4.0 || ^0.5.0",
        "@typescript-eslint/scope-manager": "^8.61.0",
        "@typescript-eslint/types": "^8.61.0",
        "debug": "^4.4.3",
        "eslint-scope": "^9.1.2",
        "eslint-visitor-keys": "^5.0.1",
        "espree": "^11.2.0",
        "semver": "^7.8.4",
        "tinyglobby": "^0.2.17"
      },
      "engines": {
        "node": "^22.22.3 || ^24.16.0 || >=26.3.0"
      },
      "funding": {
        "url": "https://github.com/sponsors/ota-meshi"
      }
    },
    "node_modules/astro/node_modules/jsonc-parser": {
      "version": "3.3.1",
      "resolved": "https://registry.npmjs.org/jsonc-parser/-/jsonc-parser-3.3.1.tgz",
      "integrity": "sha512-HUgH65KyejrUFPvHFPbqOY0rsFip3Bo5wb4ngvdi1EpCYWUQDC5V+Y7mZws+DLkr4M//zQJoanu1SP+87Dv1oQ==",
      "license": "MIT"
    },
    "node_modules/axobject-query": {
      "version": "4.1.0",
      "resolved": "https://registry.npmjs.org/axobject-query/-/axobject-query-4.1.0.tgz",
      "integrity": "sha512-qIj0G9wZbMGNLjLmg1PT6v2mE9AH2zlnADJD/2tC6E00hgmhUOfEB6greHPAfLRSufHqROIUTkw6E+M3lH0PTQ==",
      "license": "Apache-2.0",
      "engines": {
        "node": ">= 0.4"
      }
    },
    "node_modules/bail": {
      "version": "2.0.2",
      "resolved": "https://registry.npmjs.org/bail/-/bail-2.0.2.tgz",
      "integrity": "sha512-0xO6mYd7JB2YesxDKplafRpsiOzPt9V02ddPCLbY1xYGPOX24NTyN50qnUxgCPcSoYMhKpAuBTjQoRZCAkUDRw==",
      "license": "MIT",
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    },
    "node_modules/balanced-match": {
      "version": "4.0.4",
      "resolved": "https://registry.npmjs.org/balanced-match/-/balanced-match-4.0.4.tgz",
      "integrity": "sha512-BLrgEcRTwX2o6gGxGOCNyMvGSp35YofuYzw9h1IMTRmKqttAZZVU67bdb9Pr2vUHA8+j3i2tJfjO6C6+4myGTA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": "18 || 20 || >=22"
      }
    },
    "node_modules/boolbase": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/boolbase/-/boolbase-1.0.0.tgz",
      "integrity": "sha512-JZOSA7Mo9sNGB8+UjSgzdLtokWAky1zbztM3WRLCbZ70/3cTANmQmOdR7y2g+J0e2WXywy1yS468tY+IruqEww==",
      "license": "ISC"
    },
    "node_modules/brace-expansion": {
      "version": "5.1.2",
      "resolved": "https://registry.npmjs.org/brace-expansion/-/brace-expansion-5.1.2.tgz",
      "integrity": "sha512-ELhY3JEerIBbhgW+rh0/8glkZAaMqn1x3BAvp3yTULSEGozMK/5PT6WTdBgsdvJqwwmv7MAQNOydfYbvK1Vgfw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "balanced-match": "^4.0.2"
      },
      "engines": {
        "node": "20 || >=22"
      }
    },
    "node_modules/cacheable": {
      "version": "2.5.0",
      "resolved": "https://registry.npmjs.org/cacheable/-/cacheable-2.5.0.tgz",
      "integrity": "sha512-60cyAOytib/OzBw1JNSoSV/boK1AtHryDIjvVBk7XbN4ugfkM3+Sry7fEjNgPMGgOjuaZPAp8ruZ0Cxafwyq9g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@cacheable/memory": "^2.2.0",
        "@cacheable/utils": "^2.5.0",
        "hookified": "^1.15.0",
        "keyv": "^5.6.0",
        "qified": "^0.10.1"
      }
    },
    "node_modules/ccount": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/ccount/-/ccount-2.0.1.tgz",
      "integrity": "sha512-eyrF0jiFpY+3drT6383f1qhkbGsLSifNAjA61IUjZjmLCWjItY6LB9ft9YhoDgwfmclB2zhu51Lc7+95b8NRAg==",
      "license": "MIT",
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    },
    "node_modules/character-entities-html4": {
      "version": "2.1.0",
      "resolved": "https://registry.npmjs.org/character-entities-html4/-/character-entities-html4-2.1.0.tgz",
      "integrity": "sha512-1v7fgQRj6hnSwFpq1Eu0ynr/CDEw0rXo2B61qXrLNdHZmPKgb7fqS1a2JwF0rISo9q77jDI8VMEHoApn8qDoZA==",
      "license": "MIT",
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    },
    "node_modules/character-entities-legacy": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/character-entities-legacy/-/character-entities-legacy-3.0.0.tgz",
      "integrity": "sha512-RpPp0asT/6ufRm//AJVwpViZbGM/MkjQFxJccQRHmISF/22NBtsHqAWmL+/pmkPWoIUJdWyeVleTl1wydHATVQ==",
      "license": "MIT",
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    },
    "node_modules/chokidar": {
      "version": "5.0.0",
      "resolved": "https://registry.npmjs.org/chokidar/-/chokidar-5.0.0.tgz",
      "integrity": "sha512-TQMmc3w+5AxjpL8iIiwebF73dRDF4fBIieAqGn9RGCWaEVwQ6Fb2cGe31Yns0RRIzii5goJ1Y7xbMwo1TxMplw==",
      "license": "MIT",
      "dependencies": {
        "readdirp": "^5.0.0"
      },
      "engines": {
        "node": ">= 20.19.0"
      },
      "funding": {
        "url": "https://paulmillr.com/funding/"
      }
    },
    "node_modules/ci-info": {
      "version": "4.5.0",
      "resolved": "https://registry.npmjs.org/ci-info/-/ci-info-4.5.0.tgz",
      "integrity": "sha512-d1uM8k5UZEyPza1n/MG3ko8nKupKN0KJpFsipgPcgaCCvV+IqIfJ+NzTjetlLM+UcXZx3+cLrNr76+eAO7G1Mw==",
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/sibiraj-s"
        }
      ],
      "license": "MIT",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/cliui": {
      "version": "9.0.1",
      "resolved": "https://registry.npmjs.org/cliui/-/cliui-9.0.1.tgz",
      "integrity": "sha512-k7ndgKhwoQveBL+/1tqGJYNz097I7WOvwbmmU2AR5+magtbjPWQTS1C5vzGkBC8Ym8UWRzfKUzUUqFLypY4Q+w==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "string-width": "^7.2.0",
        "strip-ansi": "^7.1.0",
        "wrap-ansi": "^9.0.0"
      },
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/clsx": {
      "version": "2.1.1",
      "resolved": "https://registry.npmjs.org/clsx/-/clsx-2.1.1.tgz",
      "integrity": "sha512-eYm0QWBtUrBWZWG0d386OGAw16Z995PiOVo2B7bjWSbHedGl5e0ZWaq65kOGgUSNesEIDkB9ISbTg/JK9dhCZA==",
      "license": "MIT",
      "engines": {
        "node": ">=6"
      }
    },
    "node_modules/comma-separated-tokens": {
      "version": "2.0.3",
      "resolved": "https://registry.npmjs.org/comma-separated-tokens/-/comma-separated-tokens-2.0.3.tgz",
      "integrity": "sha512-Fu4hJdvzeylCfQPp9SGWidpzrMs7tTrlu6Vb8XGaRGck8QSNZJJp538Wrb60Lax4fPwR64ViY468OIUTbRlGZg==",
      "license": "MIT",
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    },
    "node_modules/commander": {
      "version": "11.1.0",
      "resolved": "https://registry.npmjs.org/commander/-/commander-11.1.0.tgz",
      "integrity": "sha512-yPVavfyCcRhmorC7rWlkHn15b4wDVgVmBA7kV4QVBsF7kv/9TKJAbAXVTxvTnwP8HHKjRCJDClKbciiYS7p0DQ==",
      "license": "MIT",
      "engines": {
        "node": ">=16"
      }
    },
    "node_modules/common-ancestor-path": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/common-ancestor-path/-/common-ancestor-path-2.0.0.tgz",
      "integrity": "sha512-dnN3ibLeoRf2HNC+OlCiNc5d2zxbLJXOtiZUudNFSXZrNSydxcCsSpRzXwfu7BBWCIfHPw+xTayeBvJCP/D8Ng==",
      "license": "BlueOak-1.0.0",
      "engines": {
        "node": ">= 18"
      }
    },
    "node_modules/cookie": {
      "version": "2.0.2",
      "resolved": "https://registry.npmjs.org/cookie/-/cookie-2.0.2.tgz",
      "integrity": "sha512-SL0cVuEdETEp7pN0FuZb01toc3vnODEfVUCooxG1SJN0yIirh7JMb9X9bvfCFf0vzzbT68RdbKDHYTiWy7a7iw==",
      "license": "MIT",
      "engines": {
        "node": ">=22"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/express"
      }
    },
    "node_modules/cookie-es": {
      "version": "1.2.3",
      "resolved": "https://registry.npmjs.org/cookie-es/-/cookie-es-1.2.3.tgz",
      "integrity": "sha512-lXVyvUvrNXblMqzIRrxHb57UUVmqsSWlxqt3XIjCkUP0wDAf6uicO6KMbEgYrMNtEvWgWHwe42CKxPu9MYAnWw==",
      "license": "MIT"
    },
    "node_modules/cross-spawn": {
      "version": "7.1.2",
      "resolved": "https://registry.npmjs.org/cross-spawn/-/cross-spawn-7.1.2.tgz",
      "integrity": "sha512-8BPK2r+sKWC8sDinRwLwrFMq2lXTBBwzYYEB9LiCznfMurOi4FOvQflq3XOLGG+HPdMSVpe+k/s96+AtDEOgPg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "path-key": "^3.1.0",
        "shebang-command": "^2.0.0",
        "which": "^2.0.1"
      },
      "engines": {
        "node": ">= 8"
      }
    },
    "node_modules/crossws": {
      "version": "0.3.5",
      "resolved": "https://registry.npmjs.org/crossws/-/crossws-0.3.5.tgz",
      "integrity": "sha512-ojKiDvcmByhwa8YYqbQI/hg7MEU0NC03+pSdEq4ZUnZR9xXpwk7E43SMNGkn+JxJGPFtNvQ48+vV2p+P1ml5PA==",
      "license": "MIT",
      "dependencies": {
        "uncrypto": "^0.1.3"
      }
    },
    "node_modules/css-select": {
      "version": "6.0.0",
      "resolved": "https://registry.npmjs.org/css-select/-/css-select-6.0.0.tgz",
      "integrity": "sha512-rZZVSLle8v0+EY8QAkDWrKhpgt6SA5OtHsgBnsj6ZaLb5dmDVOWUDtQitd9ydxxvEjhewNudS6eTVU7uOyzvXw==",
      "license": "BSD-2-Clause",
      "dependencies": {
        "boolbase": "^1.0.0",
        "css-what": "^7.0.0",
        "domhandler": "^5.0.3",
        "domutils": "^3.2.2",
        "nth-check": "^2.1.1"
      },
      "funding": {
        "url": "https://github.com/sponsors/fb55"
      }
    },
    "node_modules/css-tree": {
      "version": "3.2.1",
      "resolved": "https://registry.npmjs.org/css-tree/-/css-tree-3.2.1.tgz",
      "integrity": "sha512-X7sjQzceUhu1u7Y/ylrRZFU2FS6LRiFVp6rKLPg23y3x3c3DOKAwuXGDp+PAGjh6CSnCjYeAul8pcT8bAl+lSA==",
      "license": "MIT",
      "dependencies": {
        "mdn-data": "2.27.1",
        "source-map-js": "^1.2.1"
      },
      "engines": {
        "node": "^10 || ^12.20.0 || ^14.13.0 || >=15.0.0"
      }
    },
    "node_modules/css-what": {
      "version": "7.0.0",
      "resolved": "https://registry.npmjs.org/css-what/-/css-what-7.0.0.tgz",
      "integrity": "sha512-wD5oz5xibMOPHzy13CyGmogB3phdvcDaB5t0W/Nr5Z2O/agcB8YwOz6e2Lsp10pNDzBoDO9nVa3RGs/2BttpHQ==",
      "license": "BSD-2-Clause",
      "engines": {
        "node": ">= 6"
      },
      "funding": {
        "url": "https://github.com/sponsors/fb55"
      }
    },
    "node_modules/csso": {
      "version": "5.0.5",
      "resolved": "https://registry.npmjs.org/csso/-/csso-5.0.5.tgz",
      "integrity": "sha512-0LrrStPOdJj+SPCCrGhzryycLjwcgUSHBtxNA8aIDxf0GLsRh1cKYhB00Gd1lDOS4yGH69+SNn13+TWbVHETFQ==",
      "license": "MIT",
      "dependencies": {
        "css-tree": "~2.2.0"
      },
      "engines": {
        "node": "^10 || ^12.20.0 || ^14.13.0 || >=15.0.0",
        "npm": ">=7.0.0"
      }
    },
    "node_modules/csso/node_modules/css-tree": {
      "version": "2.2.1",
      "resolved": "https://registry.npmjs.org/css-tree/-/css-tree-2.2.1.tgz",
      "integrity": "sha512-OA0mILzGc1kCOCSJerOeqDxDQ4HOh+G8NbOJFOTgOCzpw7fCBubk0fEyxp8AgOL/jvLgYA/uV0cMbe43ElF1JA==",
      "license": "MIT",
      "dependencies": {
        "mdn-data": "2.0.28",
        "source-map-js": "^1.0.1"
      },
      "engines": {
        "node": "^10 || ^12.20.0 || ^14.13.0 || >=15.0.0",
        "npm": ">=7.0.0"
      }
    },
    "node_modules/csso/node_modules/mdn-data": {
      "version": "2.0.28",
      "resolved": "https://registry.npmjs.org/mdn-data/-/mdn-data-2.0.28.tgz",
      "integrity": "sha512-aylIc7Z9y4yzHYAJNuESG3hfhC+0Ibp/MAMiaOZgNv4pmEdFyfZhhhny4MNiAfWdBQ1RQ2mfDWmM1x8SvGyp8g==",
      "license": "CC0-1.0"
    },
    "node_modules/debug": {
      "version": "4.4.3",
      "resolved": "https://registry.npmjs.org/debug/-/debug-4.4.3.tgz",
      "integrity": "sha512-RGwwWnwQvkVfavKVt22FGLw+xYSdzARwm0ru6DhTVA3umU5hZc28V3kO4stgYryrTlLpuvgI9GiijltAjNbcqA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ms": "^2.1.3"
      },
      "engines": {
        "node": ">=6.0"
      },
      "peerDependenciesMeta": {
        "supports-color": {
          "optional": true
        }
      }
    },
    "node_modules/deep-is": {
      "version": "0.1.4",
      "resolved": "https://registry.npmjs.org/deep-is/-/deep-is-0.1.4.tgz",
      "integrity": "sha512-oIPzksmTg4/MriiaYGO+okXDT7ztn/w3Eptv/+gSIdMdKsJo0u4CfYNFJPy+4SKMuCqGw2wxnA+URMg3t8a/bQ==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/defu": {
      "version": "6.1.7",
      "resolved": "https://registry.npmjs.org/defu/-/defu-6.1.7.tgz",
      "integrity": "sha512-7z22QmUWiQ/2d0KkdYmANbRUVABpZ9SNYyH5vx6PZ+nE5bcC0l7uFvEfHlyld/HcGBFTL536ClDt3DEcSlEJAQ==",
      "license": "MIT"
    },
    "node_modules/dequal": {
      "version": "2.0.3",
      "resolved": "https://registry.npmjs.org/dequal/-/dequal-2.0.3.tgz",
      "integrity": "sha512-0je+qPKHEMohvfRTCEo3CrPG6cAzAYgmzKyxRiYSSDkS6eGJdyVJm7WaYA5ECaAD9wLB2T4EEeymA5aFVcYXCA==",
      "license": "MIT",
      "engines": {
        "node": ">=6"
      }
    },
    "node_modules/destr": {
      "version": "2.0.5",
      "resolved": "https://registry.npmjs.org/destr/-/destr-2.0.5.tgz",
      "integrity": "sha512-ugFTXCtDZunbzasqBxrK93Ik/DRYsO6S/fedkWEMKqt04xZ4csmnmwGDBAb07QWNaGMAmnTIemsYZCksjATwsA==",
      "license": "MIT"
    },
    "node_modules/detect-libc": {
      "version": "2.1.2",
      "resolved": "https://registry.npmjs.org/detect-libc/-/detect-libc-2.1.2.tgz",
      "integrity": "sha512-Btj2BOOO83o3WyH59e8MgXsxEQVcarkUOpEYrubB0urwnN10yQ364rsiByU11nZlqWYZm05i/of7io4mzihBtQ==",
      "license": "Apache-2.0",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/devalue": {
      "version": "6.0.4",
      "resolved": "https://registry.npmjs.org/devalue/-/devalue-6.0.4.tgz",
      "integrity": "sha512-8L3d5HaKt6/wnWKRtwmJu7qrLM6YiGb6mxktIFfgjQzQzIAR5vAZdHioZv/252Pp4SN/xu47oxe7RlwoZzWTTA==",
      "license": "MIT",
      "engines": {
        "node": ">=18"
      }
    },
    "node_modules/devlop": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/devlop/-/devlop-1.1.0.tgz",
      "integrity": "sha512-RWmIqhcFf1lRYBvNmr7qTNuyCt/7/ns2jbpp1+PalgE/rDQcBT0fioSMUpJ93irlUhC5hrg4cYqe6U+0ImW0rA==",
      "license": "MIT",
      "dependencies": {
        "dequal": "^2.0.0"
      },
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    },
    "node_modules/diff": {
      "version": "9.0.0",
      "resolved": "https://registry.npmjs.org/diff/-/diff-9.0.0.tgz",
      "integrity": "sha512-svtcdpS8CgJyqAjEQIXdb3OjhFVVYjzGAPO8WGCmRbrml64SPw/jJD4GoE98aR7r25A0XcgrK3F02yw9R/vhQw==",
      "license": "BSD-3-Clause",
      "engines": {
        "node": ">=0.3.1"
      }
    },
    "node_modules/dom-serializer": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/dom-serializer/-/dom-serializer-2.0.0.tgz",
      "integrity": "sha512-wIkAryiqt/nV5EQKqQpo3SToSOV9J0DnbJqwK7Wv/Trc92zIAYZ4FlMu+JPFW1DfGFt81ZTCGgDEabffXeLyJg==",
      "license": "MIT",
      "dependencies": {
        "domelementtype": "^2.3.0",
        "domhandler": "^5.0.2",
        "entities": "^4.2.0"
      },
      "funding": {
        "url": "https://github.com/cheeriojs/dom-serializer?sponsor=1"
      }
    },
    "node_modules/dom-serializer/node_modules/entities": {
      "version": "4.5.0",
      "resolved": "https://registry.npmjs.org/entities/-/entities-4.5.0.tgz",
      "integrity": "sha512-V0hjH4dGPh9Ao5p0MoRY6BVqtwCjhz6vI5LT8AJ55H+4g9/4vbHx1I54fS0XuclLhDHArPQCiMjDxjaL8fPxhw==",
      "license": "BSD-2-Clause",
      "engines": {
        "node": ">=0.12"
      },
      "funding": {
        "url": "https://github.com/fb55/entities?sponsor=1"
      }
    },
    "node_modules/domelementtype": {
      "version": "2.3.0",
      "resolved": "https://registry.npmjs.org/domelementtype/-/domelementtype-2.3.0.tgz",
      "integrity": "sha512-OLETBj6w0OsagBwdXnPdN0cnMfF9opN69co+7ZrbfPGrdpPVNBUj02spi6B1N7wChLQiPn4CSH/zJvXw56gmHw==",
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/fb55"
        }
      ],
      "license": "BSD-2-Clause"
    },
    "node_modules/domhandler": {
      "version": "5.0.3",
      "resolved": "https://registry.npmjs.org/domhandler/-/domhandler-5.0.3.tgz",
      "integrity": "sha512-cgwlv/1iFQiFnU96XXgROh8xTeetsnJiDsTc7TYCLFd9+/WNkIqPTxiM/8pSd8VIrhXGTf1Ny1q1hquVqDJB5w==",
      "license": "BSD-2-Clause",
      "dependencies": {
        "domelementtype": "^2.3.0"
      },
      "engines": {
        "node": ">= 4"
      },
      "funding": {
        "url": "https://github.com/fb55/domhandler?sponsor=1"
      }
    },
    "node_modules/domutils": {
      "version": "3.2.2",
      "resolved": "https://registry.npmjs.org/domutils/-/domutils-3.2.2.tgz",
      "integrity": "sha512-6kZKyUajlDuqlHKVX1w7gyslj9MPIXzIFiz/rGu35uC1wMi+kMhQwGhl4lt9unC9Vb9INnY9Z3/ZA3+FhASLaw==",
      "license": "BSD-2-Clause",
      "dependencies": {
        "dom-serializer": "^2.0.0",
        "domelementtype": "^2.3.0",
        "domhandler": "^5.0.3"
      },
      "funding": {
        "url": "https://github.com/fb55/domutils?sponsor=1"
      }
    },
    "node_modules/dset": {
      "version": "3.1.4",
      "resolved": "https://registry.npmjs.org/dset/-/dset-3.1.4.tgz",
      "integrity": "sha512-2QF/g9/zTaPDc3BjNcVTGoBbXBgYfMTTceLaYcFJ/W9kggFUkhxD/hMEeuLKbugyef9SqAx8cpgwlIP/jinUTA==",
      "license": "MIT",
      "engines": {
        "node": ">=4"
      }
    },
    "node_modules/emmet": {
      "version": "2.4.11",
      "resolved": "https://registry.npmjs.org/emmet/-/emmet-2.4.11.tgz",
      "integrity": "sha512-23QPJB3moh/U9sT4rQzGgeyyGIrcM+GH5uVYg2C6wZIxAIJq7Ng3QLT79tl8FUwDXhyq9SusfknOrofAKqvgyQ==",
      "dev": true,
      "license": "MIT",
      "workspaces": [
        "./packages/scanner",
        "./packages/abbreviation",
        "./packages/css-abbreviation",
        "./"
      ],
      "dependencies": {
        "@emmetio/abbreviation": "^2.3.3",
        "@emmetio/css-abbreviation": "^2.1.8"
      }
    },
    "node_modules/emoji-regex": {
      "version": "10.6.0",
      "resolved": "https://registry.npmjs.org/emoji-regex/-/emoji-regex-10.6.0.tgz",
      "integrity": "sha512-toUI84YS5YmxW219erniWD0CIVOo46xGKColeNQRgOzDorgBi1v4D71/OFzgD9GO2UGKIv1C3Sp8DAn0+j5w7A==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/es-module-lexer": {
      "version": "3.0.5",
      "resolved": "https://registry.npmjs.org/es-module-lexer/-/es-module-lexer-3.0.5.tgz",
      "integrity": "sha512-RNq2lKJw53c7z9QRHeiKeA6Ez0oikOqiBGdmxQhKDxEiOX1g5QJR4IoFVwicn8uCZcRWNrXC3NZaJihgK7aEbg==",
      "license": "MIT"
    },
    "node_modules/escalade": {
      "version": "3.2.0",
      "resolved": "https://registry.npmjs.org/escalade/-/escalade-3.2.0.tgz",
      "integrity": "sha512-WUj2qlxaQtO4g6Pq5c29GTcWGDyd8itL8zTlipgECz3JesAiiOKotd8JU6otB3PACgG6xkJUyVhboMS+bje/jA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=6"
      }
    },
    "node_modules/escape-string-regexp": {
      "version": "4.0.0",
      "resolved": "https://registry.npmjs.org/escape-string-regexp/-/escape-string-regexp-4.0.0.tgz",
      "integrity": "sha512-TtpcNJ3XAzx3Gq8sWRzJaVajRs0uVxA2YAkdb1jm2YkPz4G6egUFAyA3n5vtEIZefPk5Wa4UXbKuS5fKkJWdgA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/eslint": {
      "version": "10.16.0",
      "resolved": "https://registry.npmjs.org/eslint/-/eslint-10.16.0.tgz",
      "integrity": "sha512-Xu3PRLG/wCaZWZ20gkExUcNqL2mWWsXTR+Lln3Sof4Y9WuA678fH9hrlQ8B6UNwbTnsKdDdBYOd2jxtycXVTGQ==",
      "dev": true,
      "license": "MIT",
      "workspaces": [
        "packages/*"
      ],
      "dependencies": {
        "@eslint-community/eslint-utils": "^4.8.0",
        "@eslint-community/regexpp": "^4.12.2",
        "@eslint/config-array": "^0.23.7",
        "@eslint/config-helpers": "^0.7.0",
        "@eslint/core": "^1.2.1",
        "@eslint/plugin-kit": "^0.7.3",
        "@humanfs/node": "^0.16.8",
        "@humanwhocodes/module-importer": "^1.0.1",
        "@humanwhocodes/retry": "^0.4.2",
        "@types/estree": "^1.0.6",
        "ajv": "^6.14.0",
        "cross-spawn": "^7.0.6",
        "debug": "^4.3.2",
        "escape-string-regexp": "^4.0.0",
        "eslint-scope": "^9.1.2",
        "eslint-visitor-keys": "^5.0.1",
        "espree": "^11.2.0",
        "esquery": "^1.7.0",
        "esutils": "^2.0.2",
        "fast-deep-equal": "^3.1.3",
        "file-entry-cache": "11.1.5 || >11.1.6 <12",
        "find-up": "^5.0.0",
        "glob-parent": "^6.0.2",
        "ignore": "^5.2.0",
        "imurmurhash": "^0.1.4",
        "is-glob": "^4.0.0",
        "json-stable-stringify-without-jsonify": "^1.0.1",
        "minimatch": "^11.0.5",
        "natural-compare": "^1.4.0",
        "optionator": "^0.9.3"
      },
      "bin": {
        "eslint": "bin/eslint.js"
      },
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=24"
      },
      "funding": {
        "url": "https://eslint.org/donate"
      },
      "peerDependencies": {
        "jiti": "*"
      },
      "peerDependenciesMeta": {
        "jiti": {
          "optional": true
        }
      }
    },
    "node_modules/eslint-plugin-astro": {
      "version": "3.2.3",
      "resolved": "https://registry.npmjs.org/eslint-plugin-astro/-/eslint-plugin-astro-3.2.3.tgz",
      "integrity": "sha512-EFbhFGlJ5zKnw+Pt1o3WZPKBKHj0p3ugOFXzY0MfiyxLahy8ITeZ8wyfOwL8UBrE0MtVZkO5jMe0eeCaVQtDEg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@eslint-community/eslint-utils": "^4.5.1",
        "@jridgewell/sourcemap-codec": "^1.5.0",
        "@typescript-eslint/types": "^8.61.0",
        "astro-eslint-parser": "^3.0.0",
        "espree": "^11.0.0",
        "globals": "^17.0.0",
        "postcss": "^8.5.3",
        "postcss-selector-parser": "^7.1.0",
        "synckit": "^0.12.0"
      },
      "engines": {
        "node": "^22.22.3 || ^24.16.0 || >=26.3.0"
      },
      "funding": {
        "url": "https://github.com/sponsors/ota-meshi"
      },
      "peerDependencies": {
        "@typescript-eslint/parser": ">=8.61.0",
        "eslint": ">=10.0.0",
        "eslint-plugin-jsx-a11y": ">=6.10.2",
        "eslint-plugin-jsx-a11y-x": ">=0.2.0",
        "typescript-eslint": ">=8.61.0"
      },
      "peerDependenciesMeta": {
        "@typescript-eslint/parser": {
          "optional": true
        },
        "eslint-plugin-jsx-a11y": {
          "optional": true
        },
        "eslint-plugin-jsx-a11y-x": {
          "optional": true
        },
        "typescript-eslint": {
          "optional": true
        }
      }
    },
    "node_modules/eslint-scope": {
      "version": "9.1.2",
      "resolved": "https://registry.npmjs.org/eslint-scope/-/eslint-scope-9.1.2.tgz",
      "integrity": "sha512-xS90H51cKw0jltxmvmHy2Iai1LIqrfbw57b79w/J7MfvDfkIkFZ+kj6zC3BjtUwh150HsSSdxXZcsuv72miDFQ==",
      "dev": true,
      "license": "BSD-2-Clause",
      "dependencies": {
        "@types/esrecurse": "^4.3.1",
        "@types/estree": "^1.0.8",
        "esrecurse": "^4.3.0",
        "estraverse": "^5.2.0"
      },
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=24"
      },
      "funding": {
        "url": "https://opencollective.com/eslint"
      }
    },
    "node_modules/eslint-visitor-keys": {
      "version": "5.0.1",
      "resolved": "https://registry.npmjs.org/eslint-visitor-keys/-/eslint-visitor-keys-5.0.1.tgz",
      "integrity": "sha512-tD40eHxA35h0PEIZNeIjkHoDR4YjjJp34biM0mDvplBe//mB+IHCqHDGV7pxF+7MklTvighcCPPZC7ynWyjdTA==",
      "dev": true,
      "license": "Apache-2.0",
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=24"
      },
      "funding": {
        "url": "https://opencollective.com/eslint"
      }
    },
    "node_modules/espree": {
      "version": "11.2.0",
      "resolved": "https://registry.npmjs.org/espree/-/espree-11.2.0.tgz",
      "integrity": "sha512-7p3DrVEIopW1B1avAGLuCSh1jubc01H2JHc8B4qqGblmg5gI9yumBgACjWo4JlIc04ufug4xJ3SQI8HkS/Rgzw==",
      "dev": true,
      "license": "BSD-2-Clause",
      "dependencies": {
        "acorn": "^8.16.0",
        "acorn-jsx": "^5.3.2",
        "eslint-visitor-keys": "^5.0.1"
      },
      "engines": {
        "node": "^20.19.0 || ^22.13.0 || >=24"
      },
      "funding": {
        "url": "https://opencollective.com/eslint"
      }
    },
    "node_modules/esquery": {
      "version": "1.7.0",
      "resolved": "https://registry.npmjs.org/esquery/-/esquery-1.7.0.tgz",
      "integrity": "sha512-Ap6G0WQwcU/LHsvLwON1fAQX9Zp0A2Y6Y/cJBl9r/JbW90Zyg4/zbG6zzKa2OTALELarYHmKu0GhpM5EO+7T0g==",
      "dev": true,
      "license": "BSD-3-Clause",
      "dependencies": {
        "estraverse": "^5.1.0"
      },
      "engines": {
        "node": ">=0.10"
      }
    },
    "node_modules/esrecurse": {
      "version": "4.3.0",
      "resolved": "https://registry.npmjs.org/esrecurse/-/esrecurse-4.3.0.tgz",
      "integrity": "sha512-KmfKL3b6G+RXvP8N1vr3Tq1kL/oCFgn2NYXEtqP8/L3pKapUA4G8cFVaoF3SU323CD4XypR/ffioHmkti6/Tag==",
      "dev": true,
      "license": "BSD-2-Clause",
      "dependencies": {
        "estraverse": "^5.2.0"
      },
      "engines": {
        "node": ">=4.0"
      }
    },
    "node_modules/estraverse": {
      "version": "5.3.0",
      "resolved": "https://registry.npmjs.org/estraverse/-/estraverse-5.3.0.tgz",
      "integrity": "sha512-MMdARuVEQziNTeJD8DgMqmhwR11BRQ/cBP+pLtYdSTnf3MIO8fFeiINEbX36ZdNlfU/7A9f3gUw49B3oQsvwBA==",
      "dev": true,
      "license": "BSD-2-Clause",
      "engines": {
        "node": ">=4.0"
      }
    },
    "node_modules/esutils": {
      "version": "2.0.3",
      "resolved": "https://registry.npmjs.org/esutils/-/esutils-2.0.3.tgz",
      "integrity": "sha512-kVscqXk4OCp68SZ0dkgEKVi6/8ij300KBWTJq32P/dYeWTSwK41WyTxalN1eRmA5Z9UU/LX9D7FWSmV9SAYx6g==",
      "dev": true,
      "license": "BSD-2-Clause",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/extend": {
      "version": "3.0.2",
      "resolved": "https://registry.npmjs.org/extend/-/extend-3.0.2.tgz",
      "integrity": "sha512-fjquC59cD7CyW6urNXK0FBufkZcoiGG80wTuPujX590cB5Ttln20E2UB4S/WARVqhXffZl2LNgS+gQdPIIim/g==",
      "license": "MIT"
    },
    "node_modules/fast-deep-equal": {
      "version": "3.1.3",
      "resolved": "https://registry.npmjs.org/fast-deep-equal/-/fast-deep-equal-3.1.3.tgz",
      "integrity": "sha512-f3qQ9oQy9j2AhBe/H9VC91wLmKBCCU/gDOnKNAYG5hswO7BLKj09Hc5HYNz9cGI++xlpDCIgDaitVs03ATR84Q==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/fast-json-stable-stringify": {
      "version": "2.1.0",
      "resolved": "https://registry.npmjs.org/fast-json-stable-stringify/-/fast-json-stable-stringify-2.1.0.tgz",
      "integrity": "sha512-lhd/wF+Lk98HZoTCtlVraHtfh5XYijIjalXck7saUtuanSDyLMxnHhSXEDJqHxD7msR8D0uCmqlkwjCV8xvwHw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/fast-levenshtein": {
      "version": "2.0.6",
      "resolved": "https://registry.npmjs.org/fast-levenshtein/-/fast-levenshtein-2.0.6.tgz",
      "integrity": "sha512-DCXu6Ifhqcks7TZKY3Hxp3y6qphY5SJZmrWMDrKcERSOXWQdMhU9Ig/PYrzyw/ul9jOIyh0N4M0tbC5hodg8dw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/fast-string-truncated-width": {
      "version": "3.0.3",
      "resolved": "https://registry.npmjs.org/fast-string-truncated-width/-/fast-string-truncated-width-3.0.3.tgz",
      "integrity": "sha512-0jjjIEL6+0jag3l2XWWizO64/aZVtpiGE3t0Zgqxv0DPuxiMjvB3M24fCyhZUO4KomJQPj3LTSUnDP3GpdwC0g==",
      "license": "MIT"
    },
    "node_modules/fast-string-width": {
      "version": "3.0.2",
      "resolved": "https://registry.npmjs.org/fast-string-width/-/fast-string-width-3.0.2.tgz",
      "integrity": "sha512-gX8LrtNEI5hq8DVUfRQMbr5lpaS4nMIWV+7XEbXk2b8kiQIizgnlr12B4dA3ZEx3308ze0O4Q1R+cHts8kyUJg==",
      "license": "MIT",
      "dependencies": {
        "fast-string-truncated-width": "^3.0.2"
      }
    },
    "node_modules/fast-uri": {
      "version": "3.1.9",
      "resolved": "https://registry.npmjs.org/fast-uri/-/fast-uri-3.1.9.tgz",
      "integrity": "sha512-hS/0Wt3Ya043oKXs0sIxrMpKQITXhMLIrVAKKXi4gozGC9v7YRWVnXIZzjNPTO02M9BdxLCWqK1yRXgNziVyJQ==",
      "dev": true,
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/fastify"
        },
        {
          "type": "opencollective",
          "url": "https://opencollective.com/fastify"
        }
      ],
      "license": "BSD-3-Clause"
    },
    "node_modules/fast-wrap-ansi": {
      "version": "0.2.4",
      "resolved": "https://registry.npmjs.org/fast-wrap-ansi/-/fast-wrap-ansi-0.2.4.tgz",
      "integrity": "sha512-JOeD2reFcbgF7Qz7OXH6wZ+BQUGGJYvMBjYl6wGJHhAe2sLahOawXXMYdoV37pGZnjp/RY5d5XFijOgO20CWMw==",
      "license": "MIT",
      "dependencies": {
        "fast-string-width": "^3.0.2"
      }
    },
    "node_modules/fdir": {
      "version": "6.5.0",
      "resolved": "https://registry.npmjs.org/fdir/-/fdir-6.5.0.tgz",
      "integrity": "sha512-tIbYtZbucOs0BRGqPJkshJUYdL+SDH7dVM8gjy+ERp3WAUjLEFJE+02kanyHtwjWOnwrKYBiwAmM0p4kLJAnXg==",
      "license": "MIT",
      "engines": {
        "node": ">=12.0.0"
      },
      "peerDependencies": {
        "picomatch": "^3 || ^4"
      },
      "peerDependenciesMeta": {
        "picomatch": {
          "optional": true
        }
      }
    },
    "node_modules/file-entry-cache": {
      "version": "11.1.5",
      "resolved": "https://registry.npmjs.org/file-entry-cache/-/file-entry-cache-11.1.5.tgz",
      "integrity": "sha512-+PFTHITI08JIGhnNpGNI8T8inUpgZfk3GNEqfT9R2zZV2iFXg3CvqzSl/uEhs7TSGujYRELEANyDvS8Fj7+S7Q==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "flat-cache": "^6.1.23"
      }
    },
    "node_modules/find-up": {
      "version": "5.0.0",
      "resolved": "https://registry.npmjs.org/find-up/-/find-up-5.0.0.tgz",
      "integrity": "sha512-78/PXT1wlLLDgTzDs7sjq9hzz0vXD+zn+7wypEe4fXQxCmdmqfGsEPQxmiCSQI3ajFV91bVSsvNtrJRiW6nGng==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "locate-path": "^6.0.0",
        "path-exists": "^4.0.0"
      },
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/flat-cache": {
      "version": "6.1.23",
      "resolved": "https://registry.npmjs.org/flat-cache/-/flat-cache-6.1.23.tgz",
      "integrity": "sha512-f++BY9pTk+983xK1FLzlLpmM0i0z+jHmx3QESGkURMXujQZz1k5wzwX6hjnQ8goaD0B+sYnDK1yZ6MTyZfUaqA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "cacheable": "^2.5.0",
        "flatted": "^3.4.2",
        "hookified": "^1.15.0"
      }
    },
    "node_modules/flatted": {
      "version": "3.6.1",
      "resolved": "https://registry.npmjs.org/flatted/-/flatted-3.6.1.tgz",
      "integrity": "sha512-y+dSAAo8rcx1/R6Z3XbZkNN2bou7nx+EhemVqSpklBZdLCxJbtCG4WnuGXrDanpFht8umbN0+4BLlf8wtDoLhg==",
      "dev": true,
      "license": "ISC"
    },
    "node_modules/flattie": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/flattie/-/flattie-1.1.1.tgz",
      "integrity": "sha512-9UbaD6XdAL97+k/n+N7JwX46K/M6Zc6KcFYskrYL8wbBV/Uyk0CTAMY0VT+qiK5PM7AIc9aTWYtq65U7T+aCNQ==",
      "license": "MIT",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/fnv1a-64": {
      "version": "0.1.2",
      "resolved": "https://registry.npmjs.org/fnv1a-64/-/fnv1a-64-0.1.2.tgz",
      "integrity": "sha512-mJbcILTPybAR1jdOwt/lVv8N2cffeJFFP+gVbSAwLEx1ujXH27RpPd8Rokec/KX9c76UYIB6Co+H4lQzxPnJfA==",
      "license": "MIT"
    },
    "node_modules/fontace": {
      "version": "0.4.1",
      "resolved": "https://registry.npmjs.org/fontace/-/fontace-0.4.1.tgz",
      "integrity": "sha512-lDMvbAzSnHmbYMTEld5qdtvNH2/pWpICOqpean9IgC7vUbUJc3k+k5Dokp85CegamqQpFbXf0rAVkbzpyTA8aw==",
      "license": "MIT",
      "dependencies": {
        "fontkitten": "^1.0.2"
      }
    },
    "node_modules/fontkitten": {
      "version": "1.0.3",
      "resolved": "https://registry.npmjs.org/fontkitten/-/fontkitten-1.0.3.tgz",
      "integrity": "sha512-Wp1zXWPVUPBmfoa3Cqc9ctaKuzKAV6uLstRqlR56kSjplf5uAce+qeyYym7F+PHbGTk+tCEdkCW6RD7DX/gBZw==",
      "license": "MIT",
      "dependencies": {
        "tiny-inflate": "^1.0.3"
      },
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/fsevents": {
      "version": "2.3.3",
      "resolved": "https://registry.npmjs.org/fsevents/-/fsevents-2.3.3.tgz",
      "integrity": "sha512-5xoDfX+fL7faATnagmWPpbFtwh/R77WmMMqqHGS65C3vvB0YHrgF+B1YmZ3441tMj5n63k0212XNoJwzlhffQw==",
      "hasInstallScript": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": "^8.16.0 || ^10.6.0 || >=11.0.0"
      }
    },
    "node_modules/get-caller-file": {
      "version": "2.0.5",
      "resolved": "https://registry.npmjs.org/get-caller-file/-/get-caller-file-2.0.5.tgz",
      "integrity": "sha512-DyFP3BM/3YHTQOCUL/w0OZHR0lpKeGrxotcHWcqNEdnltqFwXVfhEBQ94eIo34AfQpo0rGki4cyIiftY06h2Fg==",
      "dev": true,
      "license": "ISC",
      "engines": {
        "node": "6.* || 8.* || >= 10.*"
      }
    },
    "node_modules/get-east-asian-width": {
      "version": "1.7.0",
      "resolved": "https://registry.npmjs.org/get-east-asian-width/-/get-east-asian-width-1.7.0.tgz",
      "integrity": "sha512-XjH1AECxf0giL2V1aU8vKyRR2ppRUb5c0EvT7zuJTokQ74bNo52zOtghqdWIqrhUD79fo3x0WfKZdOqxF6LG1Q==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=18"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/get-tsconfig": {
      "version": "5.0.0-beta.6",
      "resolved": "https://registry.npmjs.org/get-tsconfig/-/get-tsconfig-5.0.0-beta.6.tgz",
      "integrity": "sha512-X6fBC0pmImC70gvX2zm56go9hx0MyoGVdG0tUCkg/D+Xnh5TJsOZ7iDbOdI3PvmtrDxnu1YdDufpK2QJX1Meqw==",
      "license": "MIT",
      "dependencies": {
        "resolve-pkg-maps": "^1.0.0"
      },
      "engines": {
        "node": ">=20.20.0"
      },
      "funding": {
        "url": "https://github.com/privatenumber/get-tsconfig?sponsor=1"
      }
    },
    "node_modules/github-slugger": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/github-slugger/-/github-slugger-2.0.0.tgz",
      "integrity": "sha512-IaOQ9puYtjrkq7Y0Ygl9KDZnrf/aiUJYUpVf89y8kyaxbRG7Y1SrX/jaumrv81vc61+kiMempujsM3Yw7w5qcw==",
      "license": "ISC"
    },
    "node_modules/glob-parent": {
      "version": "6.0.2",
      "resolved": "https://registry.npmjs.org/glob-parent/-/glob-parent-6.0.2.tgz",
      "integrity": "sha512-XxwI8EOhVQgWp6iDL+3b0r86f4d6AX6zSU55HfB4ydCEuXLXc5FcYeOu+nnGftS4TEju/11rt4KJPTMgbfmv4A==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "is-glob": "^4.0.3"
      },
      "engines": {
        "node": ">=10.13.0"
      }
    },
    "node_modules/globals": {
      "version": "17.15.0",
      "resolved": "https://registry.npmjs.org/globals/-/globals-17.15.0.tgz",
      "integrity": "sha512-OyBOdPnzu9B2lFpums9/4wcyNHx4haAxY2X5PgO9LqCvXJgKYMMr/1y4TU7om/vTy4eYqRsVes1ZTJEJYKap8Q==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=18"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/h3": {
      "version": "1.15.11",
      "resolved": "https://registry.npmjs.org/h3/-/h3-1.15.11.tgz",
      "integrity": "sha512-L3THSe2MPeBwgIZVSH5zLdBBU90TOxarvhK9d04IDY2AmVS8j2Jz2LIWtwsGOU3lu2I5jCN7FNvVfY2+XyF+mg==",
      "license": "MIT",
      "dependencies": {
        "cookie-es": "^1.2.3",
        "crossws": "^0.3.5",
        "defu": "^6.1.6",
        "destr": "^2.0.5",
        "iron-webcrypto": "^1.2.1",
        "node-mock-http": "^1.0.4",
        "radix3": "^1.1.2",
        "ufo": "^1.6.3",
        "uncrypto": "^0.1.3"
      }
    },
    "node_modules/hashery": {
      "version": "1.5.1",
      "resolved": "https://registry.npmjs.org/hashery/-/hashery-1.5.1.tgz",
      "integrity": "sha512-iZyKG96/JwPz1N55vj2Ie2vXbhu440zfUfJvSwEqEbeLluk7NnapfGqa7LH0mOsnDxTF85Mx8/dyR6HfqcbmbQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "hookified": "^1.15.0"
      },
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/hast-util-to-html": {
      "version": "9.0.7",
      "resolved": "https://registry.npmjs.org/hast-util-to-html/-/hast-util-to-html-9.0.7.tgz",
      "integrity": "sha512-HYNDA3qdnzUPitY/LcQm1nWs8z0cWFNH1Nz09jdI/tXifAqF7h3+jrLl4S/b9Mi4VSjn0Dsn54ctuTV6zhBthA==",
      "license": "MIT",
      "dependencies": {
        "@types/hast": "^3.0.0",
        "@types/unist": "^3.0.0",
        "ccount": "^2.0.0",
        "comma-separated-tokens": "^2.0.0",
        "hast-util-whitespace": "^3.0.0",
        "html-void-elements": "^3.0.0",
        "mdast-util-to-hast": "^13.0.0",
        "property-information": "^7.0.0",
        "space-separated-tokens": "^2.0.0",
        "stringify-entities": "^4.0.0",
        "zwitch": "^2.0.4"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/hast-util-whitespace": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/hast-util-whitespace/-/hast-util-whitespace-3.0.0.tgz",
      "integrity": "sha512-88JUN06ipLwsnv+dVn+OIYOvAuvBMy/Qoi6O7mQHxdPXpjy+Cd6xRkWwux7DKO+4sYILtLBRIKgsdpS2gQc7qw==",
      "license": "MIT",
      "dependencies": {
        "@types/hast": "^3.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/hookified": {
      "version": "1.15.1",
      "resolved": "https://registry.npmjs.org/hookified/-/hookified-1.15.1.tgz",
      "integrity": "sha512-MvG/clsADq1GPM2KGo2nyfaWVyn9naPiXrqIe4jYjXNZQt238kWyOGrsyc/DmRAQ+Re6yeo6yX/yoNCG5KAEVg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/html-escaper": {
      "version": "3.0.3",
      "resolved": "https://registry.npmjs.org/html-escaper/-/html-escaper-3.0.3.tgz",
      "integrity": "sha512-RuMffC89BOWQoY0WKGpIhn5gX3iI54O6nRA0yC124NYVtzjmFWBIiFd8M0x+ZdX0P9R4lADg1mgP8C7PxGOWuQ==",
      "license": "MIT"
    },
    "node_modules/html-void-elements": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/html-void-elements/-/html-void-elements-3.0.0.tgz",
      "integrity": "sha512-bEqo66MRXsUGxWHV5IP0PUiAWwoEjba4VCzg0LjFJBpchPaTfyfCKTG6bc5F8ucKec3q5y6qOdGyYTSBEvhCrg==",
      "license": "MIT",
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    },
    "node_modules/http-cache-semantics": {
      "version": "4.3.0",
      "resolved": "https://registry.npmjs.org/http-cache-semantics/-/http-cache-semantics-4.3.0.tgz",
      "integrity": "sha512-M5t5LlJpS1UHMjvwRQVdFHvPISGeLAxNcrWuJkeGh0KxsqCHZ1O3NXZU/8x7cD0BDcGW8kapxMKTvwlqrNkHkA==",
      "license": "BSD-2-Clause"
    },
    "node_modules/ignore": {
      "version": "5.3.2",
      "resolved": "https://registry.npmjs.org/ignore/-/ignore-5.3.2.tgz",
      "integrity": "sha512-hsBTNUqQTDwkWtcdYI2i06Y/nUBEsNEDJKjWdigLvegy8kDuJAS8uRlpkkcQpyEXL0Z/pjDy5HBmMjRCJ2gq+g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 4"
      }
    },
    "node_modules/imurmurhash": {
      "version": "0.1.4",
      "resolved": "https://registry.npmjs.org/imurmurhash/-/imurmurhash-0.1.4.tgz",
      "integrity": "sha512-JmXMZ6wuvDmLiHEml9ykzqO6lwFbof0GG4IkcGaENdCRDDmMVnny7s5HsIgHCbaq0w2MyPhDqkhTUgS2LU2PHA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.8.19"
      }
    },
    "node_modules/iron-webcrypto": {
      "version": "1.2.1",
      "resolved": "https://registry.npmjs.org/iron-webcrypto/-/iron-webcrypto-1.2.1.tgz",
      "integrity": "sha512-feOM6FaSr6rEABp/eDfVseKyTMDt+KGpeB35SkVn9Tyn0CqvVsY3EwI0v5i8nMHyJnzCIQf7nsy3p41TPkJZhg==",
      "license": "MIT",
      "funding": {
        "url": "https://github.com/sponsors/brc-dd"
      }
    },
    "node_modules/is-docker": {
      "version": "4.0.0",
      "resolved": "https://registry.npmjs.org/is-docker/-/is-docker-4.0.0.tgz",
      "integrity": "sha512-LHE+wROyG/Y/0ZnbktRCoTix2c1RhgWaZraMZ8o1Q7zCh0VSrICJQO5oqIIISrcSBtrXv0o233w1IYwsWCjTzA==",
      "license": "MIT",
      "bin": {
        "is-docker": "cli.js"
      },
      "engines": {
        "node": ">=20"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/is-extglob": {
      "version": "2.1.1",
      "resolved": "https://registry.npmjs.org/is-extglob/-/is-extglob-2.1.1.tgz",
      "integrity": "sha512-SbKbANkN603Vi4jEZv49LeVJMn4yGwsbzZworEoyEiutsN3nJYdbO36zfhGJ6QEDpOZIFkDtnq5JRxmvl3jsoQ==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/is-glob": {
      "version": "4.0.3",
      "resolved": "https://registry.npmjs.org/is-glob/-/is-glob-4.0.3.tgz",
      "integrity": "sha512-xelSayHH36ZgE7ZWhli7pW34hNbNl8Ojv5KVmkJD4hBdD3th8Tfk9vYasLM+mXWOZhFkgZfxhLSnrwRr4elSSg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "is-extglob": "^2.1.1"
      },
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/is-plain-obj": {
      "version": "4.1.0",
      "resolved": "https://registry.npmjs.org/is-plain-obj/-/is-plain-obj-4.1.0.tgz",
      "integrity": "sha512-+Pgi+vMuUNkJyExiMBt5IlFoMyKnr5zhJ4Uspz58WOhBF5QoIZkFyNHIbBAtHwzVAgk5RtndVNsDRN61/mmDqg==",
      "license": "MIT",
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/isexe": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/isexe/-/isexe-2.0.0.tgz",
      "integrity": "sha512-RHxMLp9lnKHGHRng9QFhRCMbYAcVpn69smSGcq3f36xjgVVWThj4qqLbTLlq7Ssj8B+fIQ1EuCEGI2lKsyQeIw==",
      "dev": true,
      "license": "ISC"
    },
    "node_modules/json-schema-traverse": {
      "version": "0.4.1",
      "resolved": "https://registry.npmjs.org/json-schema-traverse/-/json-schema-traverse-0.4.1.tgz",
      "integrity": "sha512-xbbCH5dCYU5T8LcEhhuh7HJ88HXuW3qsI3Y0zOZFKfZEHcpWiHU/Jxzk629Brsab/mMiHQti9wMP+845RPe3Vg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/json-stable-stringify-without-jsonify": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/json-stable-stringify-without-jsonify/-/json-stable-stringify-without-jsonify-1.0.1.tgz",
      "integrity": "sha512-Bdboy+l7tA3OGW6FjyFHWkP5LuByj1Tk33Ljyq0axyzdk9//JSi2u3fP1QSmd1KNwq6VOKYGlAu87CisVir6Pw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/jsonc-parser": {
      "version": "2.3.1",
      "resolved": "https://registry.npmjs.org/jsonc-parser/-/jsonc-parser-2.3.1.tgz",
      "integrity": "sha512-H8jvkz1O50L3dMZCsLqiuB2tA7muqbSg1AtGEkN0leAqGjsUzDJir3Zwr02BhqdcITPg3ei3mZ+HjMocAknhhg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/keyv": {
      "version": "5.6.0",
      "resolved": "https://registry.npmjs.org/keyv/-/keyv-5.6.0.tgz",
      "integrity": "sha512-CYDD3SOtsHtyXeEORYRx2qBtpDJFjRTGXUtmNEMGyzYOKj1TE3tycdlho7kA1Ufx9OYWZzg52QFBGALTirzDSw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@keyv/serialize": "^1.1.1"
      }
    },
    "node_modules/kleur": {
      "version": "4.1.5",
      "resolved": "https://registry.npmjs.org/kleur/-/kleur-4.1.5.tgz",
      "integrity": "sha512-o+NO+8WrRiQEE4/7nwRJhN1HWpVmJm511pBHUxPLtp0BUISzlBplORYSmTclCnJvQq2tKu/sgl3xVpkc7ZWuQQ==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=6"
      }
    },
    "node_modules/levn": {
      "version": "0.4.1",
      "resolved": "https://registry.npmjs.org/levn/-/levn-0.4.1.tgz",
      "integrity": "sha512-+bT2uH4E5LGE7h/n3evcS/sQlJXCpIp6ym8OWJ5eV6+67Dsql/LaaT7qJBAt2rzfoa/5QBGBhxDix1dMt2kQKQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "prelude-ls": "^1.2.1",
        "type-check": "~0.4.0"
      },
      "engines": {
        "node": ">= 0.8.0"
      }
    },
    "node_modules/lightningcss": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss/-/lightningcss-1.33.0.tgz",
      "integrity": "sha512-WkUDrojuJs0xkgGf2udWxa3yGBRxPtxUkB79i6aCZLRgc7PM8fZe9TosfPDcvEpQZbuFASnHYmRLBLUbmLOIIA==",
      "license": "MPL-2.0",
      "dependencies": {
        "detect-libc": "^2.0.3"
      },
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      },
      "optionalDependencies": {
        "lightningcss-android-arm64": "1.33.0",
        "lightningcss-darwin-arm64": "1.33.0",
        "lightningcss-darwin-x64": "1.33.0",
        "lightningcss-freebsd-x64": "1.33.0",
        "lightningcss-linux-arm-gnueabihf": "1.33.0",
        "lightningcss-linux-arm64-gnu": "1.33.0",
        "lightningcss-linux-arm64-musl": "1.33.0",
        "lightningcss-linux-x64-gnu": "1.33.0",
        "lightningcss-linux-x64-musl": "1.33.0",
        "lightningcss-win32-arm64-msvc": "1.33.0",
        "lightningcss-win32-x64-msvc": "1.33.0"
      }
    },
    "node_modules/lightningcss-android-arm64": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-android-arm64/-/lightningcss-android-arm64-1.33.0.tgz",
      "integrity": "sha512-gEpRTalKdosp4Bb8qWtc2iOgE5SeIHlpS1up9bFq2wAyYhl1UdTObYiHe98zEM9SQvSoqQZ1IQD0JNpg3Ml5pg==",
      "cpu": [
        "arm64"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "android"
      ],
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-darwin-arm64": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-darwin-arm64/-/lightningcss-darwin-arm64-1.33.0.tgz",
      "integrity": "sha512-Sciaz8eenNTKn9b3t7+xr0ipTp9YxKQY4npwQ3mrRuL0BAVHBLyZxofhaKBAVtzmtRZ/zTyo0/to4B1uWG/Djg==",
      "cpu": [
        "arm64"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-darwin-x64": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-darwin-x64/-/lightningcss-darwin-x64-1.33.0.tgz",
      "integrity": "sha512-Z5UPAxzrjlWNNyGy6i65cJzzvgJ5D3T6wMvs+gWpY9d7qRhANrxqAp6LhxIgZhWEw18RfJTGcRxjuLIBr+m8XQ==",
      "cpu": [
        "x64"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "darwin"
      ],
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-freebsd-x64": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-freebsd-x64/-/lightningcss-freebsd-x64-1.33.0.tgz",
      "integrity": "sha512-QQM/Ti/hQajJwCY+RiWuCZ9sdtI/XQk7nDK5vC8kkdwixezOlDgvDx7+RT+QjK6FcFT4MpsuoBnHIo/O3StRRg==",
      "cpu": [
        "x64"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "freebsd"
      ],
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-linux-arm-gnueabihf": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-linux-arm-gnueabihf/-/lightningcss-linux-arm-gnueabihf-1.33.0.tgz",
      "integrity": "sha512-N7FVBe6iS24MlM6R/4RBTxGhQheZGs7tiQ9U32UtF75NzP5Q7xWPRqLBCKxlRQRk3rY1jCIPLzx7WzOhuUIRLQ==",
      "cpu": [
        "arm"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-linux-arm64-gnu": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-linux-arm64-gnu/-/lightningcss-linux-arm64-gnu-1.33.0.tgz",
      "integrity": "sha512-j2v/itmy4HlNxlc6voKXYgBqNi0Ng2LShg4z7GufpEgs05P+2suBVyi9I6YHq5uoVFx9ETin3eCEhLVyXGQnKg==",
      "cpu": [
        "arm64"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-linux-arm64-musl": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-linux-arm64-musl/-/lightningcss-linux-arm64-musl-1.33.0.tgz",
      "integrity": "sha512-yiO5ROMuYQgXbC60yjZU5CYSFZGKXL0HFATXt9mHJn1+zW55oCtMI9NfcVhYLMFDL7gV7oBPon/EmMMGg2OvtQ==",
      "cpu": [
        "arm64"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-linux-x64-gnu": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-linux-x64-gnu/-/lightningcss-linux-x64-gnu-1.33.0.tgz",
      "integrity": "sha512-ar+Ju7LmcN0Jo4FpL4hpFybwNG9/3A/Br5KW2n2jyODg3MEZXaDYADdemoNS+BDNfMgKvylJLj4S5tyRActuAg==",
      "cpu": [
        "x64"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-linux-x64-musl": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-linux-x64-musl/-/lightningcss-linux-x64-musl-1.33.0.tgz",
      "integrity": "sha512-RYiYbkokw0trfKqqzfF55lginwEPrD3OJDfTuJzFs1MK6iFnDenaz1fqLLtX4ITG3OktJQXOeTaw1awrBAlZPw==",
      "cpu": [
        "x64"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-win32-arm64-msvc": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-win32-arm64-msvc/-/lightningcss-win32-arm64-msvc-1.33.0.tgz",
      "integrity": "sha512-1K+MPfLSFVpphzpdbfkhlWk6wBrTObBzS2T6db10PNOZgR9GoVsAWzwNyuhUYYbTp23j+4RrncfujZ4uAzXvwA==",
      "cpu": [
        "arm64"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-win32-x64-msvc": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-win32-x64-msvc/-/lightningcss-win32-x64-msvc-1.33.0.tgz",
      "integrity": "sha512-OlEICDx/Xl0FqSp4bry8zFnCvGpig3Gl4gCquvYwHuqJKEC1+n9NgDniFvqHGmMv1ZkqDJrDqKKSykTDX+ehuA==",
      "cpu": [
        "x64"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/locate-path": {
      "version": "6.0.0",
      "resolved": "https://registry.npmjs.org/locate-path/-/locate-path-6.0.0.tgz",
      "integrity": "sha512-iPZK6eYjbxRu3uB4/WZ3EsEIMJFMqAoopl3R+zuq0UjcAm/MO6KCweDgPfP3elTztoKP3KtnVHxTn2NHBSDVUw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "p-locate": "^5.0.0"
      },
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/lru-cache": {
      "version": "11.5.4",
      "resolved": "https://registry.npmjs.org/lru-cache/-/lru-cache-11.5.4.tgz",
      "integrity": "sha512-B8nJCTi8JuSaDBg0tBdnImV6j5O2CXaqKfdj24ZTCFbyivN8KZ2Z+RL3aHjwJAfLutD9cNnObG4SIgW4gMufiw==",
      "license": "BlueOak-1.0.0",
      "engines": {
        "node": "20 || >=22"
      }
    },
    "node_modules/magic-string": {
      "version": "1.4.5",
      "resolved": "https://registry.npmjs.org/magic-string/-/magic-string-1.4.5.tgz",
      "integrity": "sha512-oLLC2+YvQUfAa+vxoufE/yc1icb87M9iXIRqAoR/2EhE/8cb3SF/+Gi0c2By1B+5Vz2e2vQtUvHiu1+63Znh+w==",
      "license": "MIT",
      "dependencies": {
        "@jridgewell/sourcemap-codec": "^1.6.0"
      }
    },
    "node_modules/magicast": {
      "version": "0.5.5",
      "resolved": "https://registry.npmjs.org/magicast/-/magicast-0.5.5.tgz",
      "integrity": "sha512-UicdXN8zQ3JHlxVq+28afMXPr1z7WNY6+7EJnzTdQWkTAlMLF5fNCCKxJHBQwGaNGR11581EiQmQzx73+MvszA==",
      "license": "MIT",
      "dependencies": {
        "@babel/parser": "^7.29.7",
        "@babel/types": "^7.29.7",
        "source-map-js": "^1.2.1"
      }
    },
    "node_modules/mdast-util-to-hast": {
      "version": "13.2.2",
      "resolved": "https://registry.npmjs.org/mdast-util-to-hast/-/mdast-util-to-hast-13.2.2.tgz",
      "integrity": "sha512-l2pnmOuqs+SGLVpTVXnRLQu5v1AzvDe181404fbXzzqObVxrAnnVxapAP27pUwzLBL/ABIkgUhGlPVU7QSvIFg==",
      "license": "MIT",
      "dependencies": {
        "@types/hast": "^3.0.0",
        "@types/mdast": "^4.0.0",
        "@ungap/structured-clone": "^1.0.0",
        "devlop": "^1.0.0",
        "micromark-util-sanitize-uri": "^2.0.0",
        "trim-lines": "^3.0.0",
        "unist-util-position": "^5.0.0",
        "unist-util-visit": "^5.0.0",
        "vfile": "^6.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/mdn-data": {
      "version": "2.27.1",
      "resolved": "https://registry.npmjs.org/mdn-data/-/mdn-data-2.27.1.tgz",
      "integrity": "sha512-9Yubnt3e8A0OKwxYSXyhLymGW4sCufcLG6VdiDdUGVkPhpqLxlvP5vl1983gQjJl3tqbrM731mjaZaP68AgosQ==",
      "license": "CC0-1.0"
    },
    "node_modules/micromark-util-character": {
      "version": "2.1.1",
      "resolved": "https://registry.npmjs.org/micromark-util-character/-/micromark-util-character-2.1.1.tgz",
      "integrity": "sha512-wv8tdUTJ3thSFFFJKtpYKOYiGP2+v96Hvk4Tu8KpCAsTMs6yi+nVmGh1syvSCsaxz45J6Jbw+9DD6g97+NV67Q==",
      "funding": [
        {
          "type": "GitHub Sponsors",
          "url": "https://github.com/sponsors/unifiedjs"
        },
        {
          "type": "OpenCollective",
          "url": "https://opencollective.com/unified"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "micromark-util-symbol": "^2.0.0",
        "micromark-util-types": "^2.0.0"
      }
    },
    "node_modules/micromark-util-encode": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/micromark-util-encode/-/micromark-util-encode-2.0.1.tgz",
      "integrity": "sha512-c3cVx2y4KqUnwopcO9b/SCdo2O67LwJJ/UyqGfbigahfegL9myoEFoDYZgkT7f36T0bLrM9hZTAaAyH+PCAXjw==",
      "funding": [
        {
          "type": "GitHub Sponsors",
          "url": "https://github.com/sponsors/unifiedjs"
        },
        {
          "type": "OpenCollective",
          "url": "https://opencollective.com/unified"
        }
      ],
      "license": "MIT"
    },
    "node_modules/micromark-util-sanitize-uri": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/micromark-util-sanitize-uri/-/micromark-util-sanitize-uri-2.0.1.tgz",
      "integrity": "sha512-9N9IomZ/YuGGZZmQec1MbgxtlgougxTodVwDzzEouPKo3qFWvymFHWcnDi2vzV1ff6kas9ucW+o3yzJK9YB1AQ==",
      "funding": [
        {
          "type": "GitHub Sponsors",
          "url": "https://github.com/sponsors/unifiedjs"
        },
        {
          "type": "OpenCollective",
          "url": "https://opencollective.com/unified"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "micromark-util-character": "^2.0.0",
        "micromark-util-encode": "^2.0.0",
        "micromark-util-symbol": "^2.0.0"
      }
    },
    "node_modules/micromark-util-symbol": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/micromark-util-symbol/-/micromark-util-symbol-2.0.1.tgz",
      "integrity": "sha512-vs5t8Apaud9N28kgCrRUdEed4UJ+wWNvicHLPxCa9ENlYuAY31M0ETy5y1vA33YoNPDFTghEbnh6efaE8h4x0Q==",
      "funding": [
        {
          "type": "GitHub Sponsors",
          "url": "https://github.com/sponsors/unifiedjs"
        },
        {
          "type": "OpenCollective",
          "url": "https://opencollective.com/unified"
        }
      ],
      "license": "MIT"
    },
    "node_modules/micromark-util-types": {
      "version": "2.0.3",
      "resolved": "https://registry.npmjs.org/micromark-util-types/-/micromark-util-types-2.0.3.tgz",
      "integrity": "sha512-oxB2Ik03hI0gv+VNn9tnh1t1YEe9MDPptViAEgfdf3YQHsn0pzGTgCdlSCJXcwhqm8phaEuM7zeEu3QQzVBrPg==",
      "funding": [
        {
          "type": "GitHub Sponsors",
          "url": "https://github.com/sponsors/unifiedjs"
        },
        {
          "type": "OpenCollective",
          "url": "https://opencollective.com/unified"
        }
      ],
      "license": "MIT"
    },
    "node_modules/minimatch": {
      "version": "11.0.10",
      "resolved": "https://registry.npmjs.org/minimatch/-/minimatch-11.0.10.tgz",
      "integrity": "sha512-L3/cjhQ5E6lft0VCp/2mO3Ic74RnutKy3rz7iGwp/6w1hKcO262g2rbfacFyw6eBig5OdI0nu5PpuA0/WQs9Tw==",
      "dev": true,
      "license": "BlueOak-1.0.0",
      "dependencies": {
        "@isaacs/nonrecursive-glob-match": "^1.1.0",
        "brace-expansion": "^5.0.12"
      },
      "engines": {
        "node": "20 || >=22"
      },
      "funding": {
        "url": "https://github.com/sponsors/isaacs"
      }
    },
    "node_modules/mri": {
      "version": "1.2.0",
      "resolved": "https://registry.npmjs.org/mri/-/mri-1.2.0.tgz",
      "integrity": "sha512-tzzskb3bG8LvYGFF/mDTpq3jpI6Q9wc3LEmBaghu+DdCssd1FakN7Bc0hVNmEyGq1bq3RgfkCb3cmQLpNPOroA==",
      "license": "MIT",
      "engines": {
        "node": ">=4"
      }
    },
    "node_modules/mrmime": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/mrmime/-/mrmime-2.0.1.tgz",
      "integrity": "sha512-Y3wQdFg2Va6etvQ5I82yUhGdsKrcYox6p7FfL1LbK2J4V01F9TGlepTIhnK24t7koZibmg82KGglhA1XK5IsLQ==",
      "license": "MIT",
      "engines": {
        "node": ">=10"
      }
    },
    "node_modules/ms": {
      "version": "2.1.3",
      "resolved": "https://registry.npmjs.org/ms/-/ms-2.1.3.tgz",
      "integrity": "sha512-6FlzubTLZG3J2a/NVCAleEhjzq5oxgHyaCU9yYXvcLsvoVaHJq/s5xXI6/XXP6tz7R9xAOtHnSO/tXtF3WRTlA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/muggle-string": {
      "version": "0.4.1",
      "resolved": "https://registry.npmjs.org/muggle-string/-/muggle-string-0.4.1.tgz",
      "integrity": "sha512-VNTrAak/KhO2i8dqqnqnAHOa3cYBwXEZe9h+D5h/1ZqFSTEFHdM65lR7RoIqq3tBBYavsOXV84NoHXZ0AkPyqQ==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/nanoid": {
      "version": "3.3.20",
      "resolved": "https://registry.npmjs.org/nanoid/-/nanoid-3.3.20.tgz",
      "integrity": "sha512-uKdg2G3GNCKQn9byYOpxbGqrT2fGO5KRt5J/8b3pok8rT6qxGWF6hxMyJiEYtAf+FVyYuD9hRaDqX5uPFYJ4ZQ==",
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "bin": {
        "nanoid": "bin/nanoid.cjs"
      },
      "engines": {
        "node": "^10 || ^12 || ^13.7 || ^14 || >=15.0.1"
      }
    },
    "node_modules/napi-windows-process-start-time": {
      "version": "0.1.0",
      "resolved": "https://registry.npmjs.org/napi-windows-process-start-time/-/napi-windows-process-start-time-0.1.0.tgz",
      "integrity": "sha512-zHxhzKsIFu3elch3eFw69WEUGc79DFhbc3nD/WEOzWL/pFFLZRW13EHnuO0c+0YjncE5uCaS9ICHxOBXkb6vPw==",
      "cpu": [
        "x64",
        "arm64"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ],
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/natural-compare": {
      "version": "1.4.0",
      "resolved": "https://registry.npmjs.org/natural-compare/-/natural-compare-1.4.0.tgz",
      "integrity": "sha512-OWND8ei3VtNC9h7V60qff3SVobHr996CTwgxubgyQYEpg290h9J0buyECNNJexkFm5sOajh5G116RYA1c8ZMSw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/neotraverse": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/neotraverse/-/neotraverse-1.0.2.tgz",
      "integrity": "sha512-DLMUFnyCrRAncRJhDC2yNbSTcpEukp+nczID/na3XdIHQFokPveK69xel642cQHgUGszctsOSeCePqPpY25W6Q==",
      "license": "MIT",
      "engines": {
        "node": ">= 10"
      }
    },
    "node_modules/nlcst-to-string": {
      "version": "4.0.0",
      "resolved": "https://registry.npmjs.org/nlcst-to-string/-/nlcst-to-string-4.0.0.tgz",
      "integrity": "sha512-YKLBCcUYKAg0FNlOBT6aI91qFmSiFKiluk655WzPF+DDMA02qIyy8uiRqI8QXtcFpEvll12LpL5MXqEmAZ+dcA==",
      "license": "MIT",
      "dependencies": {
        "@types/nlcst": "^2.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/node-fetch-native": {
      "version": "1.6.7",
      "resolved": "https://registry.npmjs.org/node-fetch-native/-/node-fetch-native-1.6.7.tgz",
      "integrity": "sha512-g9yhqoedzIUm0nTnTqAQvueMPVOuIY16bqgAJJC8XOOubYFNwz6IER9qs0Gq2Xd0+CecCKFjtdDTMA4u4xG06Q==",
      "license": "MIT"
    },
    "node_modules/node-mock-http": {
      "version": "1.0.5",
      "resolved": "https://registry.npmjs.org/node-mock-http/-/node-mock-http-1.0.5.tgz",
      "integrity": "sha512-KQyt/wLjG3TAc7DOUhpqWzgd4ERxR80JOlTK5VE5R1S12IaPVN5qkj4klBce9HPG1Njuup4Sb5bljaT34lIyjw==",
      "license": "MIT"
    },
    "node_modules/normalize-path": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/normalize-path/-/normalize-path-3.0.0.tgz",
      "integrity": "sha512-6eZs5Ls3WtCisHWp9S2GUy8dqkpGi4BVSz3GaqiE6ezub0512ESztXUwUB6C6IKbQkY2Pnb/mD4WYojCRwcwLA==",
      "license": "MIT",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/nth-check": {
      "version": "2.1.1",
      "resolved": "https://registry.npmjs.org/nth-check/-/nth-check-2.1.1.tgz",
      "integrity": "sha512-lqjrjmaOoAnWfMmBPL+XNnynZh2+swxiX3WUE0s4yEHI6m+AwrK2UZOimIRl3X/4QctVqS8AiZjFqyOGrMXb/w==",
      "license": "BSD-2-Clause",
      "dependencies": {
        "boolbase": "^1.0.0"
      },
      "funding": {
        "url": "https://github.com/fb55/nth-check?sponsor=1"
      }
    },
    "node_modules/obug": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/obug/-/obug-3.0.0.tgz",
      "integrity": "sha512-5vvB5+W7ePv+p3uqxi+RcW1XAzLW0/hxt3/4X4Lc4qHudzOhmBiBwOY6DRob4WnanAEGvNcLjF+KNOufrUoEQw==",
      "funding": [
        "https://github.com/sponsors/sxzz",
        "https://opencollective.com/debug"
      ],
      "license": "MIT",
      "engines": {
        "node": ">=12.20.0"
      }
    },
    "node_modules/ofetch": {
      "version": "1.5.1",
      "resolved": "https://registry.npmjs.org/ofetch/-/ofetch-1.5.1.tgz",
      "integrity": "sha512-2W4oUZlVaqAPAil6FUg/difl6YhqhUR7x2eZY4bQCko22UXg3hptq9KLQdqFClV+Wu85UX7hNtdGTngi/1BxcA==",
      "license": "MIT",
      "dependencies": {
        "destr": "^2.0.5",
        "node-fetch-native": "^1.6.7",
        "ufo": "^1.6.1"
      }
    },
    "node_modules/oniguruma-parser": {
      "version": "0.12.2",
      "resolved": "https://registry.npmjs.org/oniguruma-parser/-/oniguruma-parser-0.12.2.tgz",
      "integrity": "sha512-6HVa5oIrgMC6aA6WF6XyyqbhRPJrKR02L20+2+zpDtO5QAzGHAUGw5TKQvwi5vctNnRHkJYmjAhRVQF2EKdTQw==",
      "license": "MIT"
    },
    "node_modules/oniguruma-to-es": {
      "version": "4.3.6",
      "resolved": "https://registry.npmjs.org/oniguruma-to-es/-/oniguruma-to-es-4.3.6.tgz",
      "integrity": "sha512-csuQ9x3Yr0cEIs/Zgx/OEt9iBw9vqIunAPQkx19R/fiMq2oGVTgcMqO/V3Ybqefr1TBvosI6jU539ksaBULJyA==",
      "license": "MIT",
      "dependencies": {
        "oniguruma-parser": "^0.12.2",
        "regex": "^6.1.0",
        "regex-recursion": "^6.0.2"
      }
    },
    "node_modules/optionator": {
      "version": "0.9.4",
      "resolved": "https://registry.npmjs.org/optionator/-/optionator-0.9.4.tgz",
      "integrity": "sha512-6IpQ7mKUxRcZNLIObR0hz7lxsapSSIYNZJwXPGeF0mTVqGKFIXj1DQcMoT22S3ROcLyY/rz0PWaWZ9ayWmad9g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "deep-is": "^0.1.3",
        "fast-levenshtein": "^2.0.6",
        "levn": "^0.4.1",
        "prelude-ls": "^1.2.1",
        "type-check": "^0.4.0",
        "word-wrap": "^1.2.5"
      },
      "engines": {
        "node": ">= 0.8.0"
      }
    },
    "node_modules/p-limit": {
      "version": "7.3.3",
      "resolved": "https://registry.npmjs.org/p-limit/-/p-limit-7.3.3.tgz",
      "integrity": "sha512-SKgVvDU5TNIxQ4r30U75BNLC6a+6GOEjngrk/ysM5+Zu3oJuk1SC5ApzIzY/7PjCEjoVPMWJ0zho/4QUiEB7TQ==",
      "license": "MIT",
      "dependencies": {
        "yocto-queue": "^1.2.1"
      },
      "engines": {
        "node": ">=20"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/p-locate": {
      "version": "5.0.0",
      "resolved": "https://registry.npmjs.org/p-locate/-/p-locate-5.0.0.tgz",
      "integrity": "sha512-LaNjtRWUBY++zB5nE/NwcaoMylSPk+S+ZHNB1TzdbMJMny6dynpAGt7X/tl/QYq3TIeE6nxHppbo2LGymrG5Pw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "p-limit": "^3.0.2"
      },
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/p-locate/node_modules/p-limit": {
      "version": "3.1.0",
      "resolved": "https://registry.npmjs.org/p-limit/-/p-limit-3.1.0.tgz",
      "integrity": "sha512-TYOanM3wGwNGsZN2cVTYPArw454xnXj5qmWF1bEoAc4+cU/ol7GVh7odevjp1FNHduHc3KZMcFduxU5Xc6uJRQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "yocto-queue": "^0.1.0"
      },
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/p-locate/node_modules/yocto-queue": {
      "version": "0.1.0",
      "resolved": "https://registry.npmjs.org/yocto-queue/-/yocto-queue-0.1.0.tgz",
      "integrity": "sha512-rVksvsnNCdJ/ohGc6xgPwyN8eheCxsiLM8mxuE/t/mOVqJewPuO1miLpTHQiRgTKCLexL4MeAFVagts7HmNZ2Q==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=10"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/p-queue": {
      "version": "10.0.0",
      "resolved": "https://registry.npmjs.org/p-queue/-/p-queue-10.0.0.tgz",
      "integrity": "sha512-P2wrCri3bhGLPo3kX7qYVXbo/5GvaVATU0DpO24CbeT53Y4z35t8JUWku04ERpXHUYB5rPMi3TkWE3fmJgx5rA==",
      "license": "MIT",
      "engines": {
        "node": ">=22"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/package-manager-detector": {
      "version": "1.10.0",
      "resolved": "https://registry.npmjs.org/package-manager-detector/-/package-manager-detector-1.10.0.tgz",
      "integrity": "sha512-FlC7wr4YYRfVyk1E3u3qwi7Vh6qVvPowYkHQSDEoSKCN0o0F7w0TzNfJSBb/1rwEQbU3c96Exx/2vMYiCIx+wQ==",
      "license": "MIT"
    },
    "node_modules/path-browserify": {
      "version": "1.0.1",
      "resolved": "https://registry.npmjs.org/path-browserify/-/path-browserify-1.0.1.tgz",
      "integrity": "sha512-b7uo2UCUOYZcnF/3ID0lulOJi/bafxa1xPe7ZPsammBSpjSWQkjNxlt635YGS2MiR9GjvuXCtz2emr3jbsz98g==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/path-exists": {
      "version": "4.0.0",
      "resolved": "https://registry.npmjs.org/path-exists/-/path-exists-4.0.0.tgz",
      "integrity": "sha512-ak9Qy5Q7jYb2Wwcey5Fpvg2KoAc/ZIhLSLOSBmRmygPsGwkVVt0fZa0qrtMz+m6tJTAHfZQ8FnmB4MG4LWy7/w==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/path-key": {
      "version": "3.1.1",
      "resolved": "https://registry.npmjs.org/path-key/-/path-key-3.1.1.tgz",
      "integrity": "sha512-ojmeN0qd+y0jszEtoY48r0Peq5dwMEkIlCOu6Q5f41lfkswXuKtYrhgoTpLnyIcHm24Uhqx+5Tqm2InSwLhE6Q==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/piccolore": {
      "version": "0.1.3",
      "resolved": "https://registry.npmjs.org/piccolore/-/piccolore-0.1.3.tgz",
      "integrity": "sha512-o8bTeDWjE086iwKrROaDf31K0qC/BENdm15/uH9usSC/uZjJOKb2YGiVHfLY4GhwsERiPI1jmwI2XrA7ACOxVw==",
      "license": "ISC"
    },
    "node_modules/picocolors": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/picocolors/-/picocolors-1.1.1.tgz",
      "integrity": "sha512-xceH2snhtb5M9liqDsmEw56le376mTZkEX/jEb/RxNFyegNul7eNslCXP9FDj/Lcu0X8KEyMceP2ntpaHrDEVA==",
      "license": "ISC"
    },
    "node_modules/picomatch": {
      "version": "4.0.7",
      "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-4.0.7.tgz",
      "integrity": "sha512-qcJu88Q2IWqJsDD529JKMdwGm/dvInW4HvQnRwiH9JtihJvzGOscDtHE3x1pBKeUOTysQ8kVmLnJ2kJu7yhcGA==",
      "license": "MIT",
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/sponsors/jonschlinkert"
      }
    },
    "node_modules/postcss": {
      "version": "8.5.34",
      "resolved": "https://registry.npmjs.org/postcss/-/postcss-8.5.34.tgz",
      "integrity": "sha512-P1Qzj0XXZjMda74C7qiVnBG90UKNbyNUAOeQRBW8X63RsIMV57gevRqjnkELdwtZ/S2/uQFksJhmwuN8xShLPw==",
      "funding": [
        {
          "type": "opencollective",
          "url": "https://opencollective.com/postcss/"
        },
        {
          "type": "tidelift",
          "url": "https://tidelift.com/funding/github/npm/postcss"
        },
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "dependencies": {
        "nanoid": "^3.3.20",
        "picocolors": "^1.1.1",
        "source-map-js": "^1.2.4"
      },
      "engines": {
        "node": "^10 || ^12 || >=14"
      }
    },
    "node_modules/postcss-selector-parser": {
      "version": "7.2.1",
      "resolved": "https://registry.npmjs.org/postcss-selector-parser/-/postcss-selector-parser-7.2.1.tgz",
      "integrity": "sha512-GwxlMgTTXwIom+ebC7an3k6RaJDwklRQQnfiXsLPGicu8FYV/k/+1/9YY2OU2+r938H2t4X0TDxoif+HP2rjzQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "util-deprecate": "^1.0.2"
      },
      "engines": {
        "node": ">=4"
      }
    },
    "node_modules/prelude-ls": {
      "version": "1.2.1",
      "resolved": "https://registry.npmjs.org/prelude-ls/-/prelude-ls-1.2.1.tgz",
      "integrity": "sha512-vkcDPrRZo1QZLbn5RLGPpg/WmIQ65qoWWhcGKf/b5eplkkarX0m9z8ppCat4mlOqUsWpyNuYgO3VRyrYHSzX5g==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">= 0.8.0"
      }
    },
    "node_modules/prettier": {
      "version": "3.10.2",
      "resolved": "https://registry.npmjs.org/prettier/-/prettier-3.10.2.tgz",
      "integrity": "sha512-VQGIFOC0JNYLvfT57+Tre9wvgpc1Njx0JcnTDwRD6IFQGPTfPMghvi2A7gSwa/I0emKTK4KpBIN4mWYHyCDNDQ==",
      "dev": true,
      "license": "MIT",
      "bin": {
        "prettier": "bin/prettier.cjs"
      },
      "engines": {
        "node": ">=14"
      },
      "funding": {
        "url": "https://github.com/prettier/prettier?sponsor=1"
      }
    },
    "node_modules/prismjs": {
      "version": "1.30.0",
      "resolved": "https://registry.npmjs.org/prismjs/-/prismjs-1.30.0.tgz",
      "integrity": "sha512-DEvV2ZF2r2/63V+tK8hQvrR2ZGn10srHbXviTlcv7Kpzw8jWiNTqbVgjO3IY8RxrrOUF8VPMQQFysYYYv0YZxw==",
      "license": "MIT",
      "engines": {
        "node": ">=6"
      }
    },
    "node_modules/process-ancestry": {
      "version": "0.1.0",
      "resolved": "https://registry.npmjs.org/process-ancestry/-/process-ancestry-0.1.0.tgz",
      "integrity": "sha512-tGqJW/UnclpYASFcM6Xh8D8l/BMtaQ9+CSG0vlJSJTcdMM4lDRv4c6H0Pdcsfted+bVczdYSfk2fdukg2gQkZg==",
      "license": "MIT",
      "engines": {
        "node": ">=18.0.0"
      }
    },
    "node_modules/property-information": {
      "version": "7.2.0",
      "resolved": "https://registry.npmjs.org/property-information/-/property-information-7.2.0.tgz",
      "integrity": "sha512-IAtzIB6sUiWaJYrX9smp3V46pBGbBeLFRGdh25kg1334VcBlD8HzhPeNIWQH9zhGmo2itIe25EHt9dQP7G5hmg==",
      "license": "MIT",
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    },
    "node_modules/punycode": {
      "version": "2.3.1",
      "resolved": "https://registry.npmjs.org/punycode/-/punycode-2.3.1.tgz",
      "integrity": "sha512-vYt7UD1U9Wg6138shLtLOvdAu+8DsC/ilFtEVHcH+wydcSpNE20AfSOduf6MkRFahL5FY7X1oU7nKVZFtfq8Fg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=6"
      }
    },
    "node_modules/qified": {
      "version": "0.10.1",
      "resolved": "https://registry.npmjs.org/qified/-/qified-0.10.1.tgz",
      "integrity": "sha512-+Owyggi9IxT1ePKGafcI87ubSmxol6smwJ+RAHDQlx9+9cPwFWDiKFFCPuWhr9ignlGpZ9vDQLw67N4dcTVFEA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "hookified": "^2.1.1"
      },
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/qified/node_modules/hookified": {
      "version": "2.2.0",
      "resolved": "https://registry.npmjs.org/hookified/-/hookified-2.2.0.tgz",
      "integrity": "sha512-p/LgFzRN5FeoD3DLS6bkUapeye6E4SI6yJs6KetENd18S+FBthqYq2amJUWpt5z0EQwwHemidjY5OqJGEKm5uA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/radix3": {
      "version": "1.1.2",
      "resolved": "https://registry.npmjs.org/radix3/-/radix3-1.1.2.tgz",
      "integrity": "sha512-b484I/7b8rDEdSDKckSSBA8knMpcdsXudlE/LNL639wFoHKwLbEkQFZHWEYwDC0wa0FKUcCY+GAF73Z7wxNVFA==",
      "license": "MIT"
    },
    "node_modules/readdirp": {
      "version": "5.1.1",
      "resolved": "https://registry.npmjs.org/readdirp/-/readdirp-5.1.1.tgz",
      "integrity": "sha512-Kko+Y5XQ6fM+Ce3dq3m9YGxnacYZYl9cA1wZjaF3Vbry2L3i1qVg8+CAgNPsXRArPMUMCaOR7oa9Nqntc43JKA==",
      "license": "MIT",
      "engines": {
        "node": ">= 20.19.0"
      },
      "funding": {
        "type": "individual",
        "url": "https://paulmillr.com/funding/"
      }
    },
    "node_modules/regex": {
      "version": "6.1.0",
      "resolved": "https://registry.npmjs.org/regex/-/regex-6.1.0.tgz",
      "integrity": "sha512-6VwtthbV4o/7+OaAF9I5L5V3llLEsoPyq9P1JVXkedTP33c7MfCG0/5NOPcSJn0TzXcG9YUrR0gQSWioew3LDg==",
      "license": "MIT",
      "dependencies": {
        "regex-utilities": "^2.3.0"
      }
    },
    "node_modules/regex-recursion": {
      "version": "6.0.2",
      "resolved": "https://registry.npmjs.org/regex-recursion/-/regex-recursion-6.0.2.tgz",
      "integrity": "sha512-0YCaSCq2VRIebiaUviZNs0cBz1kg5kVS2UKUfNIx8YVs1cN3AV7NTctO5FOKBA+UT2BPJIWZauYHPqJODG50cg==",
      "license": "MIT",
      "dependencies": {
        "regex-utilities": "^2.3.0"
      }
    },
    "node_modules/regex-utilities": {
      "version": "2.3.0",
      "resolved": "https://registry.npmjs.org/regex-utilities/-/regex-utilities-2.3.0.tgz",
      "integrity": "sha512-8VhliFJAWRaUiVvREIiW2NXXTmHs4vMNnSzuJVhscgmGav3g9VDxLrQndI3dZZVVdp0ZO/5v0xmX516/7M9cng==",
      "license": "MIT"
    },
    "node_modules/request-light": {
      "version": "0.7.0",
      "resolved": "https://registry.npmjs.org/request-light/-/request-light-0.7.0.tgz",
      "integrity": "sha512-lMbBMrDoxgsyO+yB3sDcrDuX85yYt7sS8BfQd11jtbW/z5ZWgLZRcEGLsLoYw7I0WSUGQBs8CC8ScIxkTX1+6Q==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/require-from-string": {
      "version": "2.0.2",
      "resolved": "https://registry.npmjs.org/require-from-string/-/require-from-string-2.0.2.tgz",
      "integrity": "sha512-Xf0nWe6RseziFMu+Ap9biiUbmplq6S9/p+7w7YXP/JBHhrUDDUhwa+vANyubuqfZWTveU//DYVGsDG7RKL/vEw==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/resolve-pkg-maps": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/resolve-pkg-maps/-/resolve-pkg-maps-1.0.0.tgz",
      "integrity": "sha512-seS2Tj26TBVOC2NIc2rOe2y2ZO7efxITtLZcGSOnHHNOQ7CkiUBfw0Iw2ck6xkIhPwLhKNLS8BO+hEpngQlqzw==",
      "license": "MIT",
      "funding": {
        "url": "https://github.com/privatenumber/resolve-pkg-maps?sponsor=1"
      }
    },
    "node_modules/retext-smartypants": {
      "version": "6.2.0",
      "resolved": "https://registry.npmjs.org/retext-smartypants/-/retext-smartypants-6.2.0.tgz",
      "integrity": "sha512-kk0jOU7+zGv//kfjXEBjdIryL1Acl4i9XNkHxtM7Tm5lFiCog576fjNC9hjoR7LTKQ0DsPWy09JummSsH1uqfQ==",
      "license": "MIT",
      "dependencies": {
        "@types/nlcst": "^2.0.0",
        "nlcst-to-string": "^4.0.0",
        "unist-util-visit": "^5.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/rolldown": {
      "version": "1.3.4",
      "resolved": "https://registry.npmjs.org/rolldown/-/rolldown-1.3.4.tgz",
      "integrity": "sha512-p2rq4bfBmF0M6yaR8+A89fbkBQynZI2fxUW4G07eq9kpctAkpo7q5BZ4X4Mo4XZ7HHROu33cX9PeopUFN6u+2Q==",
      "license": "MIT",
      "dependencies": {
        "@oxc-project/types": "=0.160.0",
        "@rolldown/pluginutils": "^1.0.0"
      },
      "bin": {
        "rolldown": "bin/cli.mjs"
      },
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      },
      "optionalDependencies": {
        "@rolldown/binding-android-arm-eabi": "1.3.4",
        "@rolldown/binding-android-arm64": "1.3.4",
        "@rolldown/binding-darwin-arm64": "1.3.4",
        "@rolldown/binding-darwin-x64": "1.3.4",
        "@rolldown/binding-freebsd-x64": "1.3.4",
        "@rolldown/binding-linux-arm-gnueabihf": "1.3.4",
        "@rolldown/binding-linux-arm64-gnu": "1.3.4",
        "@rolldown/binding-linux-arm64-musl": "1.3.4",
        "@rolldown/binding-linux-ppc64-gnu": "1.3.4",
        "@rolldown/binding-linux-s390x-gnu": "1.3.4",
        "@rolldown/binding-linux-x64-gnu": "1.3.4",
        "@rolldown/binding-linux-x64-musl": "1.3.4",
        "@rolldown/binding-openharmony-arm64": "1.3.4",
        "@rolldown/binding-wasm32-wasi": "1.3.4",
        "@rolldown/binding-win32-arm64-msvc": "1.3.4",
        "@rolldown/binding-win32-x64-msvc": "1.3.4"
      }
    },
    "node_modules/satteri": {
      "version": "0.11.7",
      "resolved": "https://registry.npmjs.org/satteri/-/satteri-0.11.7.tgz",
      "integrity": "sha512-xDOSxkc1ew3z3IovIjmsqJaVHRXTGYJkPvx0LL/U6o90km8kSU+pmrZVvnWd5creJeE0UnvMEienlkPuYQdJaA==",
      "license": "MIT",
      "dependencies": {
        "@types/estree-jsx": "^1.0.5",
        "@types/hast": "^3.0.5",
        "@types/mdast": "^4.0.4",
        "@types/unist": "^3.0.3"
      },
      "optionalDependencies": {
        "@bruits/satteri-android-arm64": "0.11.7",
        "@bruits/satteri-darwin-arm64": "0.11.7",
        "@bruits/satteri-darwin-x64": "0.11.7",
        "@bruits/satteri-freebsd-x64": "0.11.7",
        "@bruits/satteri-linux-arm64-gnu": "0.11.7",
        "@bruits/satteri-linux-arm64-musl": "0.11.7",
        "@bruits/satteri-linux-x64-gnu": "0.11.7",
        "@bruits/satteri-linux-x64-musl": "0.11.7",
        "@bruits/satteri-wasm32-wasi": "0.11.7",
        "@bruits/satteri-win32-arm64-msvc": "0.11.7",
        "@bruits/satteri-win32-x64-msvc": "0.11.7"
      }
    },
    "node_modules/sax": {
      "version": "1.6.1",
      "resolved": "https://registry.npmjs.org/sax/-/sax-1.6.1.tgz",
      "integrity": "sha512-42tBVwLWnaQvW5zc4HbZrTuWccECCZfBi92FDuwtqxasH+JbPB3/FOKb1m222K42R4WxuxzzMsTswfzgtSu64Q==",
      "license": "BlueOak-1.0.0",
      "engines": {
        "node": ">=11.0.0"
      }
    },
    "node_modules/semver": {
      "version": "7.8.6",
      "resolved": "https://registry.npmjs.org/semver/-/semver-7.8.6.tgz",
      "integrity": "sha512-9lpSSU4Mly3mrtruwLs1eLK6+gzbzqeBFwRNjIjE+9LuDpWdYctrQlQ3ej1Ilgi7gknpsTRnPoLP8DpCHqHIJw==",
      "devOptional": true,
      "license": "ISC",
      "bin": {
        "semver": "bin/semver.js"
      },
      "engines": {
        "node": ">=10"
      }
    },
    "node_modules/sharp": {
      "version": "0.35.6",
      "resolved": "https://registry.npmjs.org/sharp/-/sharp-0.35.6.tgz",
      "integrity": "sha512-6MTx2/BiKtKIqmYG49Rovjaw9pSk/CM8w4Dy6gMCPFKw+ZpK/icwIJQnEGlkIzCR+HS4arUBzxNM6sE9CgNyeA==",
      "license": "Apache-2.0",
      "optional": true,
      "dependencies": {
        "@img/colour": "^1.1.0",
        "detect-libc": "^2.1.2",
        "semver": "^7.8.6"
      },
      "engines": {
        "node": ">=20.9.0"
      },
      "funding": {
        "url": "https://opencollective.com/libvips"
      },
      "optionalDependencies": {
        "@img/sharp-darwin-arm64": "0.35.6",
        "@img/sharp-darwin-x64": "0.35.6",
        "@img/sharp-freebsd-wasm32": "0.35.6",
        "@img/sharp-libvips-darwin-arm64": "1.3.5",
        "@img/sharp-libvips-darwin-x64": "1.3.5",
        "@img/sharp-libvips-linux-arm": "1.3.5",
        "@img/sharp-libvips-linux-arm64": "1.3.5",
        "@img/sharp-libvips-linux-ppc64": "1.3.5",
        "@img/sharp-libvips-linux-riscv64": "1.3.5",
        "@img/sharp-libvips-linux-s390x": "1.3.5",
        "@img/sharp-libvips-linux-x64": "1.3.5",
        "@img/sharp-libvips-linuxmusl-arm64": "1.3.5",
        "@img/sharp-libvips-linuxmusl-x64": "1.3.5",
        "@img/sharp-linux-arm": "0.35.6",
        "@img/sharp-linux-arm64": "0.35.6",
        "@img/sharp-linux-ppc64": "0.35.6",
        "@img/sharp-linux-riscv64": "0.35.6",
        "@img/sharp-linux-s390x": "0.35.6",
        "@img/sharp-linux-x64": "0.35.6",
        "@img/sharp-linuxmusl-arm64": "0.35.6",
        "@img/sharp-linuxmusl-x64": "0.35.6",
        "@img/sharp-webcontainers-wasm32": "0.35.6",
        "@img/sharp-win32-arm64": "0.35.6",
        "@img/sharp-win32-ia32": "0.35.6",
        "@img/sharp-win32-x64": "0.35.6"
      },
      "peerDependenciesMeta": {
        "@types/node": {
          "optional": true
        }
      }
    },
    "node_modules/shebang-command": {
      "version": "2.0.0",
      "resolved": "https://registry.npmjs.org/shebang-command/-/shebang-command-2.0.0.tgz",
      "integrity": "sha512-kHxr2zZpYtdmrN1qDjrrX/Z1rR1kG8Dx+gkpK1G4eXmvXswmcE1hTWBWYUzlraYw1/yZp6YuDY77YtvbN0dmDA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "shebang-regex": "^3.0.0"
      },
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/shebang-regex": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/shebang-regex/-/shebang-regex-3.0.0.tgz",
      "integrity": "sha512-7++dFhtcx3353uBaq8DDR4NuxBetBzC7ZQOhmTQInHEd6bSrXdiEyzCvG07Z44UYdLShWUyXt5M/yhz8ekcb1A==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/shiki": {
      "version": "4.6.0",
      "resolved": "https://registry.npmjs.org/shiki/-/shiki-4.6.0.tgz",
      "integrity": "sha512-imjLsVHgPuWhvpU3P+zOekvMYqnel7QmKsFC4Sn0fCuAvaaalBsxwKEsrU8Ko5BdFnZA6Go/8a0RzahS634UgA==",
      "license": "MIT",
      "dependencies": {
        "@shikijs/core": "4.6.0",
        "@shikijs/engine-javascript": "4.6.0",
        "@shikijs/engine-oniguruma": "4.6.0",
        "@shikijs/langs": "4.6.0",
        "@shikijs/themes": "4.6.0",
        "@shikijs/types": "4.6.0",
        "@shikijs/vscode-textmate": "^10.1.0",
        "@types/hast": "^3.0.5"
      },
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/sisteransi": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/sisteransi/-/sisteransi-2.0.1.tgz",
      "integrity": "sha512-Xeg0ma58PRiVJnAZKotI4Re8LKcjRIvle3ynYviPguyb7NVYgMqnhCf0zQxxkKj26vxL0ZPsC9cicDyRDeZbwA==",
      "license": "MIT",
      "engines": {
        "node": ">=20"
      }
    },
    "node_modules/smol-toml": {
      "version": "1.9.1",
      "resolved": "https://registry.npmjs.org/smol-toml/-/smol-toml-1.9.1.tgz",
      "integrity": "sha512-j7WyPdf0CJoutMzMoPLF/bVXHtKZIT9Rb4eGeEbWw8X2t5oirjPgpL+OpaENZrILYaXqYwnVH+qgUwVbl+pUJQ==",
      "license": "BSD-3-Clause",
      "engines": {
        "node": ">= 18"
      },
      "funding": {
        "url": "https://github.com/sponsors/cyyynthia"
      }
    },
    "node_modules/source-map-js": {
      "version": "1.3.0",
      "resolved": "https://registry.npmjs.org/source-map-js/-/source-map-js-1.3.0.tgz",
      "integrity": "sha512-pdUVfIWcK0kCgK831ibqkZDcL7I9zljjOu0TQFnA+fiQ6y1CYqYB7RkTOHHO45FGMg5P/Mvk/+4ToQ7gAYAL5Q==",
      "license": "BSD-3-Clause",
      "engines": {
        "node": ">=6.0.0"
      }
    },
    "node_modules/space-separated-tokens": {
      "version": "2.0.2",
      "resolved": "https://registry.npmjs.org/space-separated-tokens/-/space-separated-tokens-2.0.2.tgz",
      "integrity": "sha512-PEGlAwrG8yXGXRjW32fGbg66JAlOAwbObuqVoJpv/mRgoWDQfgH1wDPvtzWyUSNAXBGSk8h755YDbbcEy3SH2Q==",
      "license": "MIT",
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    },
    "node_modules/std-env": {
      "version": "4.3.0",
      "resolved": "https://registry.npmjs.org/std-env/-/std-env-4.3.0.tgz",
      "integrity": "sha512-OtU/EgQ1kIm5KwqQpBC6ZEMXrZRui11w8zgfTWp8cdO9B8OaPsbA8bTHO2P+HNo1VlUTGMVBwPhydu6poeXiag==",
      "license": "MIT"
    },
    "node_modules/string-width": {
      "version": "7.2.0",
      "resolved": "https://registry.npmjs.org/string-width/-/string-width-7.2.0.tgz",
      "integrity": "sha512-tsaTIkKW9b4N+AEj+SVA+WhJzV7/zMhcSu78mLKWSk7cXMOSHsBKFWUs0fWwq8QyK3MgJBQRX6Gbi4kYbdvGkQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "emoji-regex": "^10.3.0",
        "get-east-asian-width": "^1.0.0",
        "strip-ansi": "^7.1.0"
      },
      "engines": {
        "node": ">=18"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/stringify-entities": {
      "version": "4.0.5",
      "resolved": "https://registry.npmjs.org/stringify-entities/-/stringify-entities-4.0.5.tgz",
      "integrity": "sha512-jNuI2fNNw5ecxrWmgm90R3iH0Kc/94AQwoQWoSUYphWzvmUA2pjFG34H56Z7Z3FkvH3FpYwwewKAa97oQnPFhw==",
      "license": "MIT",
      "dependencies": {
        "character-entities-html4": "^2.0.0",
        "character-entities-legacy": "^3.0.0"
      },
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    },
    "node_modules/strip-ansi": {
      "version": "7.2.0",
      "resolved": "https://registry.npmjs.org/strip-ansi/-/strip-ansi-7.2.0.tgz",
      "integrity": "sha512-yDPMNjp4WyfYBkHnjIRLfca1i6KMyGCtsVgoKe/z1+6vukgaENdgGBZt+ZmKPc4gavvEZ5OgHfHdrazhgNyG7w==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ansi-regex": "^6.2.2"
      },
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/chalk/strip-ansi?sponsor=1"
      }
    },
    "node_modules/svgo": {
      "version": "4.1.0",
      "resolved": "https://registry.npmjs.org/svgo/-/svgo-4.1.0.tgz",
      "integrity": "sha512-bkxnTg1kSU0guhIBmibA6UUhrQmPVA1XsQLN+ylCd+UWzbnLkySOcXpyk1mrl05f+pcaCx2eHb+sp6BgMZWX+Q==",
      "license": "MIT",
      "dependencies": {
        "commander": "^11.1.0",
        "css-select": "^6.0.0",
        "css-tree": "^3.0.1",
        "css-what": "^7.0.0",
        "csso": "^5.0.5",
        "picocolors": "^1.1.1",
        "sax": "1.6.1"
      },
      "bin": {
        "svgo": "bin/svgo.js"
      },
      "engines": {
        "node": ">=16"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/svgo"
      }
    },
    "node_modules/synckit": {
      "version": "0.12.3",
      "resolved": "https://registry.npmjs.org/synckit/-/synckit-0.12.3.tgz",
      "integrity": "sha512-U+/AXT6LWsxnj2vz9HeUuPWBNgdWxjyIEjEPdbJARC9txmgPzo2VEdqnFo4hHaNyMPtycyVJrSaQYeQv/PoyyA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@dual-bundle/import-meta-resolve": "^4.2.1",
        "@pkgr/core": "^0.3.6"
      },
      "engines": {
        "node": "^14.18.0 || >=16.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/synckit"
      }
    },
    "node_modules/tiny-inflate": {
      "version": "1.0.3",
      "resolved": "https://registry.npmjs.org/tiny-inflate/-/tiny-inflate-1.0.3.tgz",
      "integrity": "sha512-pkY1fj1cKHb2seWDy0B16HeWyczlJA9/WW3u3c4z/NiWDsO3DOU5D7nhTLE9CF0yXv/QZFY7sEJmj24dK+Rrqw==",
      "license": "MIT"
    },
    "node_modules/tinyclip": {
      "version": "1.0.3",
      "resolved": "https://registry.npmjs.org/tinyclip/-/tinyclip-1.0.3.tgz",
      "integrity": "sha512-nTv2raKFMzGG6JJp0lpNDsRPdfFE6UHlu2rVEjXo8vkx1ZS3LW2CVXqIaLu8xZlu+6tbFs9V58Qc/Jmk/Ii7wA==",
      "license": "MIT",
      "engines": {
        "node": "^16.14.0 || >= 17.3.0"
      }
    },
    "node_modules/tinyexec": {
      "version": "1.5.0",
      "resolved": "https://registry.npmjs.org/tinyexec/-/tinyexec-1.5.0.tgz",
      "integrity": "sha512-3ceVRkbEofk74zXCqiwhSlbxt62E8qveDnmC7Fn1d9FZ1cIgk1/fcZWzq+vBpWg+GRpQ8jbzDCFS/ZasEbkp6w==",
      "license": "MIT",
      "engines": {
        "node": ">=18"
      }
    },
    "node_modules/tinyglobby": {
      "version": "0.2.17",
      "resolved": "https://registry.npmjs.org/tinyglobby/-/tinyglobby-0.2.17.tgz",
      "integrity": "sha512-wXR/dYpcqKmfWpEdZjiKJOwCNFndD0DMnrW/cYjVGttEkBfVgcLFHoNrlj47mjOVic9yyNu65alsgF4NQyTa2g==",
      "license": "MIT",
      "dependencies": {
        "fdir": "^6.5.0",
        "picomatch": "^4.0.4"
      },
      "engines": {
        "node": ">=12.0.0"
      },
      "funding": {
        "url": "https://github.com/sponsors/SuperchupuDev"
      }
    },
    "node_modules/tinyps": {
      "version": "0.5.2",
      "resolved": "https://registry.npmjs.org/tinyps/-/tinyps-0.5.2.tgz",
      "integrity": "sha512-sYhvdbpuo2rGE7u/jPUMiZz4H2LCaOodUtRD9ot4DLNFQbr884g9zozoJnxLI+1r4hXqWkmdHUl8Yig2Rllxxw==",
      "license": "MIT"
    },
    "node_modules/trim-lines": {
      "version": "3.0.1",
      "resolved": "https://registry.npmjs.org/trim-lines/-/trim-lines-3.0.1.tgz",
      "integrity": "sha512-kRj8B+YHZCc9kQYdWfJB2/oUl9rA99qbowYYBtr4ui4mZyAQ2JpvVBd/6U2YloATfqBhBTSMhTpgBHtU0Mf3Rg==",
      "license": "MIT",
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    },
    "node_modules/trough": {
      "version": "2.2.0",
      "resolved": "https://registry.npmjs.org/trough/-/trough-2.2.0.tgz",
      "integrity": "sha512-tmMpK00BjZiUyVyvrBK7knerNgmgvcV/KLVyuma/SC+TQN167GrMRciANTz09+k3zW8L8t60jWO1GpfkZdjTaw==",
      "license": "MIT",
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    },
    "node_modules/ts-api-utils": {
      "version": "2.5.0",
      "resolved": "https://registry.npmjs.org/ts-api-utils/-/ts-api-utils-2.5.0.tgz",
      "integrity": "sha512-OJ/ibxhPlqrMM0UiNHJ/0CKQkoKF243/AEmplt3qpRgkW8VG7IfOS41h7V8TjITqdByHzrjcS/2si+y4lIh8NA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=18.12"
      },
      "peerDependencies": {
        "typescript": ">=4.8.4"
      }
    },
    "node_modules/tslib": {
      "version": "2.9.1",
      "resolved": "https://registry.npmjs.org/tslib/-/tslib-2.9.1.tgz",
      "integrity": "sha512-a4Ux9VKuIMHsOS7ENbEq6hK2ZGYIT27Rtl0E4eD9KqwxhKiQeMZE/9xb3IdYwWaSOyIBQLExhQgXDTYoiCxnWA==",
      "devOptional": true,
      "license": "0BSD"
    },
    "node_modules/type-check": {
      "version": "0.4.0",
      "resolved": "https://registry.npmjs.org/type-check/-/type-check-0.4.0.tgz",
      "integrity": "sha512-XleUoc9uwGXqjWwXaUTZAmzMcFZ5858QA2vvx1Ur5xIcixXIP+8LnFDgRplU30us6teqdlskFfu+ae4K79Ooew==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "prelude-ls": "^1.2.1"
      },
      "engines": {
        "node": ">= 0.8.0"
      }
    },
    "node_modules/typesafe-path": {
      "version": "0.2.2",
      "resolved": "https://registry.npmjs.org/typesafe-path/-/typesafe-path-0.2.2.tgz",
      "integrity": "sha512-OJabfkAg1WLZSqJAJ0Z6Sdt3utnbzr/jh+NAHoyWHJe8CMSy79Gm085094M9nvTPy22KzTVn5Zq5mbapCI/hPA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/typescript": {
      "version": "5.9.3",
      "resolved": "https://registry.npmjs.org/typescript/-/typescript-5.9.3.tgz",
      "integrity": "sha512-jl1vZzPDinLr9eUt3J/t7V6FgNEw9QjvBPdysz9KfQDD41fQrC2Y4vKQdiaUpFT4bXlb1RHhLpp8wtm6M5TgSw==",
      "dev": true,
      "license": "Apache-2.0",
      "bin": {
        "tsc": "bin/tsc",
        "tsserver": "bin/tsserver"
      },
      "engines": {
        "node": ">=14.17"
      }
    },
    "node_modules/typescript-auto-import-cache": {
      "version": "0.3.6",
      "resolved": "https://registry.npmjs.org/typescript-auto-import-cache/-/typescript-auto-import-cache-0.3.6.tgz",
      "integrity": "sha512-RpuHXrknHdVdK7wv/8ug3Fr0WNsNi5l5aB8MYYuXhq2UH5lnEB1htJ1smhtD5VeCsGr2p8mUDtd83LCQDFVgjQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "semver": "^7.3.8"
      }
    },
    "node_modules/ufo": {
      "version": "1.6.4",
      "resolved": "https://registry.npmjs.org/ufo/-/ufo-1.6.4.tgz",
      "integrity": "sha512-JFNbkD1Svwe0KvGi8GOeLcP4kAWQ609twvCdcHxq1oSL8svv39ZuSvajcD8B+5D0eL4+s1Is2D/O6KN3qcTeRA==",
      "license": "MIT"
    },
    "node_modules/ultrahtml": {
      "version": "1.7.0",
      "resolved": "https://registry.npmjs.org/ultrahtml/-/ultrahtml-1.7.0.tgz",
      "integrity": "sha512-2xRd0VHoAQE4M+vF/DvFFB7pUV0ZxTW1TLi7lHQWnF/Sb5TPeEUV/l+hxcNnGO00ZXGnR0voCMmYRKQf+rvJ2g==",
      "license": "MIT"
    },
    "node_modules/uncrypto": {
      "version": "0.1.3",
      "resolved": "https://registry.npmjs.org/uncrypto/-/uncrypto-0.1.3.tgz",
      "integrity": "sha512-Ql87qFHB3s/De2ClA9e0gsnS6zXG27SkTiSJwjCc9MebbfapQfuPzumMIUMi38ezPZVNFcHI9sUIepeQfw8J8Q==",
      "license": "MIT"
    },
    "node_modules/undici": {
      "version": "8.14.1",
      "resolved": "https://registry.npmjs.org/undici/-/undici-8.14.1.tgz",
      "integrity": "sha512-mZ8eZekRw1Cv94xAigmXNwZJqvLz8VSt4w61TYkf61twqjTMog818vNzOIbnnuUeyWE5VrKQHG3607WVwRHEGQ==",
      "license": "MIT",
      "engines": {
        "node": ">=22.19.0"
      }
    },
    "node_modules/unified": {
      "version": "11.0.5",
      "resolved": "https://registry.npmjs.org/unified/-/unified-11.0.5.tgz",
      "integrity": "sha512-xKvGhPWw3k84Qjh8bI3ZeJjqnyadK+GEFtazSfZv/rKeTkTjOJho6mFqh2SM96iIcZokxiOpg78GazTSg8+KHA==",
      "license": "MIT",
      "dependencies": {
        "@types/unist": "^3.0.0",
        "bail": "^2.0.0",
        "devlop": "^1.0.0",
        "extend": "^3.0.0",
        "is-plain-obj": "^4.0.0",
        "trough": "^2.0.0",
        "vfile": "^6.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/unifont": {
      "version": "1.0.3",
      "resolved": "https://registry.npmjs.org/unifont/-/unifont-1.0.3.tgz",
      "integrity": "sha512-XGnEwj5sWdCbiBX01mWLSBncS0yMRjnLygau3IfdOlfjMacNIQvTGW4VH7pWBq+gGWArfSef/CensMLjMmIr/A==",
      "license": "MIT",
      "dependencies": {
        "css-tree": "^3.1.0",
        "fnv1a-64": "^0.1.2",
        "std-env": "^4.2.0",
        "undici": "^8.0.0"
      }
    },
    "node_modules/unist-util-is": {
      "version": "6.0.1",
      "resolved": "https://registry.npmjs.org/unist-util-is/-/unist-util-is-6.0.1.tgz",
      "integrity": "sha512-LsiILbtBETkDz8I9p1dQ0uyRUWuaQzd/cuEeS1hoRSyW5E5XGmTzlwY1OrNzzakGowI9Dr/I8HVaw4hTtnxy8g==",
      "license": "MIT",
      "dependencies": {
        "@types/unist": "^3.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/unist-util-position": {
      "version": "5.0.0",
      "resolved": "https://registry.npmjs.org/unist-util-position/-/unist-util-position-5.0.0.tgz",
      "integrity": "sha512-fucsC7HjXvkB5R3kTCO7kUjRdrS0BJt3M/FPxmHMBOm8JQi2BsHAHFsy27E0EolP8rp0NzXsJ+jNPyDWvOJZPA==",
      "license": "MIT",
      "dependencies": {
        "@types/unist": "^3.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/unist-util-stringify-position": {
      "version": "4.0.0",
      "resolved": "https://registry.npmjs.org/unist-util-stringify-position/-/unist-util-stringify-position-4.0.0.tgz",
      "integrity": "sha512-0ASV06AAoKCDkS2+xw5RXJywruurpbC4JZSm7nr7MOt1ojAzvyyaO+UxZf18j8FCF6kmzCZKcAgN/yu2gm2XgQ==",
      "license": "MIT",
      "dependencies": {
        "@types/unist": "^3.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/unist-util-visit": {
      "version": "5.2.0",
      "resolved": "https://registry.npmjs.org/unist-util-visit/-/unist-util-visit-5.2.0.tgz",
      "integrity": "sha512-fpsYs/VVoZxfGY9/j3FQpZmN8wdLJaV1Pt38AaJNZu9uKIHcFU3halCdBveEq1HGKO1OEfJY65w1zvoFV1b3qQ==",
      "license": "MIT",
      "dependencies": {
        "@types/unist": "^3.0.0",
        "unist-util-is": "^6.0.0",
        "unist-util-visit-parents": "^6.1.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/unist-util-visit-parents": {
      "version": "6.1.0",
      "resolved": "https://registry.npmjs.org/unist-util-visit-parents/-/unist-util-visit-parents-6.1.0.tgz",
      "integrity": "sha512-vKXxz6O38sKDj1mtx/k2cWvkkFBuYGx6uGrlzBkVeWCRF/F8sdI0j3Wbkz/5rVNRRuVc8UrgRdbCxNhmYXgP3w==",
      "license": "MIT",
      "dependencies": {
        "@types/unist": "^3.0.0",
        "unist-util-is": "^6.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/unstorage": {
      "version": "1.17.6",
      "resolved": "https://registry.npmjs.org/unstorage/-/unstorage-1.17.6.tgz",
      "integrity": "sha512-gjKtcmn/KwZuJZO9o2sc0esAQnhmTw0LviDHwevTXbJMYs0dRTp8ZEEWXHU0vTpzbN3cA0yxlTeyXssMp3zDqw==",
      "license": "MIT",
      "dependencies": {
        "anymatch": "^3.1.3",
        "chokidar": "^5.0.0",
        "destr": "^2.0.5",
        "h3": "^1.15.11",
        "lru-cache": "^11.5.3",
        "node-fetch-native": "^1.6.7",
        "ofetch": "^1.5.1",
        "ufo": "^1.6.4"
      },
      "peerDependencies": {
        "@azure/app-configuration": "^1.8.0",
        "@azure/cosmos": "^4.2.0",
        "@azure/data-tables": "^13.3.0",
        "@azure/identity": "^4.6.0",
        "@azure/keyvault-secrets": "^4.9.0",
        "@azure/storage-blob": "^12.26.0",
        "@capacitor/preferences": "^6 || ^7 || ^8",
        "@deno/kv": ">=0.9.0",
        "@netlify/blobs": "^6.5.0 || ^7.0.0 || ^8.1.0 || ^9.0.0 || ^10.0.0 || ^11.0.0",
        "@planetscale/database": "^1.19.0",
        "@upstash/redis": "^1.34.3",
        "@vercel/blob": ">=0.27.1",
        "@vercel/functions": "^2.2.12 || ^3.0.0",
        "@vercel/kv": "^1 || ^2 || ^3",
        "aws4fetch": "^1.0.20",
        "db0": ">=0.2.1",
        "idb-keyval": "^6.2.1",
        "ioredis": "^5.4.2",
        "uploadthing": "^7.4.4"
      },
      "peerDependenciesMeta": {
        "@azure/app-configuration": {
          "optional": true
        },
        "@azure/cosmos": {
          "optional": true
        },
        "@azure/data-tables": {
          "optional": true
        },
        "@azure/identity": {
          "optional": true
        },
        "@azure/keyvault-secrets": {
          "optional": true
        },
        "@azure/storage-blob": {
          "optional": true
        },
        "@capacitor/preferences": {
          "optional": true
        },
        "@deno/kv": {
          "optional": true
        },
        "@netlify/blobs": {
          "optional": true
        },
        "@planetscale/database": {
          "optional": true
        },
        "@upstash/redis": {
          "optional": true
        },
        "@vercel/blob": {
          "optional": true
        },
        "@vercel/functions": {
          "optional": true
        },
        "@vercel/kv": {
          "optional": true
        },
        "aws4fetch": {
          "optional": true
        },
        "db0": {
          "optional": true
        },
        "idb-keyval": {
          "optional": true
        },
        "ioredis": {
          "optional": true
        },
        "uploadthing": {
          "optional": true
        }
      }
    },
    "node_modules/uri-js": {
      "version": "4.4.1",
      "resolved": "https://registry.npmjs.org/uri-js/-/uri-js-4.4.1.tgz",
      "integrity": "sha512-7rKUyy33Q1yc98pQ1DAmLtwX109F7TIfWlW1Ydo8Wl1ii1SeHieeh0HHfPeL2fMXK6z0s8ecKs9frCuLJvndBg==",
      "dev": true,
      "license": "BSD-2-Clause",
      "dependencies": {
        "punycode": "^2.1.0"
      }
    },
    "node_modules/util-deprecate": {
      "version": "1.0.2",
      "resolved": "https://registry.npmjs.org/util-deprecate/-/util-deprecate-1.0.2.tgz",
      "integrity": "sha512-EPD5q1uXyFxJpCrLnCc1nHnq3gOa6DZBocAIiI2TaSCA7VCJ1UJDMagCzIkXNsUYfD1daK//LTEQ8xiIbrHtcw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/verkit": {
      "version": "0.5.0",
      "resolved": "https://registry.npmjs.org/verkit/-/verkit-0.5.0.tgz",
      "integrity": "sha512-u4J1hr6Y+C/hit34GwL3eIcUf3wngT8TlYUjK7tk0jxydKLAq3sYvifjdTDA6U3KCKRcQCQDGf/srjxfZF3l7g==",
      "license": "MIT",
      "engines": {
        "node": ">=18.12.0"
      },
      "funding": {
        "url": "https://github.com/sponsors/sxzz"
      }
    },
    "node_modules/vfile": {
      "version": "6.0.3",
      "resolved": "https://registry.npmjs.org/vfile/-/vfile-6.0.3.tgz",
      "integrity": "sha512-KzIbH/9tXat2u30jf+smMwFCsno4wHVdNmzFyL+T/L3UGqqk6JKfVqOFOZEpZSHADH1k40ab6NUIXZq422ov3Q==",
      "license": "MIT",
      "dependencies": {
        "@types/unist": "^3.0.0",
        "vfile-message": "^4.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/vfile-message": {
      "version": "4.0.4",
      "resolved": "https://registry.npmjs.org/vfile-message/-/vfile-message-4.0.4.tgz",
      "integrity": "sha512-66ycRswIkNmHH9PHku7ADtv5RVwgIrOcuv3J8Svz6h4qgGRrKVa+9/neuKyJZUXyOpYwLTvS+whZ4R2urHHgQg==",
      "license": "MIT",
      "dependencies": {
        "@types/unist": "^3.0.0",
        "unist-util-stringify-position": "^4.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/unified"
      }
    },
    "node_modules/vite": {
      "version": "8.4.1",
      "resolved": "https://registry.npmjs.org/vite/-/vite-8.4.1.tgz",
      "integrity": "sha512-2bl8n3+GkKBKQQR8CZC+t+3NvjWCBNh9S0Dbfu7hr7+Jjeg71jcZk7uKF6mo8GZXjIws+Nl6jhvAfHUO320VuQ==",
      "license": "MIT",
      "dependencies": {
        "lightningcss": "^1.33.0",
        "picomatch": "^4.0.7",
        "postcss": "^8.5.34",
        "rolldown": "~1.3.4",
        "tinyglobby": "^0.2.17"
      },
      "bin": {
        "vite": "bin/vite.js"
      },
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      },
      "funding": {
        "url": "https://github.com/vitejs/vite?sponsor=1"
      },
      "optionalDependencies": {
        "fsevents": "~2.3.3",
        "napi-windows-process-start-time": "^0.1.0"
      },
      "peerDependencies": {
        "@types/node": "^20.19.0 || >=22.12.0",
        "@vitejs/devtools": "^0.7.1 || ^0.8.0",
        "esbuild": "^0.27.0 || ^0.28.0",
        "jiti": ">=1.21.0",
        "less": "^4.0.0",
        "sass": "^1.70.0",
        "sass-embedded": "^1.70.0",
        "stylus": ">=0.54.8",
        "sugarss": "^5.0.0",
        "terser": "^5.16.0",
        "tsx": "^4.8.1",
        "yaml": "^2.4.2"
      },
      "peerDependenciesMeta": {
        "@types/node": {
          "optional": true
        },
        "@vitejs/devtools": {
          "optional": true
        },
        "esbuild": {
          "optional": true
        },
        "jiti": {
          "optional": true
        },
        "less": {
          "optional": true
        },
        "sass": {
          "optional": true
        },
        "sass-embedded": {
          "optional": true
        },
        "stylus": {
          "optional": true
        },
        "sugarss": {
          "optional": true
        },
        "terser": {
          "optional": true
        },
        "tsx": {
          "optional": true
        },
        "yaml": {
          "optional": true
        }
      }
    },
    "node_modules/vitefu": {
      "version": "1.1.4",
      "resolved": "https://registry.npmjs.org/vitefu/-/vitefu-1.1.4.tgz",
      "integrity": "sha512-qbEIDswfXH3x3IYRMScl/bf1AVW0dn7Z8qkr7g7nohkusfuC7tcFa7t5EoTOz60AunosLM9sDrDjHxsX+Up+CQ==",
      "license": "MIT",
      "workspaces": [
        "tests/deps/*",
        "tests/projects/*",
        "tests/projects/workspace/packages/*"
      ],
      "peerDependencies": {
        "vite": "^3.0.0 || ^4.0.0 || ^5.0.0 || ^6.0.0 || ^7.0.0 || ^8.0.0"
      },
      "peerDependenciesMeta": {
        "vite": {
          "optional": true
        }
      }
    },
    "node_modules/volar-service-css": {
      "version": "0.0.71",
      "resolved": "https://registry.npmjs.org/volar-service-css/-/volar-service-css-0.0.71.tgz",
      "integrity": "sha512-wRRFt9BpjMKCazcgOh67MSjUjiWUCAh99DyYSDIOTuxaRjEtDC7PpB0k1Y1wbJIW/pVtMUSVbpPo3UGSm0Byxw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "vscode-css-languageservice": "^6.3.0",
        "vscode-languageserver-textdocument": "^1.0.11",
        "vscode-uri": "^3.0.8"
      },
      "peerDependencies": {
        "@volar/language-service": "~2.4.0"
      },
      "peerDependenciesMeta": {
        "@volar/language-service": {
          "optional": true
        }
      }
    },
    "node_modules/volar-service-emmet": {
      "version": "0.0.71",
      "resolved": "https://registry.npmjs.org/volar-service-emmet/-/volar-service-emmet-0.0.71.tgz",
      "integrity": "sha512-zqjzt6bN95e3CUstBm0PBFAJnrfz0ZAARka87fart46/gNCLLuP3Vujy8V/J8HEziTFLnfkgIASLFYPUhonJcA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@emmetio/css-parser": "^0.4.1",
        "@emmetio/html-matcher": "^1.3.0",
        "@vscode/emmet-helper": "^2.9.3",
        "vscode-uri": "^3.0.8"
      },
      "peerDependencies": {
        "@volar/language-service": "~2.4.0"
      },
      "peerDependenciesMeta": {
        "@volar/language-service": {
          "optional": true
        }
      }
    },
    "node_modules/volar-service-html": {
      "version": "0.0.71",
      "resolved": "https://registry.npmjs.org/volar-service-html/-/volar-service-html-0.0.71.tgz",
      "integrity": "sha512-e8tHPhgQ7ooLfudAEIku+kgd9pWkq3SSz8RbnQDI1+Eb8wbenkLGHqoirLqz5ORLV6wIMr2Iv08RWBG5eOcgpw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "vscode-html-languageservice": "^5.3.0",
        "vscode-languageserver-textdocument": "^1.0.11",
        "vscode-uri": "^3.0.8"
      },
      "peerDependencies": {
        "@volar/language-service": "~2.4.0"
      },
      "peerDependenciesMeta": {
        "@volar/language-service": {
          "optional": true
        }
      }
    },
    "node_modules/volar-service-prettier": {
      "version": "0.0.71",
      "resolved": "https://registry.npmjs.org/volar-service-prettier/-/volar-service-prettier-0.0.71.tgz",
      "integrity": "sha512-Rz7JVH3qD108UCdmIEiZvOBNljMt2nLFdbN8AXcDfn7xD9F5I2aCIsDVqBbXw21PsnxG0b7MfwtNF+zPS/NKUg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "vscode-uri": "^3.0.8"
      },
      "peerDependencies": {
        "@volar/language-service": "~2.4.0",
        "prettier": "^2.2 || ^3.0"
      },
      "peerDependenciesMeta": {
        "@volar/language-service": {
          "optional": true
        },
        "prettier": {
          "optional": true
        }
      }
    },
    "node_modules/volar-service-typescript": {
      "version": "0.0.71",
      "resolved": "https://registry.npmjs.org/volar-service-typescript/-/volar-service-typescript-0.0.71.tgz",
      "integrity": "sha512-yTtM/BVT6hoyEYnDtaCyAtNhdNeS/mhTTABlBOdw3NNiRBUin3IznFJpgfjer4c6RYopiPjjQjc9VFhxVl1mLw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "path-browserify": "^1.0.1",
        "semver": "^7.6.2",
        "typescript-auto-import-cache": "^0.3.5",
        "vscode-languageserver-textdocument": "^1.0.11",
        "vscode-nls": "^5.2.0",
        "vscode-uri": "^3.0.8"
      },
      "peerDependencies": {
        "@volar/language-service": "~2.4.0"
      },
      "peerDependenciesMeta": {
        "@volar/language-service": {
          "optional": true
        }
      }
    },
    "node_modules/volar-service-typescript-twoslash-queries": {
      "version": "0.0.71",
      "resolved": "https://registry.npmjs.org/volar-service-typescript-twoslash-queries/-/volar-service-typescript-twoslash-queries-0.0.71.tgz",
      "integrity": "sha512-9K2k72s4n7rV9s4bX0MyjbX9iBribvKZbBJKuEmTCZfeWJXs6Yh7bGpY4eoc7UufAjvpheBqwyZCOIPBvxCv0A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "vscode-uri": "^3.0.8"
      },
      "peerDependencies": {
        "@volar/language-service": "~2.4.0"
      },
      "peerDependenciesMeta": {
        "@volar/language-service": {
          "optional": true
        }
      }
    },
    "node_modules/volar-service-yaml": {
      "version": "0.0.71",
      "resolved": "https://registry.npmjs.org/volar-service-yaml/-/volar-service-yaml-0.0.71.tgz",
      "integrity": "sha512-qYGWGuVpUTnZGu5P/CR4KLK4aIR8RrcVnmfZ2eRcj9q/I8VZCoC5yy9FtEvfNvnDp4MU17yhdJcvpQPIqhJS2Q==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "vscode-uri": "^3.0.8",
        "yaml-language-server": "~1.23.0"
      },
      "peerDependencies": {
        "@volar/language-service": "~2.4.0"
      },
      "peerDependenciesMeta": {
        "@volar/language-service": {
          "optional": true
        }
      }
    },
    "node_modules/vscode-css-languageservice": {
      "version": "6.3.10",
      "resolved": "https://registry.npmjs.org/vscode-css-languageservice/-/vscode-css-languageservice-6.3.10.tgz",
      "integrity": "sha512-eq5N9Er3fC4vA9zd9EFhyBG90wtCCuXgRSpAndaOgXMh1Wgep5lBgRIeDgjZBW9pa+332yC9+49cZMW8jcL3MA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@vscode/l10n": "^0.0.18",
        "vscode-languageserver-textdocument": "^1.0.12",
        "vscode-languageserver-types": "3.17.5",
        "vscode-uri": "^3.1.0"
      }
    },
    "node_modules/vscode-css-languageservice/node_modules/vscode-languageserver-types": {
      "version": "3.17.5",
      "resolved": "https://registry.npmjs.org/vscode-languageserver-types/-/vscode-languageserver-types-3.17.5.tgz",
      "integrity": "sha512-Ld1VelNuX9pdF39h2Hgaeb5hEZM2Z3jUrrMgWQAu82jMtZp7p3vJT3BzToKtZI7NgQssZje5o0zryOrhQvzQAg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/vscode-html-languageservice": {
      "version": "5.6.2",
      "resolved": "https://registry.npmjs.org/vscode-html-languageservice/-/vscode-html-languageservice-5.6.2.tgz",
      "integrity": "sha512-ulCrSnFnfQ16YzvwnYUgEbUEl/ZG7u2eV27YhvLObSHKkb8fw1Z9cgsnUwjTEeDIdJDoTDTDpxuhQwoenoLNMg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@vscode/l10n": "^0.0.18",
        "vscode-languageserver-textdocument": "^1.0.12",
        "vscode-languageserver-types": "^3.17.5",
        "vscode-uri": "^3.1.0"
      }
    },
    "node_modules/vscode-json-languageservice": {
      "version": "4.1.8",
      "resolved": "https://registry.npmjs.org/vscode-json-languageservice/-/vscode-json-languageservice-4.1.8.tgz",
      "integrity": "sha512-0vSpg6Xd9hfV+eZAaYN63xVVMOTmJ4GgHxXnkLCh+9RsQBkWKIghzLhW2B9ebfG+LQQg8uLtsQ2aUKjTgE+QOg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "jsonc-parser": "^3.0.0",
        "vscode-languageserver-textdocument": "^1.0.1",
        "vscode-languageserver-types": "^3.16.0",
        "vscode-nls": "^5.0.0",
        "vscode-uri": "^3.0.2"
      },
      "engines": {
        "npm": ">=7.0.0"
      }
    },
    "node_modules/vscode-json-languageservice/node_modules/jsonc-parser": {
      "version": "3.3.1",
      "resolved": "https://registry.npmjs.org/jsonc-parser/-/jsonc-parser-3.3.1.tgz",
      "integrity": "sha512-HUgH65KyejrUFPvHFPbqOY0rsFip3Bo5wb4ngvdi1EpCYWUQDC5V+Y7mZws+DLkr4M//zQJoanu1SP+87Dv1oQ==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/vscode-jsonrpc": {
      "version": "10.0.2",
      "resolved": "https://registry.npmjs.org/vscode-jsonrpc/-/vscode-jsonrpc-10.0.2.tgz",
      "integrity": "sha512-U6K7wa1t8jTZf7eoHJLKSNdHE0oi9r/+/4TSXWPSLQ2FSQVMYLR5TvzQHrYjwW/lLjq0eTm+pi8vWz4jSV7o4w==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=14.17.0"
      }
    },
    "node_modules/vscode-languageserver": {
      "version": "9.0.1",
      "resolved": "https://registry.npmjs.org/vscode-languageserver/-/vscode-languageserver-9.0.1.tgz",
      "integrity": "sha512-woByF3PDpkHFUreUa7Hos7+pUWdeWMXRd26+ZX2A8cFx6v/JPTtd4/uN0/jB6XQHYaOlHbio03NTHCqrgG5n7g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "vscode-languageserver-protocol": "3.17.5"
      },
      "bin": {
        "installServerIntoExtension": "bin/installServerIntoExtension"
      }
    },
    "node_modules/vscode-languageserver-protocol": {
      "version": "3.18.7",
      "resolved": "https://registry.npmjs.org/vscode-languageserver-protocol/-/vscode-languageserver-protocol-3.18.7.tgz",
      "integrity": "sha512-5oItSZDTTehe0zXzwJCFUMso6RfUb2FWVTFfQxAesV3nTbkY1hjW3O6q8872M9TACEXFcALaU5xU37sGudYI8g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "vscode-jsonrpc": "10.0.2",
        "vscode-languageserver-types": "3.18.6"
      }
    },
    "node_modules/vscode-languageserver-textdocument": {
      "version": "1.0.16",
      "resolved": "https://registry.npmjs.org/vscode-languageserver-textdocument/-/vscode-languageserver-textdocument-1.0.16.tgz",
      "integrity": "sha512-qeNEuOi9a3qkqRf7Gfez2WL2VwlBTLCNekHBGO9kxPVUp9XuY15yfTJ9jwvOwKI0I2MhUUfZq95NSp+LK1CLQg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/vscode-languageserver-types": {
      "version": "3.18.6",
      "resolved": "https://registry.npmjs.org/vscode-languageserver-types/-/vscode-languageserver-types-3.18.6.tgz",
      "integrity": "sha512-DEDtik4YupS+nOg4JxqJ2H5ec/m4tTD9a5mGcBVGYkQKZQo1AIF3ZToiP8+A0kUzyhyqX5dMnPDEnhtmzts7GA==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/vscode-languageserver/node_modules/vscode-jsonrpc": {
      "version": "8.2.0",
      "resolved": "https://registry.npmjs.org/vscode-jsonrpc/-/vscode-jsonrpc-8.2.0.tgz",
      "integrity": "sha512-C+r0eKJUIfiDIfwJhria30+TYWPtuHJXHtI7J0YlOmKAo7ogxP20T0zxB7HZQIFhIyvoBPwWskjxrvAtfjyZfA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=14.0.0"
      }
    },
    "node_modules/vscode-languageserver/node_modules/vscode-languageserver-protocol": {
      "version": "3.17.5",
      "resolved": "https://registry.npmjs.org/vscode-languageserver-protocol/-/vscode-languageserver-protocol-3.17.5.tgz",
      "integrity": "sha512-mb1bvRJN8SVznADSGWM9u/b07H7Ecg0I3OgXDuLdn307rl/J3A9YD6/eYOssqhecL27hK1IPZAsaqh00i/Jljg==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "vscode-jsonrpc": "8.2.0",
        "vscode-languageserver-types": "3.17.5"
      }
    },
    "node_modules/vscode-languageserver/node_modules/vscode-languageserver-types": {
      "version": "3.17.5",
      "resolved": "https://registry.npmjs.org/vscode-languageserver-types/-/vscode-languageserver-types-3.17.5.tgz",
      "integrity": "sha512-Ld1VelNuX9pdF39h2Hgaeb5hEZM2Z3jUrrMgWQAu82jMtZp7p3vJT3BzToKtZI7NgQssZje5o0zryOrhQvzQAg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/vscode-nls": {
      "version": "5.2.0",
      "resolved": "https://registry.npmjs.org/vscode-nls/-/vscode-nls-5.2.0.tgz",
      "integrity": "sha512-RAaHx7B14ZU04EU31pT+rKz2/zSl7xMsfIZuo8pd+KZO6PXtQmpevpq3vxvWNcrGbdmhM/rr5Uw5Mz+NBfhVng==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/vscode-uri": {
      "version": "3.2.0",
      "resolved": "https://registry.npmjs.org/vscode-uri/-/vscode-uri-3.2.0.tgz",
      "integrity": "sha512-m2gXo3bn0G1kT9InzMf07fTbqMbGtyckj3bH5ktLO+1Ssv+yiATZ4dhwaQv9UZWxJh6E9IFGnQyjgWVDWVBDrg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/which": {
      "version": "2.0.2",
      "resolved": "https://registry.npmjs.org/which/-/which-2.0.2.tgz",
      "integrity": "sha512-BLI3Tl1TW3Pvl70l3yq3Y64i+awpwXqsGBYWkkqMtnbXgrMD+yj7rhW0kuEDxzJaYXGjEW5ogapKNMEKNMjibA==",
      "dev": true,
      "license": "ISC",
      "dependencies": {
        "isexe": "^2.0.0"
      },
      "bin": {
        "node-which": "bin/node-which"
      },
      "engines": {
        "node": ">= 8"
      }
    },
    "node_modules/word-wrap": {
      "version": "1.2.5",
      "resolved": "https://registry.npmjs.org/word-wrap/-/word-wrap-1.2.5.tgz",
      "integrity": "sha512-BN22B5eaMMI9UMtjrGd5g5eCYPpCPDUy0FJXbYsaT5zYxjFOckS53SQDE3pWkVoWpHXVb3BrYcEN4Twa55B5cA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/wrap-ansi": {
      "version": "9.0.2",
      "resolved": "https://registry.npmjs.org/wrap-ansi/-/wrap-ansi-9.0.2.tgz",
      "integrity": "sha512-42AtmgqjV+X1VpdOfyTGOYRi0/zsoLqtXQckTmqTeybT+BDIbM/Guxo7x3pE2vtpr1ok6xRqM9OpBe+Jyoqyww==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "ansi-styles": "^6.2.1",
        "string-width": "^7.0.0",
        "strip-ansi": "^7.1.0"
      },
      "engines": {
        "node": ">=18"
      },
      "funding": {
        "url": "https://github.com/chalk/wrap-ansi?sponsor=1"
      }
    },
    "node_modules/xxhash-wasm": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/xxhash-wasm/-/xxhash-wasm-1.1.0.tgz",
      "integrity": "sha512-147y/6YNh+tlp6nd/2pWq38i9h6mz/EuQ6njIrmW8D1BS5nCqs0P6DG+m6zTGnNz5I+uhZ0SHxBs9BsPrwcKDA==",
      "license": "MIT"
    },
    "node_modules/y18n": {
      "version": "5.0.8",
      "resolved": "https://registry.npmjs.org/y18n/-/y18n-5.0.8.tgz",
      "integrity": "sha512-0pfFzegeDWJHJIAmTLRP2DwHjdF5s7jo9tuztdQxAhINCdvS+3nGINqPd00AphqJR/0LhANUS6/+7SCb98YOfA==",
      "dev": true,
      "license": "ISC",
      "engines": {
        "node": ">=10"
      }
    },
    "node_modules/yaml": {
      "version": "2.9.1",
      "resolved": "https://registry.npmjs.org/yaml/-/yaml-2.9.1.tgz",
      "integrity": "sha512-3NxN8+78OdzbT7C/WjGsyfPAtJaN3FNDsWxv7Y7mcDsT/oOmgW8BpyQQFFBnvZE3j9Y2Sdz1ULFLezL7Eb2yFw==",
      "license": "ISC",
      "bin": {
        "yaml": "bin.mjs"
      },
      "engines": {
        "node": ">= 14.6"
      },
      "funding": {
        "url": "https://github.com/sponsors/eemeli"
      }
    },
    "node_modules/yaml-language-server": {
      "version": "1.23.0",
      "resolved": "https://registry.npmjs.org/yaml-language-server/-/yaml-language-server-1.23.0.tgz",
      "integrity": "sha512-3qVyCOexLCWw06PQa5kRPwvMWMZ/eZeCRWUvgD6a0OkqL/4iCnxy2WumbWifa937Uo5xhyWJ0uxlU39ljhNh7A==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@vscode/l10n": "^0.0.18",
        "ajv": "^8.17.1",
        "ajv-draft-04": "^1.0.0",
        "ajv-i18n": "^4.2.0",
        "prettier": "^3.8.1",
        "request-light": "^0.5.7",
        "vscode-json-languageservice": "4.1.8",
        "vscode-languageserver": "^9.0.0",
        "vscode-languageserver-textdocument": "^1.0.1",
        "vscode-languageserver-types": "^3.16.0",
        "vscode-uri": "^3.0.2",
        "yaml": "2.8.3"
      },
      "bin": {
        "yaml-language-server": "bin/yaml-language-server"
      }
    },
    "node_modules/yaml-language-server/node_modules/ajv": {
      "version": "8.20.0",
      "resolved": "https://registry.npmjs.org/ajv/-/ajv-8.20.0.tgz",
      "integrity": "sha512-Thbli+OlOj+iMPYFBVBfJ3OmCAnaSyNn4M1vz9T6Gka5Jt9ba/HIR56joy65tY6kx/FCF5VXNB819Y7/GUrBGA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "fast-deep-equal": "^3.1.3",
        "fast-uri": "^3.0.1",
        "json-schema-traverse": "^1.0.0",
        "require-from-string": "^2.0.2"
      },
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/epoberezkin"
      }
    },
    "node_modules/yaml-language-server/node_modules/ajv-draft-04": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/ajv-draft-04/-/ajv-draft-04-1.0.0.tgz",
      "integrity": "sha512-mv00Te6nmYbRp5DCwclxtt7yV/joXJPGS7nM+97GdxvuttCOfgI3K4U25zboyeX0O+myI8ERluxQe5wljMmVIw==",
      "dev": true,
      "license": "MIT",
      "peerDependencies": {
        "ajv": "^8.5.0"
      },
      "peerDependenciesMeta": {
        "ajv": {
          "optional": true
        }
      }
    },
    "node_modules/yaml-language-server/node_modules/ajv-i18n": {
      "version": "4.2.0",
      "resolved": "https://registry.npmjs.org/ajv-i18n/-/ajv-i18n-4.2.0.tgz",
      "integrity": "sha512-v/ei2UkCEeuKNXh8RToiFsUclmU+G57LO1Oo22OagNMENIw+Yb8eMwvHu7Vn9fmkjJyv6XclhJ8TbuigSglPkg==",
      "dev": true,
      "license": "MIT",
      "peerDependencies": {
        "ajv": "^8.0.0-beta.0"
      }
    },
    "node_modules/yaml-language-server/node_modules/json-schema-traverse": {
      "version": "1.0.0",
      "resolved": "https://registry.npmjs.org/json-schema-traverse/-/json-schema-traverse-1.0.0.tgz",
      "integrity": "sha512-NM8/P9n3XjXhIZn1lLhkFaACTOURQXjWhV4BA/RnOv8xvgqtqpAX9IO4mRQxSx1Rlo4tqzeqb0sOlruaOy3dug==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/yaml-language-server/node_modules/request-light": {
      "version": "0.5.8",
      "resolved": "https://registry.npmjs.org/request-light/-/request-light-0.5.8.tgz",
      "integrity": "sha512-3Zjgh+8b5fhRJBQZoy+zbVKpAQGLyka0MPgW3zruTF4dFFJ8Fqcfu9YsAvi/rvdcaTeWG3MkbZv4WKxAn/84Lg==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/yaml-language-server/node_modules/yaml": {
      "version": "2.8.3",
      "resolved": "https://registry.npmjs.org/yaml/-/yaml-2.8.3.tgz",
      "integrity": "sha512-AvbaCLOO2Otw/lW5bmh9d/WEdcDFdQp2Z2ZUH3pX9U2ihyUY0nvLv7J6TrWowklRGPYbB/IuIMfYgxaCPg5Bpg==",
      "dev": true,
      "license": "ISC",
      "bin": {
        "yaml": "bin.mjs"
      },
      "engines": {
        "node": ">= 14.6"
      },
      "funding": {
        "url": "https://github.com/sponsors/eemeli"
      }
    },
    "node_modules/yargs": {
      "version": "18.2.0",
      "resolved": "https://registry.npmjs.org/yargs/-/yargs-18.2.0.tgz",
      "integrity": "sha512-9OpKOLeaoNFecEp7P6iYbzze/5CqWoH7N3SMs/6y1XF4nMvFMspEGZzJ6uFi9MmQwXhyzqYoSEKO3tvA3Z/o2w==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "cliui": "^9.0.1",
        "escalade": "^3.1.1",
        "get-caller-file": "^2.0.5",
        "string-width": "^8.2.1",
        "y18n": "^5.0.5",
        "yargs-parser": "^22.0.0"
      },
      "engines": {
        "node": "^20.19.0 || ^22.12.0 || >=23"
      }
    },
    "node_modules/yargs/node_modules/string-width": {
      "version": "8.3.0",
      "resolved": "https://registry.npmjs.org/string-width/-/string-width-8.3.0.tgz",
      "integrity": "sha512-ZbmZM0JCihQN91dWnxoipT2KOEyHqEyfRXUyjuRhW8b/xnqPDoq4gWEVApTVa9db2wN8mmoikgFBbjh71+cGeQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "get-east-asian-width": "^1.5.0",
        "strip-ansi": "^7.1.2"
      },
      "engines": {
        "node": ">=20"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/yargs/node_modules/yargs-parser": {
      "version": "22.0.0",
      "resolved": "https://registry.npmjs.org/yargs-parser/-/yargs-parser-22.0.0.tgz",
      "integrity": "sha512-rwu/ClNdSMpkSrUb+d6BRsSkLUq1fmfsY6TOpYzTwvwkg1/NRG85KBy3kq++A8LKQwX6lsu+aWad+2khvuXrqw==",
      "dev": true,
      "license": "ISC",
      "engines": {
        "node": "^20.19.0 || ^22.12.0 || >=23"
      }
    },
    "node_modules/yocto-queue": {
      "version": "1.2.2",
      "resolved": "https://registry.npmjs.org/yocto-queue/-/yocto-queue-1.2.2.tgz",
      "integrity": "sha512-4LCcse/U2MHZ63HAJVE+v71o7yOdIe4cZ70Wpf8D/IyjDKYQLV5GD46B+hSTjJsvV5PztjvHoU580EftxjDZFQ==",
      "license": "MIT",
      "engines": {
        "node": ">=12.20"
      },
      "funding": {
        "url": "https://github.com/sponsors/sindresorhus"
      }
    },
    "node_modules/zod": {
      "version": "4.6.7",
      "resolved": "https://registry.npmjs.org/zod/-/zod-4.6.7.tgz",
      "integrity": "sha512-g8W2D2kU6a8untc053fX1uVBKzM7yqAxW/3zwk83+6RyF2+SKOuV+c0wBDhUwzV1PaGapmZH+rmcUzPf+3CGwg==",
      "license": "MIT",
      "funding": {
        "url": "https://github.com/sponsors/colinhacks"
      }
    },
    "node_modules/zwitch": {
      "version": "2.0.4",
      "resolved": "https://registry.npmjs.org/zwitch/-/zwitch-2.0.4.tgz",
      "integrity": "sha512-bXE4cR/kVZhKZX/RjPEflHaKVhUVl85noU3v6b8apfQEc1x4A+zBxjZ4lN8LqGd6WZ3dl98pY4o717VFmoPp+A==",
      "license": "MIT",
      "funding": {
        "type": "github",
        "url": "https://github.com/sponsors/wooorm"
      }
    }
  }
}
```

### `package.json`

```
{
  "name": "web-comite-comunicacio-vagues",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "description": "Web informativa de la Comissió de Comunicació de Vagues (Fase 0: fonaments).",
  "scripts": {
    "dev": "astro dev",
    "build": "npm run check:i18n && astro build",
    "preview": "astro preview",
    "typecheck": "astro check",
    "lint": "eslint .",
    "check:i18n": "node scripts/check-i18n.mjs",
    "check:zero": "node scripts/check-zero-rule.mjs",
    "verify:phase0": "npm run check:zero && npm run lint && npm run typecheck && npm run build"
  },
  "dependencies": {
    "@fontsource/archivo": "^5.3.1",
    "@fontsource/fraunces": "^5.3.1",
    "astro": "^7.4.14",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@astrojs/check": "^0.9.12",
    "@typescript-eslint/parser": "^8.74.0",
    "astro-eslint-parser": "^3.2.0",
    "eslint": "^10.16.0",
    "eslint-plugin-astro": "^3.2.3",
    "typescript": "^5.8.3"
  },
  "engines": {
    "node": ">=22.23.4"
  }
}
```

### `scripts/check-i18n.mjs`

```
#!/usr/bin/env node
/*
 * Paridad de claves CA/ES (sección 4): el build DEBE fallar si falta
 * una clave en cualquiera de los dos idiomas.
 * Las claves son planas y entrecomilladas en los diccionarios
 * ("seccion.clave": "..."), así que la comparación es por conjuntos.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function extractKeys(file) {
  const text = readFileSync(path.join(root, file), "utf8");
  const keys = new Set();
  const re = /"([a-zA-Z0-9_.]+)"\s*:/g;
  let match;
  while ((match = re.exec(text)) !== null) keys.add(match[1]);
  return keys;
}

const ca = extractKeys("src/i18n/ca.ts");
const es = extractKeys("src/i18n/es.ts");

const onlyCa = [...ca].filter((k) => !es.has(k)).sort();
const onlyEs = [...es].filter((k) => !ca.has(k)).sort();

if (onlyCa.length > 0 || onlyEs.length > 0) {
  console.error("FALLO de paridad i18n:");
  if (onlyCa.length) console.error("  Solo en CA:", onlyCa.join(", "));
  if (onlyEs.length) console.error("  Solo en ES:", onlyEs.join(", "));
  process.exit(1);
}

console.log(`OK paridad i18n: ${ca.size} claves en CA y ES, sin diferencias.`);
```

### `scripts/check-zero-rule.mjs`

```
#!/usr/bin/env node
/*
 * Autoverificación de la Regla Zero (sección 1.5).
 * Busca marcadores en el código fuente. Los hallazgos de EXEMPLE/EJEMPLO
 * son ESPERADOS (datos de muestra correctamente marcados); lo que
 * falla el chequeo es: lorem, TODO/FIXME sin contexto, y cualquier
 * aparición de ejemplo SIN el atributo data-source="example" cerca
 * en las páginas (revisión manual documentada en el informe de fase).
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const srcDir = path.join(root, "src");

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(srcDir).filter((f) => /\.(astro|ts|css|md)$/.test(f));
let errors = 0;
let examples = 0;

for (const file of files) {
  const text = readFileSync(file, "utf8");
  const rel = path.relative(root, file);
  for (const [i, line] of text.split("\n").entries()) {
    if (/lorem/i.test(line)) {
      console.error(`ERROR lorem en ${rel}:${i + 1}: ${line.trim()}`);
      errors++;
    }
    if (/\b(TODO|FIXME)\b/.test(line)) {
      console.error(`ERROR ${rel}:${i + 1} usa TODO/FIXME: ${line.trim()}`);
      errors++;
    }
    if (/EXEMPLE|EJEMPLO/.test(line)) examples++;
  }
}

console.log(`Marcas EXEMPLE/EJEMPLO encontradas (esperado, datos de muestra): ${examples}`);
if (errors > 0) {
  console.error(`FALLO Regla Zero: ${errors} problema(s).`);
  process.exit(1);
}
console.log("OK Regla Zero: sin lorem ni TODO/FIXME en src/.");
```

### `src/components/base/Button.astro`

```
---
/*
 * Button (Fase 0) — componente base.
 * Variantes: primary (rojo boletín) | institutional (azul marino) | ghost.
 * Si recibe `href`, renderiza <a>; si no, <button type="button">.
 * El texto lo aporta siempre el diccionario (nada hardcodeado).
 */
interface Props {
  href?: string;
  variant?: "primary" | "institutional" | "ghost";
  size?: "md" | "lg";
  type?: "button" | "submit";
  id?: string;
  class?: string;
  ariaLabel?: string;
}

const {
  href,
  variant = "primary",
  size = "md",
  type = "button",
  id,
  class: className = "",
  ariaLabel,
} = Astro.props;

const classes = ["btn", `btn--${variant}`, `btn--${size}`, className]
  .filter(Boolean)
  .join(" ");
---

{
  href ? (
    <a class={classes} href={href} aria-label={ariaLabel}>
      <slot />
    </a>
  ) : (
    <button class={classes} type={type} id={id} aria-label={ariaLabel}>
      <slot />
    </button>
  )
}

<style>
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: var(--touch-target-min);
    padding: var(--space-3) var(--space-5);
    border: var(--border-width-strong) solid transparent;
    border-radius: var(--radius-md);
    font-family: var(--font-sans);
    font-weight: 700;
    font-size: var(--text-body);
    line-height: 1.2;
    text-decoration: none;
    cursor: pointer;
    transition:
      background-color var(--motion-duration) var(--motion-easing),
      color var(--motion-duration) var(--motion-easing),
      border-color var(--motion-duration) var(--motion-easing);
  }

  .btn--lg {
    padding: var(--space-4) var(--space-6);
    font-size: var(--text-lead);
  }

  .btn--primary {
    background: var(--color-primary);
    color: var(--color-on-primary);
  }

  .btn--primary:hover {
    background: var(--color-primary-hover);
    color: var(--color-on-primary);
  }

  .btn--institutional {
    background: var(--color-institutional);
    color: var(--color-on-institutional);
  }

  .btn--institutional:hover {
    background: var(--color-institutional-hover);
    color: var(--color-on-institutional);
  }

  .btn--ghost {
    background: transparent;
    color: var(--color-ink);
    border-color: var(--color-line-strong);
  }

  .btn--ghost:hover {
    background: var(--color-surface);
    color: var(--color-ink);
  }
</style>
```

### `src/components/base/Card.astro`

```
---
/*
 * Card (Fase 0) — tarjeta editorial base.
 * Slots: `header` (metadatos/número oficial), por defecto (cuerpo),
 * `footer` (acciones). Estilo boletín: borde fuerte arriba, sombra mínima.
 */
interface Props {
  class?: string;
}

const { class: className = "" } = Astro.props;
const hasHeader = Astro.slots.has("header");
const hasFooter = Astro.slots.has("footer");
---

<article class:list={["card", className]}>
  {
    hasHeader && (
      <header class="card__header">
        <slot name="header" />
      </header>
    )
  }
  <div class="card__body">
    <slot />
  </div>
  {
    hasFooter && (
      <footer class="card__footer">
        <slot name="footer" />
      </footer>
    )
  }
</article>

<style>
  .card {
    background: var(--color-surface);
    border: var(--border-width) solid var(--color-line);
    border-top: var(--border-width-strong) solid var(--color-line-strong);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-card);
    padding: var(--space-5);
  }

  .card__header {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    align-items: baseline;
    margin-bottom: var(--space-3);
    font-size: var(--text-small);
    color: var(--color-ink-muted);
  }

  .card__body :global(:first-child) {
    margin-top: 0;
  }

  .card__body :global(:last-child) {
    margin-bottom: 0;
  }

  .card__footer {
    margin-top: var(--space-4);
    padding-top: var(--space-4);
    border-top: var(--border-width) solid var(--color-line);
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }
</style>
```

### `src/components/base/Input.astro`

```
---
/*
 * Input (Fase 0) — campo de formulario accesible.
 * Etiqueta siempre visible, ayuda y error conectados con
 * aria-describedby, error con role="alert" al aparecer (Fase 4/5).
 * Ningún dato personal se guarda en URL ni localStorage (sección 8).
 */
interface Props {
  id: string;
  name: string;
  label: string;
  type?: "text" | "email" | "textarea";
  required?: boolean;
  hint?: string;
  error?: string;
  autocomplete?: string;
  placeholder?: string;
  requiredText?: string;
}

const {
  id,
  name,
  label,
  type = "text",
  required = false,
  hint,
  error,
  autocomplete,
  placeholder,
} = Astro.props;

const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""]
  .filter(Boolean)
  .join(" ");
---

<div class="field">
  <label class="field__label" for={id}>
    {label}
    {required && <span aria-hidden="true"> *</span>}
    {required && <span class="field__required">({Astro.props.requiredText ?? ""})</span>}
  </label>

  {
    type === "textarea" ? (
      <textarea
        class="field__control"
        id={id}
        name={name}
        required={required}
        aria-describedby={describedBy || undefined}
        aria-invalid={error ? "true" : undefined}
        placeholder={placeholder}
      />
    ) : (
      <input
        class="field__control"
        id={id}
        name={name}
        type={type}
        required={required}
        autocomplete={autocomplete}
        aria-describedby={describedBy || undefined}
        aria-invalid={error ? "true" : undefined}
        placeholder={placeholder}
      />
    )
  }

  {hint && (
    <p class="field__hint" id={`${id}-hint`}>
      {hint}
    </p>
  )}
  {
    error && (
      <p class="field__error" id={`${id}-error`} role="alert">
        {error}
      </p>
    )
  }
</div>

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    margin-bottom: var(--space-4);
  }

  .field__label {
    font-weight: 700;
    font-size: var(--text-body);
  }

  .field__required {
    font-weight: 400;
    font-size: var(--text-small);
    color: var(--color-ink-muted);
  }

  .field__control {
    width: 100%;
    min-height: var(--touch-target-min);
    padding: var(--space-3) var(--space-4);
    border: var(--border-width-strong) solid var(--color-line-strong);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    color: var(--color-ink);
    font-family: var(--font-sans);
    font-size: var(--text-body);
    line-height: var(--leading-body);
  }

  .field__control::placeholder {
    color: var(--color-ink-muted);
  }

  .field__hint {
    margin: 0;
    font-size: var(--text-small);
    color: var(--color-ink-muted);
  }

  .field__error {
    margin: 0;
    padding: var(--space-2) var(--space-3);
    background: var(--color-error-bg);
    color: var(--color-error-text);
    font-size: var(--text-small);
    font-weight: 700;
    border-radius: var(--radius-sm);
  }
</style>
```

### `src/components/base/StatusBadge.astro`

```
---
/*
 * StatusBadge (Fase 0) — etiqueta de estado de vaga.
 * SIEMPRE icono SVG + texto (nunca solo color, WCAG 1.4.1).
 * El texto visible viene del diccionario (`status.*`), nunca hardcodeado.
 */
import type { DictionaryKey } from "../../i18n/ca";

export type StrikeStatus = "convocada" | "confirmada" | "cancel·lada" | "finalitzada";

interface Props {
  status: StrikeStatus;
  label: string;
}

const { status, label } = Astro.props;

// Clave del diccionario asociada (para quien llama al componente).
const dictionaryKey: Record<StrikeStatus, DictionaryKey> = {
  convocada: "status.convocada",
  confirmada: "status.confirmada",
  "cancel·lada": "status.cancelada",
  finalitzada: "status.finalitzada",
};
void dictionaryKey;
---

<span class:list={["badge", `badge--${status}`]} data-status={status}>
  <svg
    class="badge__icon"
    width="14"
    height="14"
    viewBox="0 0 14 14"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    {status === "convocada" && <path d="M7 1v6M4.5 4L7 1.5 9.5 4M2 13h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />}
    {status === "confirmada" && <path d="M2.5 7.5l3 3L11.5 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />}
    {status === "cancel·lada" && <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />}
    {status === "finalitzada" && <path d="M2 7h10M9 4l3 3-3 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />}
  </svg>
  <span>{label}</span>
</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius-pill);
    font-size: var(--text-small);
    font-weight: 700;
    line-height: 1.3;
  }

  .badge--convocada {
    background: var(--color-state-convocada-bg);
    color: var(--color-state-convocada-text);
  }

  .badge--confirmada {
    background: var(--color-state-confirmada-bg);
    color: var(--color-state-confirmada-text);
  }

  .badge--cancelada {
    background: var(--color-state-cancelada-bg);
    color: var(--color-state-cancelada-text);
  }

  .badge--finalitzada {
    background: var(--color-state-finalitzada-bg);
    color: var(--color-state-finalitzada-text);
  }
</style>
```

### `src/config/contact.ts`

```
/*
 * Contacto público de la comisión (Fase 0).
 *
 * REGLA (sección 2.3): el contacto público es SIEMPRE un formulario o
 * un email genérico de la comisión, nunca el contacto de un miembro.
 *
 * PENDENT: email genérico y quién lo gestiona (P3). El cliente cree
 * que será con dominio propio, pero no lo asegura. Por eso el valor
 * está vacío a propósito: ningún componente debe mostrar un email
 * inventado. Cuando exista, se rellena SOLO aquí y toda la web lo
 * refleja. Ver PENDENTS.md (PEND-03) y SUPUESTOS.md.
 */

export const CONTACT = {
  // PENDENT (PEND-03): p. ej. comissiovagues@[dominio] cuando exista.
  genericEmail: "",
  // PENDENT (PEND-10): URLs reales de redes oficiales; vacío = no se
  // muestra ningún enlace social en la web (nunca se inventan handles).
  social: {
    instagram: "",
    telegram: "",
    tiktok: "",
  },
} as const;
```

### `src/config/site.ts`

```
/*
 * Configuración central del sitio (Fase 0).
 *
 * PENDENT: dominio real y titular adulto (P1). El cliente respondió
 * que habrá dominio y que lo titulará un adulto de su familia, pero
 * no ha facilitado ni el dominio ni el nombre. No se inventa ninguno:
 * `siteUrl` queda vacío hasta que exista dominio confirmado.
 * Ver PENDENTS.md (PEND-01) y SUPUESTOS.md.
 */

export const SITE = {
  // Nombre oficial: se mantiene en catalán en ambas versiones
  // (decisión documentada en SUPUESTOS.md).
  nameCa: "Comissió de Comunicació de Vagues",
  shortName: "CCV",
  // PENDENT (PEND-01): rellenar con el dominio real cuando exista.
  siteUrl: "",
  defaultLocale: "ca" as const,
  locales: ["ca", "es"] as const,
  timeZone: "Europe/Madrid" as const,
} as const;

export type Locale = (typeof SITE.locales)[number];
```

### `src/content.config.ts`

```
/*
 * MODELO DE CONTENIDO (sección 5.0) — definido ANTES que los componentes.
 * Colecciones tipadas con Astro Content Collections + zod.
 *
 * Regla Zero (1.2): toda entrada MD lleva en frontmatter
 *   status: published | example | pending
 *   source: client | generated
 * y lo que sea de muestra se prefija además con [EXEMPLE] / [EJEMPLO]
 * en el propio título visible.
 *
 * Cómo añadir una entrada (resumen; guía completa en MANTENIMENT.md, Fase 7):
 *  1. Copia un archivo de ejemplo de la colección en src/content/<coleccion>/.
 *  2. Cambia slug, fechas y textos; si el dato no está verificado,
 *     deja status: pending (o example si es de muestra) y no lo publiques
 *     como real.
 *  3. El build valida el esquema: si falta un campo obligatorio, falla.
 *
 * Nota: el `slug` debe ser único por idioma (p. ej. "...-ca" / "...-es"):
 * Astro usa el slug como id de la colección y dos entradas con el mismo
 * slug en idiomas distintos colisionarían.
 */
import { defineCollection } from "astro:content";
import { z } from "zod";
import { glob } from "astro/loaders";

const publicationStatus = z.enum(["published", "example", "pending"]);
const origin = z.enum(["client", "generated"]);
const idioma = z.enum(["ca", "es"]);

/** ISO 8601 con offset de zona (p. ej. 2026-03-15T09:00:00+01:00). */
const isoDateTime = z.string().regex(
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)$/,
  "Debe ser ISO 8601 con zona horaria explícita (Europe/Madrid).",
);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Debe ser YYYY-MM-DD.");

/**
 * vagues: una huelga convocada (o ejemplo/pendiente).
 * `convocant` SOLO si está verificado; si no, texto genérico atribuido
 * en `motius`. `fontOficialUrl` queda pendiente hasta tener fuente oficial.
 */
const vagues = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/vagues" }),
  schema: z.object({
    slug: z.string().min(1),
    idioma,
    titol: z.string().min(1),
    // PENDENT: convocante concreto y fuente oficial (P7). Vacío = no verificado.
    convocant: z.string().optional(),
    dataInici: isoDateTime.optional(),
    dataFi: isoDateTime.optional(),
    estat: z.enum(["convocada", "confirmada", "cancel·lada", "finalitzada"]),
    // Motivos SIEMPRE atribuidos a la convocante, nunca posición propia (2.5).
    motius: z.string().min(1),
    comunicatRef: z.string().optional(),
    puntsRefs: z.array(z.string()).default([]),
    // PENDENT: URL de la fuente oficial de la convocatoria.
    fontOficialUrl: z.url().optional(),
    verificatEl: isoDate.optional(),
    urgent: z.boolean().default(false),
    status: publicationStatus,
    source: origin,
  }),
});

/**
 * comunicats: comunicados numerados estilo boletín oficial.
 * Nunca se editan en silencio: `canvis` es el registro visible de
 * correcciones (2.6). Nunca se borra uno publicado: pasa a
 * cancel·lat/desactualitzat con nota en `canvis`.
 */
const comunicats = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/comunicats" }),
  schema: z.object({
    numero: z.string().regex(/^\d{2}\/\d{4}$/, "Formato NN/AAAA, p. ej. 03/2026."),
    slug: z.string().min(1),
    idioma,
    dataPublicacio: isoDate,
    darreraActualitzacio: isoDate,
    resum: z.string().min(1),
    vagaRef: z.string().optional(),
    canvis: z
      .array(
        z.object({
          data: isoDate,
          descripcio: z.string().min(1),
        }),
      )
      .default([]),
    estat: z.enum(["actiu", "cancel·lat", "desactualitzat"]).default("actiu"),
    status: publicationStatus,
    source: origin,
  }),
});

/**
 * punts: puntos de concentración. Sin coordenadas verificadas =>
 * status: pending y NO se muestra en el mapa (solo en lista textual
 * marcada como pendiente, Fase 3).
 */
const punts = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/punts" }),
  schema: z.object({
    slug: z.string().min(1),
    idioma,
    nom: z.string().min(1),
    // PENDENT (P8): dirección exacta aportada por la comisión.
    adreca: z.string().optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    hora: z.string().optional(),
    descripcio: z.string().min(1),
    status: publicationStatus,
    source: origin,
  }),
});

/**
 * membres: tratamiento de menores (2.3). Por defecto solo nombre +
 * inicial del apellido en `nomPublic`, sin foto y sin curso público.
 * `autoritzat: false` hasta que exista autorización escrita de las
 * familias de CADA estudiante (P5, aún no disponible).
 */
const membres = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/membres" }),
  schema: z.object({
    nomPublic: z.string().min(1),
    // Solo se rellena (y se muestra) con autorización de tutores (P5).
    curs: z.string().optional(),
    autoritzat: z.boolean().default(false),
    status: publicationStatus,
    source: origin,
  }),
});

export const collections = { vagues, comunicats, punts, membres };
```

### `src/content/comunicats/exemple-comunicat-01-2026-ca.md`

```
---
numero: "01/2026"
slug: "exemple-comunicat-01-2026-ca"
idioma: "ca"
dataPublicacio: "2026-12-06"
darreraActualitzacio: "2026-12-06"
resum: "[EXEMPLE] Resum de mostra d'un comunicat per validar el model de contingut."
vagaRef: "exemple-vaga-climatica-ca"
canvis: []
estat: "actiu"
status: "example"
source: "generated"
---

[EXEMPLE] Cos de mostra d'un comunicat numerat. Serveix únicament per
comprovar que l'esquema valida i que la numeració «01/2026» i el
registre de canvis funcionen. No és un comunicat real de la comissió.

<!-- PENDENT: los comunicados reales los redactará la comisión con su
numeración correlativa (NN/AAAA), fecha de publicación y registro de
correcciones visible. Ver sección 2.6 del encargo. -->
```

### `src/content/comunicats/exemple-comunicat-01-2026-es.md`

```
---
numero: "01/2026"
slug: "exemple-comunicat-01-2026-es"
idioma: "es"
dataPublicacio: "2026-12-06"
darreraActualitzacio: "2026-12-06"
resum: "[EJEMPLO] Resumen de muestra de un comunicado para validar el modelo de contenido."
vagaRef: "exemple-vaga-climatica-es"
canvis: []
estat: "actiu"
status: "example"
source: "generated"
---

[EJEMPLO] Cuerpo de muestra de un comunicado numerado. Sirve únicamente
para comprobar que el esquema valida y que la numeración «01/2026» y
el registro de cambios funcionan. No es un comunicado real de la
comisión.

<!-- PENDIENTE: los comunicados reales los redactará la comisión con su
numeración correlativa (NN/AAAA), fecha de publicación y registro de
correcciones visible. Ver sección 2.6 del encargo. -->
```

### `src/content/membres/aissa-r.md`

```
---
nomPublic: "Aissa R."
autoritzat: false
status: "pending"
source: "client"
---

<!-- PENDENT: confirmar con el centro autorización de tutores para cognom complet / foto / curs -->
<!-- Forma pública por defecto (sección 2.3): solo nombre + inicial del
apellido, sin foto y sin curso, porque la autorización de las familias
(P5) aún no existe (respuesta del cliente: "aún no"). El apellido
completo y el curso NO se escriben en el repo hasta tener esa
autorización escrita de CADA estudiante. -->
```

### `src/content/membres/daniel-m.md`

```
---
nomPublic: "Daniel M."
autoritzat: false
status: "pending"
source: "client"
---

<!-- PENDENT: confirmar con el centro autorización de tutores para cognom complet / foto / curs -->
<!-- Forma pública por defecto (sección 2.3): solo nombre + inicial del
apellido, sin foto y sin curso, porque la autorización de las familias
(P5) aún no existe (respuesta del cliente: "aún no"). El apellido
completo y el curso NO se escriben en el repo hasta tener esa
autorización escrita de CADA estudiante. -->
```

### `src/content/membres/gabriel-m.md`

```
---
nomPublic: "Gabriel M."
autoritzat: false
status: "pending"
source: "client"
---

<!-- PENDENT: confirmar con el centro autorización de tutores para cognom complet / foto / curs -->
<!-- Forma pública por defecto (sección 2.3): solo nombre + inicial del
apellido, sin foto y sin curso, porque la autorización de las familias
(P5) aún no existe (respuesta del cliente: "aún no"). El apellido
completo y el curso NO se escriben en el repo hasta tener esa
autorización escrita de CADA estudiante. -->
```

### `src/content/membres/mae-m.md`

```
---
nomPublic: "Mae M."
autoritzat: false
status: "pending"
source: "client"
---

<!-- PENDENT: confirmar con el centro autorización de tutores para cognom complet / foto / curs -->
<!-- Forma pública por defecto (sección 2.3): solo nombre + inicial del
apellido, sin foto y sin curso, porque la autorización de las familias
(P5) aún no existe (respuesta del cliente: "aún no"). El apellido
completo y el curso NO se escriben en el repo hasta tener esa
autorización escrita de CADA estudiante. -->
```

### `src/content/membres/martina-b.md`

```
---
nomPublic: "Martina B."
autoritzat: false
status: "pending"
source: "client"
---

<!-- PENDENT: confirmar con el centro autorización de tutores para cognom complet / foto / curs -->
<!-- Forma pública por defecto (sección 2.3): solo nombre + inicial del
apellido, sin foto y sin curso, porque la autorización de las familias
(P5) aún no existe (respuesta del cliente: "aún no"). El apellido
completo y el curso NO se escriben en el repo hasta tener esa
autorización escrita de CADA estudiante. -->
```

### `src/content/membres/micaela-n.md`

```
---
nomPublic: "Micaela N."
autoritzat: false
status: "pending"
source: "client"
---

<!-- PENDENT: confirmar con el centro autorización de tutores para cognom complet / foto / curs -->
<!-- Forma pública por defecto (sección 2.3): solo nombre + inicial del
apellido, sin foto y sin curso, porque la autorización de las familias
(P5) aún no existe (respuesta del cliente: "aún no"). El apellido
completo y el curso NO se escriben en el repo hasta tener esa
autorización escrita de CADA estudiante. -->
```

### `src/content/punts/exemple-punt-ca.md`

```
---
slug: "exemple-punt-concentracio-ca"
idioma: "ca"
nom: "[EXEMPLE] Punt de concentració de mostra"
# PENDENT (P8): dirección exacta y coordenadas reales las aportará la
# comisión ("ya lo haremos", respuesta del cliente). Sin coordenadas
# verificadas este punto NO debe aparecer en el mapa (Fase 3).
hora: "09:00"
descripcio: "[EXEMPLE] Descripció de mostra. Cap punt real fins que la comissió faciliti adreça i coordenades."
status: "example"
source: "generated"
---

[EXEMPLE] Punt de concentració de mostra per validar l'esquema.

<!-- PENDENT: dirección exacta o coordenadas (lat/lng) reales (P8) y,
cuando existan, cambiar status a published manteniendo source: client. -->
```

### `src/content/punts/exemple-punt-es.md`

```
---
slug: "exemple-punt-concentracio-es"
idioma: "es"
nom: "[EJEMPLO] Punto de concentración de muestra"
# PENDIENTE (P8): dirección exacta y coordenadas reales las aportará la
# comisión ("ya lo haremos", respuesta del cliente). Sin coordenadas
# verificadas este punto NO debe aparecer en el mapa (Fase 3).
hora: "09:00"
descripcio: "[EJEMPLO] Descripción de muestra. Ningún punto real hasta que la comisión facilite dirección y coordenadas."
status: "example"
source: "generated"
---

[EJEMPLO] Punto de concentración de muestra para validar el esquema.

<!-- PENDIENTE: dirección exacta o coordenadas (lat/lng) reales (P8) y,
cuando existan, cambiar status a published manteniendo source: client. -->
```

### `src/content/vagues/exemple-vaga-climatica-ca.md`

```
---
slug: "exemple-vaga-climatica-ca"
idioma: "ca"
titol: "[EXEMPLE] Vaga climàtica — 15 de març"
# PENDENT: convocante concreto y fuente oficial (P7). No hay ninguna
# vaga real convocada a fecha de la Fase 0 (respuesta del cliente).
# Este archivo es SOLO una muestra para validar el esquema.
dataInici: "2026-03-15T09:00:00+01:00"
dataFi: "2026-03-15T14:00:00+01:00"
estat: "convocada"
motius: "[EXEMPLE] Text de mostra: les organitzacions convocants al·leguen els seus motius en el seu propi comunicat. Aquesta web només informa."
comunicatRef: "01/2026"
puntsRefs: []
verificatEl: "2026-12-06"
urgent: false
status: "example"
source: "generated"
---

[EXEMPLE] Contingut de mostra per validar el model de contingut de la
Fase 0. No correspon a cap vaga real.

<!-- PENDENT: sustituir por una vaga real verificada con fecha,
convocante y fuente oficial aportados por la comisión (P7), o retirar
el ejemplo antes de publicar. -->
```

### `src/content/vagues/exemple-vaga-climatica-es.md`

```
---
slug: "exemple-vaga-climatica-es"
idioma: "es"
titol: "[EJEMPLO] Huelga climática — 15 de marzo"
# PENDIENTE: convocante concreto y fuente oficial (P7). No hay ninguna
# huelga real convocada a fecha de la Fase 0 (respuesta del cliente).
# Este archivo es SOLO una muestra para validar el esquema.
dataInici: "2026-03-15T09:00:00+01:00"
dataFi: "2026-03-15T14:00:00+01:00"
estat: "convocada"
motius: "[EJEMPLO] Texto de muestra: las organizaciones convocantes alegan sus motivos en su propio comunicado. Esta web solo informa."
comunicatRef: "01/2026"
puntsRefs: []
verificatEl: "2026-12-06"
urgent: false
status: "example"
source: "generated"
---

[EJEMPLO] Contenido de muestra para validar el modelo de contenido de
la Fase 0. No corresponde a ninguna huelga real.

<!-- PENDIENTE: sustituir por una huelga real verificada con fecha,
convocante y fuente oficial aportados por la comisión (P7), o retirar
el ejemplo antes de publicar. -->
```

### `src/design/global.css`

```
/*
 * Estilos globales (Fase 0)
 * Los valores visuales viven en tokens.css; aquí solo estructura base,
 * tipografía y estados globales (foco, reduced-motion, skip link).
 */
@import "./tokens.css";

*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  -webkit-text-size-adjust: 100%;
  scroll-behavior: smooth;
}

body {
  margin: 0;
  background: var(--color-paper);
  color: var(--color-ink);
  font-family: var(--font-sans);
  font-size: var(--text-body);
  line-height: var(--leading-body);
  text-rendering: optimizeLegibility;
}

h1,
h2,
h3 {
  font-family: var(--font-display);
  line-height: var(--leading-tight);
  letter-spacing: -0.01em;
  text-wrap: balance;
}

h1 {
  font-size: var(--text-h1);
  font-weight: 700;
}

h2 {
  font-size: var(--text-h2);
  font-weight: 700;
}

h3 {
  font-size: var(--text-h3);
  font-weight: 600;
  line-height: var(--leading-snug);
}

p {
  max-width: var(--measure);
}

a {
  color: var(--color-primary);
  text-underline-offset: 0.18em;
}

a:hover {
  color: var(--color-primary-hover);
}

/* Foco visible siempre (WCAG 2.4.7) */
:focus-visible {
  outline: var(--focus-outline-width) solid var(--color-focus-ring);
  outline-offset: var(--focus-outline-offset);
}

/* Skip link: visible solo al recibir foco */
.skip-link {
  position: absolute;
  left: var(--space-4);
  top: -100px;
  z-index: 100;
  padding: var(--space-3) var(--space-4);
  background: var(--color-institutional);
  color: var(--color-on-institutional);
  font-weight: 700;
  text-decoration: none;
  border-radius: var(--radius-md);
  transition: top var(--motion-duration) var(--motion-easing);
}

.skip-link:focus-visible {
  top: var(--space-4);
}

/* Contenedor editorial centrado */
.container {
  width: 100%;
  max-width: var(--container-max);
  margin-inline: auto;
  padding-inline: var(--container-pad-mobile);
}

@media (min-width: 64rem) {
  .container {
    padding-inline: var(--container-pad-desktop);
  }
}

/* Texto de muestra / pendiente visible (Regla Zero) */
.notice-pending {
  border: var(--border-width-strong) dashed var(--color-primary);
  background: var(--color-surface);
  padding: var(--space-4);
  border-radius: var(--radius-md);
  font-size: var(--text-small);
}

.badge-example {
  display: inline-block;
  padding: var(--space-1) var(--space-3);
  background: var(--color-state-convocada-bg);
  color: var(--color-state-convocada-text);
  font-weight: 700;
  font-size: var(--text-small);
  border-radius: var(--radius-pill);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

/* Respeto a prefers-reduced-motion en todo el sitio */
@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }

  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

### `src/design/tokens.css`

```
/*
 * TOKENS DE DISEÑO — única fuente de verdad (Fase 0, sección 6.1)
 * ------------------------------------------------------------------
 * Cambiar un color o la tipografía = editar SOLO este archivo.
 * Tabla completa con ratios calculados: docs/design-tokens.md
 *
 * Identidad: editorial tipográfica tipo boletín oficial.
 *  - Primario combativo: rojo boletín #B42318 (un solo acento fuerte)
 *  - Institucional serio: azul marino #1B2A4A
 *  - Papel cálido + tinta casi negra (neutros)
 *  - Estados de vaga SIEMPRE con icono + texto (nunca solo color, WCAG 1.4.1)
 *
 * Modo oscuro: tokens duplicados verificados AA en ambos temas.
 * El cliente (P14) pidió claro+oscuro "si queda bien": queda bien
 * (ratios en docs/design-tokens.md), por lo que se mantienen ambos.
 * Activación: respeta prefers-color-scheme y se puede forzar con
 * [data-theme="dark"] / [data-theme="light"] en <html> (toggle en Fase 1).
 */

:root {
  /* --- Color: marca --- */
  --color-primary: #b42318;
  --color-primary-hover: #912018;
  --color-primary-active: #7a1a12;
  --color-on-primary: #ffffff;
  --color-institutional: #1b2a4a;
  --color-institutional-hover: #24365e;
  --color-on-institutional: #ffffff;

  /* --- Color: neutros (tema claro) --- */
  --color-paper: #faf6ef;
  --color-surface: #ffffff;
  --color-surface-raised: #ffffff;
  --color-ink: #1a1714;
  --color-ink-muted: #57534e;
  --color-line: #d8d0c2;
  --color-line-strong: #1a1714;

  /* --- Color: estados de vaga (texto sobre fondo, AA verificado) --- */
  --color-state-convocada-text: #7a3e00;
  --color-state-convocada-bg: #fdebd0;
  --color-state-confirmada-text: #14532d;
  --color-state-confirmada-bg: #dcf2e3;
  --color-state-cancelada-text: #8b1e1e;
  --color-state-cancelada-bg: #fbe3e3;
  --color-state-finalitzada-text: #3f3f46;
  --color-state-finalitzada-bg: #e9e7e2;

  /* --- Color: feedback de formularios --- */
  --color-error-text: #8b1e1e;
  --color-error-bg: #fbe3e3;
  --color-success-text: #14532d;
  --color-success-bg: #dcf2e3;
  --color-focus-ring: #b42318;

  /* --- Tipografía --- */
  --font-display: "Fraunces", Georgia, "Times New Roman", serif;
  --font-sans: "Archivo", system-ui, -apple-system, "Segoe UI", sans-serif;

  /* Escala fluida con clamp() (sección 6.2). Base 16px -> ~18px. */
  --text-small: clamp(0.8125rem, 0.79rem + 0.11vw, 0.875rem); /* 13-14px */
  --text-body: clamp(1rem, 0.97rem + 0.15vw, 1.125rem); /* 16-18px */
  --text-lead: clamp(1.125rem, 1.05rem + 0.35vw, 1.375rem); /* 18-22px */
  --text-h3: clamp(1.25rem, 1.13rem + 0.6vw, 1.625rem); /* 20-26px */
  --text-h2: clamp(1.625rem, 1.4rem + 1.1vw, 2.375rem); /* 26-38px */
  --text-h1: clamp(2.25rem, 1.75rem + 2.4vw, 3.75rem); /* 36-60px */
  --leading-body: 1.6;
  --leading-tight: 1.15;
  --leading-snug: 1.35;
  --measure: 68ch; /* 45-75 caracteres */

  /* --- Espaciado: múltiplos de 4/8px (sección 6.3) --- */
  --space-0: 0;
  --space-1: 0.25rem; /* 4px */
  --space-2: 0.5rem; /* 8px */
  --space-3: 0.75rem; /* 12px */
  --space-4: 1rem; /* 16px */
  --space-5: 1.25rem; /* 20px */
  --space-6: 1.5rem; /* 24px */
  --space-8: 2rem; /* 32px */
  --space-10: 2.5rem; /* 40px */
  --space-12: 3rem; /* 48px */
  --space-16: 4rem; /* 64px */
  --space-20: 5rem; /* 80px */
  --space-24: 6rem; /* 96px */

  /* --- Parrilla: 4 columnas móvil / 12 desktop --- */
  --grid-columns-mobile: 4;
  --grid-columns-desktop: 12;
  --container-max: 75rem; /* 1200px */
  --container-pad-mobile: var(--space-4);
  --container-pad-desktop: var(--space-8);
  --gutter: var(--space-4);

  /* --- Bordes, radios, sombras (editorial: sombras mínimas) --- */
  --radius-sm: 2px;
  --radius-md: 6px;
  --radius-pill: 999px;
  --border-width: 1px;
  --border-width-strong: 2px;
  --shadow-card: 0 1px 0 0 rgb(26 23 20 / 0.08);
  --shadow-raised: 0 8px 24px rgb(26 23 20 / 0.14);

  /* --- Movimiento: 200-300ms, respetando prefers-reduced-motion --- */
  --motion-duration: 240ms;
  --motion-easing: cubic-bezier(0.2, 0, 0, 1);

  /* --- Foco visible --- */
  --focus-outline-width: 3px;
  --focus-outline-offset: 2px;

  /* --- Targets táctiles (objetivo 44px, mínimo WCAG 24px) --- */
  --touch-target-min: 2.75rem; /* 44px */
}

/* --- Tema oscuro: tokens duplicados, AA verificado --- */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --color-primary: #ff7a6b;
    --color-primary-hover: #ff9485;
    --color-primary-active: #ffa79b;
    --color-on-primary: #1a0b08;
    --color-institutional: #a9bee8;
    --color-institutional-hover: #c3d3f2;
    --color-on-institutional: #0e1626;

    --color-paper: #161310;
    --color-surface: #1f1b17;
    --color-surface-raised: #29241f;
    --color-ink: #f5f0e8;
    --color-ink-muted: #c9c2b4;
    --color-line: #4a443b;
    --color-line-strong: #f5f0e8;

    --color-state-convocada-text: #ffc46b;
    --color-state-convocada-bg: #3a2a12;
    --color-state-confirmada-text: #7ee2a8;
    --color-state-confirmada-bg: #123524;
    --color-state-cancelada-text: #ff9a94;
    --color-state-cancelada-bg: #3d1717;
    --color-state-finalitzada-text: #c9c2b4;
    --color-state-finalitzada-bg: #2a2723;

    --color-error-text: #ff9a94;
    --color-error-bg: #3d1717;
    --color-success-text: #7ee2a8;
    --color-success-bg: #123524;
    --color-focus-ring: #ff7a6b;

    --shadow-card: 0 1px 0 0 rgb(0 0 0 / 0.4);
    --shadow-raised: 0 8px 24px rgb(0 0 0 / 0.5);
  }
}

:root[data-theme="dark"] {
  --color-primary: #ff7a6b;
  --color-primary-hover: #ff9485;
  --color-primary-active: #ffa79b;
  --color-on-primary: #1a0b08;
  --color-institutional: #a9bee8;
  --color-institutional-hover: #c3d3f2;
  --color-on-institutional: #0e1626;

  --color-paper: #161310;
  --color-surface: #1f1b17;
  --color-surface-raised: #29241f;
  --color-ink: #f5f0e8;
  --color-ink-muted: #c9c2b4;
  --color-line: #4a443b;
  --color-line-strong: #f5f0e8;

  --color-state-convocada-text: #ffc46b;
  --color-state-convocada-bg: #3a2a12;
  --color-state-confirmada-text: #7ee2a8;
  --color-state-confirmada-bg: #123524;
  --color-state-cancelada-text: #ff9a94;
  --color-state-cancelada-bg: #3d1717;
  --color-state-finalitzada-text: #c9c2b4;
  --color-state-finalitzada-bg: #2a2723;

  --color-error-text: #ff9a94;
  --color-error-bg: #3d1717;
  --color-success-text: #7ee2a8;
  --color-success-bg: #123524;
  --color-focus-ring: #ff7a6b;

  --shadow-card: 0 1px 0 0 rgb(0 0 0 / 0.4);
  --shadow-raised: 0 8px 24px rgb(0 0 0 / 0.5);
}
```

### `src/env.d.ts`

```
/// <reference path="../.astro/types.d.ts" />
```

### `src/i18n/ca.ts`

```
/*
 * Diccionario catalán (idioma por defecto).
 * Ninguna cadena de UI puede hardcodearse en componentes: todo sale
 * de aquí (y de es.ts). Paridad de claves verificada por
 * `npm run check:i18n` (el build falla si falta una clave).
 * Las claves son planas ("seccion.clave") a propósito: el script de
 * paridad compara conjuntos de claves sin ambigüedad.
 */
export const ca = {
  "site.name": "Comissió de Comunicació de Vagues",
  "site.tagline": "Informació clara, veraç i actualitzada sobre les vagues estudiantils del centre",
  "a11y.skipToContent": "Salta al contingut principal",
  "nav.home": "Inici",
  "nav.calendar": "Calendari",
  "nav.reports": "Comunicats",
  "nav.map": "Mapa",
  "nav.chat": "Xat",
  "nav.subscribe": "Subscripció",
  "nav.contact": "Contacte",
  "nav.about": "Qui som",
  "nav.legalFramework": "Marc legal",
  "nav.aboutWebsite": "Sobre aquesta web",
  "nav.legalNotice": "Avís legal",
  "nav.privacy": "Privacitat",
  "nav.cookies": "Cookies",
  "nav.languageCa": "Català",
  "nav.languageEs": "Castellano",
  "hero.noStrike.title": "Actualment no hi ha cap vaga convocada",
  "hero.noStrike.body": "T'hi avisarem aquí i per email quan es convoqui'n.",
  "hero.noStrike.cta": "Avisa'm per email",
  "hero.upcoming.title": "Hi ha una vaga convocada",
  "hero.upcoming.countdownLabel": "Temps fins a la vaga",
  "hero.upcoming.cta": "Més informació",
  "hero.today.title": "Avui hi ha vaga",
  "hero.finished.title": "La vaga ha finalitzat",
  "hero.urgent.banner": "Vaga convocada amb poc marge: consulta el comunicat urgent.",
  "home.purposeTitle": "Qui som i per a què",
  "home.quickLinksTitle": "Accesos ràpids",
  "home.howItWorksTitle": "Com funciona",
  "calendar.title": "Calendari de vagues",
  "reports.title": "Comunicats",
  "reports.savePdf": "Desa en PDF",
  "map.title": "Punts de concentració",
  "chat.title": "Xat d'informació",
  "chat.automatedNotice": "Sóc un assistent automàtic, no una persona. Si necessites parlar amb algú de la comissió, pots fer-ho des de la pàgina de contacte.",
  "contact.title": "Contacte",
  "contact.send": "Envia el missatge",
  "subscribe.title": "Subscripció per email",
  "subscribe.cta": "Subscriure'm",
  "subscribe.under14": "Si tens menys de 14 anys, parla abans amb la teva família.",
  "footer.rights": "Comissió de Comunicació de Vagues",
  "status.convocada": "Convocada",
  "status.confirmada": "Confirmada",
  "status.cancelada": "Cancel·lada",
  "status.finalitzada": "Finalitzada",
  "legal.guidanceOnly": "Aquesta informació té caràcter orientatiu i no constitueix assessorament legal. Consulta el NOFC del teu centre i la Direcció per conèixer el procediment exacte aplicable.",
  "phase0.title": "Fase 0 — Fonaments",
  "phase0.intro": "Pàgina tècnica de verificació de la Fase 0: tokens de disseny, components base i model de contingut. La pàgina d'inici completa arribarà a la Fase 1.",
  "phase0.pendingNotice": "Dades pendents: el domini, l'email genèric, el text literal del NOFC, els punts de concentració i les xarxes socials no estan confirmats (vegeu PENDENTS.md). No s'ha inventat cap dada.",
  "phase0.exampleBadge": "Exemple",
  "phase0.componentsTitle": "Components base",
  "phase0.tokensTitle": "Tokens de disseny",
  "phase0.membersTitle": "Membres (forma pública provisional)",
  "phase0.membersPending": "Forma pública per defecte: nom + inicial del cognom, sense foto. Pendent d'autorització de les famílies (P5).",
  "form.name": "Nom",
  "form.email": "Adreça electrònica",
  "form.message": "Missatge",
  "form.required": "Camp obligatori",
} as const;

/*
 * Tipo del diccionario: mismas claves que `ca`, valores string.
 * `as const` en el objeto daría tipos literales incompatibles con
 * la versión en castellano; este tipo mapeado es la paridad real.
 */
export type Dictionary = { [K in keyof typeof ca]: string };
export type DictionaryKey = keyof Dictionary;
```

### `src/i18n/es.ts`

```
/*
 * Diccionario castellano. Debe tener EXACTAMENTE las mismas claves
 * que ca.ts (verificado por `npm run check:i18n`). El tipo impone la
 * paridad en tiempo de compilación: si falta una clave, `astro check`
 * falla. Traducción natural y profesional, no literal (sección 2.2).
 * El nombre oficial de la comisión se mantiene en catalán también en
 * la versión en castellano (decisión en SUPUESTOS.md).
 */
import type { Dictionary } from "./ca";

export const es: Record<keyof Dictionary, string> = {
  "site.name": "Comissió de Comunicació de Vagues",
  "site.tagline": "Información clara, veraz y actualizada sobre las huelgas estudiantiles del centro",
  "a11y.skipToContent": "Saltar al contenido principal",
  "nav.home": "Inicio",
  "nav.calendar": "Calendario",
  "nav.reports": "Comunicados",
  "nav.map": "Mapa",
  "nav.chat": "Chat",
  "nav.subscribe": "Suscripción",
  "nav.contact": "Contacto",
  "nav.about": "Quiénes somos",
  "nav.legalFramework": "Marco legal",
  "nav.aboutWebsite": "Sobre esta web",
  "nav.legalNotice": "Aviso legal",
  "nav.privacy": "Privacidad",
  "nav.cookies": "Cookies",
  "nav.languageCa": "Català",
  "nav.languageEs": "Castellano",
  "hero.noStrike.title": "Actualmente no hay ninguna huelga convocada",
  "hero.noStrike.body": "Te avisaremos aquí y por email cuando se convoquen.",
  "hero.noStrike.cta": "Avísame por email",
  "hero.upcoming.title": "Hay una huelga convocada",
  "hero.upcoming.countdownLabel": "Tiempo hasta la huelga",
  "hero.upcoming.cta": "Más información",
  "hero.today.title": "Hoy hay huelga",
  "hero.finished.title": "La huelga ha finalizado",
  "hero.urgent.banner": "Huelga convocada con poco margen: consulta el comunicado urgente.",
  "home.purposeTitle": "Quiénes somos y para qué",
  "home.quickLinksTitle": "Accesos rápidos",
  "home.howItWorksTitle": "Cómo funciona",
  "calendar.title": "Calendario de huelgas",
  "reports.title": "Comunicados",
  "reports.savePdf": "Guardar en PDF",
  "map.title": "Puntos de concentración",
  "chat.title": "Chat de información",
  "chat.automatedNotice": "Soy un asistente automático, no una persona. Si necesitas hablar con alguien de la comisión, puedes hacerlo desde la página de contacto.",
  "contact.title": "Contacto",
  "contact.send": "Enviar el mensaje",
  "subscribe.title": "Suscripción por email",
  "subscribe.cta": "Suscribirme",
  "subscribe.under14": "Si tienes menos de 14 años, habla antes con tu familia.",
  "footer.rights": "Comissió de Comunicació de Vagues",
  "status.convocada": "Convocada",
  "status.confirmada": "Confirmada",
  "status.cancelada": "Cancelada",
  "status.finalitzada": "Finalizada",
  "legal.guidanceOnly": "Esta información tiene carácter orientativo y no constituye asesoramiento legal. Consulta el NOFC de tu centro y la Dirección para conocer el procedimiento exacto aplicable.",
  "phase0.title": "Fase 0 — Fundamentos",
  "phase0.intro": "Página técnica de verificación de la Fase 0: tokens de diseño, componentes base y modelo de contenido. La página de inicio completa llegará en la Fase 1.",
  "phase0.pendingNotice": "Datos pendientes: el dominio, el email genérico, el texto literal del NOFC, los puntos de concentración y las redes sociales no están confirmados (véase PENDENTS.md). No se ha inventado ningún dato.",
  "phase0.exampleBadge": "Ejemplo",
  "phase0.componentsTitle": "Componentes base",
  "phase0.tokensTitle": "Tokens de diseño",
  "phase0.membersTitle": "Miembros (forma pública provisional)",
  "phase0.membersPending": "Forma pública por defecto: nombre + inicial del apellido, sin foto. Pendiente de autorización de las familias (P5).",
  "form.name": "Nombre",
  "form.email": "Dirección de correo electrónico",
  "form.message": "Mensaje",
  "form.required": "Campo obligatorio",
};
```

### `src/i18n/ui.ts`

```
/*
 * Acceso tipado a los diccionarios y utilidades de idioma (Fase 0).
 * - Fechas siempre con Intl.DateTimeFormat y timeZone Europe/Madrid.
 * - El idioma del navegador SOLO sugiere (banner en Fase 1), nunca
 *   redirige automáticamente.
 */
import { ca, type Dictionary } from "./ca";
import { es } from "./es";
import { SITE, type Locale } from "../config/site";

export type { Locale };
export type { Dictionary };

const dictionaries: Record<Locale, Dictionary> = { ca, es };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export function isLocale(value: string): value is Locale {
  return (SITE.locales as readonly string[]).includes(value);
}

/** Formatea una fecha/hora en Europe/Madrid, en el idioma de la página. */
export function formatDate(
  locale: Locale,
  date: Date | string,
  options: Intl.DateTimeFormatOptions = {},
): string {
  const tag = locale === "ca" ? "ca-ES" : "es-ES";
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(tag, {
    ...options,
    timeZone: SITE.timeZone,
  }).format(value);
}

/** Ruta localizada: localizedPath("es", "calendari") -> "/es/calendari" */
export function localizedPath(locale: Locale, path = ""): string {
  const clean = path.replace(/^\/+/, "");
  return clean ? `/${locale}/${clean}` : `/${locale}/`;
}
```

### `src/layouts/BaseLayout.astro`

```
---
/*
 * BaseLayout (Fase 0) — estructura mínima reutilizable.
 * La navegación completa (header/footer) llega en la Fase 1; aquí solo: lang correcto, meta base,
 * skip link, fuentes self-hosted latin-ext y CSS global de tokens.
 */
import "../design/global.css";
import "@fontsource/archivo/400.css";
import "@fontsource/archivo/500.css";
import "@fontsource/archivo/600.css";
import "@fontsource/archivo/700.css";
import "@fontsource/fraunces/600.css";
import "@fontsource/fraunces/700.css";
import { getDictionary, type Locale } from "../i18n/ui";

interface Props {
  locale: Locale;
  title: string;
  description?: string;
}

const { locale, title, description } = Astro.props;
const dict = getDictionary(locale);
const langTag = locale === "ca" ? "ca" : "es";
---

<!doctype html>
<html lang={langTag}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    {description && <meta name="description" content={description} />}
    <meta name="generator" content={Astro.generator} />
    <!--
      PENDENT (PEND-01): canonical, hreflang absolutos y Open Graph por
      idioma se activan en la Fase 6 cuando exista dominio real.
      El favicon/monograma CCV definitivo se diseña en la Fase 1 (6.4).
    -->
  </head>
  <body>
    <a class="skip-link" href="#main">{dict["a11y.skipToContent"]}</a>
    <nav aria-label="Idioma">
      <a href="/ca/" hreflang="ca" lang="ca" aria-current={locale === "ca" ? "page" : undefined}>Català</a>
      <a href="/es/" hreflang="es" lang="es" aria-current={locale === "es" ? "page" : undefined}>Castellano</a>
    </nav>
    <slot />
  </body>
</html>
```

### `src/pages/ca/index.astro`

```
---
/*
 * Página de verificación de la Fase 0 (CA).
 * NO es la home definitiva: eso es la Fase 1. Aquí se demuestra que
 * los tokens, los componentes base y el modelo de contenido funcionan.
 */
import { getCollection } from "astro:content";
import BaseLayout from "../../layouts/BaseLayout.astro";
import Button from "../../components/base/Button.astro";
import Card from "../../components/base/Card.astro";
import Input from "../../components/base/Input.astro";
import StatusBadge from "../../components/base/StatusBadge.astro";
import { getDictionary } from "../../i18n/ui";

const locale = "ca" as const;
const dict = getDictionary(locale);

const membres = await getCollection("membres");
const exempleVaga = (await getCollection("vagues")).find(
  (entry) => entry.data.idioma === "ca" && entry.data.status === "example",
);
---

<BaseLayout locale={locale} title={`${dict["phase0.title"]} | ${dict["site.name"]}`} description={dict["phase0.intro"]}>
  <main id="main" class="container phase0">
    <p class="badge-example" data-source="example">{dict["phase0.exampleBadge"]} — Fase 0</p>
    <h1>{dict["site.name"]}</h1>
    <p class="lead">{dict["site.tagline"]}</p>

    <h2>{dict["phase0.title"]}</h2>
    <p>{dict["phase0.intro"]}</p>

    <!-- PENDENT: dominio, email genérico, NOFC literal, puntos y redes
         sociales sin confirmar (P1/P3/P6/P8/P9). Ver PENDENTS.md. -->
    <p class="notice-pending" data-pending="true">{dict["phase0.pendingNotice"]}</p>

    <h2>{dict["phase0.componentsTitle"]}</h2>
    <div class="demo-row">
      <Button href="/ca/" variant="primary">{dict["hero.noStrike.cta"]}</Button>
      <Button href="/ca/" variant="institutional">{dict["hero.upcoming.cta"]}</Button>
      <Button href="/ca/" variant="ghost">{dict["nav.home"]}</Button>
    </div>

    <div class="demo-row" aria-label="Estats de vaga">
      <StatusBadge status="convocada" label={dict["status.convocada"]} />
      <StatusBadge status="confirmada" label={dict["status.confirmada"]} />
      <StatusBadge status="cancel·lada" label={dict["status.cancelada"]} />
      <StatusBadge status="finalitzada" label={dict["status.finalitzada"]} />
    </div>

    <form method="dialog" aria-label={dict["phase0.componentsTitle"]}>
      <Input id="demo-nom" name="nom" label={dict["form.name"]} autocomplete="name" required requiredText={dict["form.required"]} />
      <Input id="demo-email" name="email" label={dict["form.email"]} type="email" autocomplete="email" required requiredText={dict["form.required"]} />
    </form>

    {
      exempleVaga && (
        <Card>
          <Fragment slot="header">
            <span class="badge-example" data-source="example">
              {dict["phase0.exampleBadge"]}
            </span>
            <StatusBadge status={exempleVaga.data.estat} label={dict["status.convocada"]} />
          </Fragment>
          <h3 data-source="example">{exempleVaga.data.titol}</h3>
          <p data-source="example">{exempleVaga.data.motius}</p>
        </Card>
      )
    }

    <h2>{dict["phase0.membersTitle"]}</h2>
    <p>{dict["phase0.membersPending"]}</p>
    <ul class="members">
      {
        membres.map((m) => (
          <li>
            <span class="member-avatar" aria-hidden="true">
              {m.data.nomPublic.charAt(0)}
            </span>
            <span data-pending="true">{m.data.nomPublic}</span>
          </li>
        ))
      }
    </ul>
  </main>
</BaseLayout>

<style>
  .phase0 {
    padding-block: var(--space-8) var(--space-16);
  }

  .lead {
    font-size: var(--text-lead);
    max-width: var(--measure);
  }

  .demo-row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    margin-block: var(--space-4);
  }

  .members {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-3);
  }

  .members li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    font-weight: 600;
  }

  .member-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--touch-target-min);
    height: var(--touch-target-min);
    border-radius: var(--radius-pill);
    background: var(--color-institutional);
    color: var(--color-on-institutional);
    font-family: var(--font-display);
    font-weight: 700;
  }
</style>
```

### `src/pages/es/index.astro`

```
---
/*
 * Página de verificación de la Fase 0 (ES).
 * NO es la home definitiva: eso es la Fase 1. Aquí se demuestra que
 * los tokens, los componentes base y el modelo de contenido funcionan
 * también en castellano, con el mismo conjunto de claves de diccionario.
 */
import { getCollection } from "astro:content";
import BaseLayout from "../../layouts/BaseLayout.astro";
import Button from "../../components/base/Button.astro";
import Card from "../../components/base/Card.astro";
import Input from "../../components/base/Input.astro";
import StatusBadge from "../../components/base/StatusBadge.astro";
import { getDictionary } from "../../i18n/ui";

const locale = "es" as const;
const dict = getDictionary(locale);

const membres = await getCollection("membres");
const exempleVaga = (await getCollection("vagues")).find(
  (entry) => entry.data.idioma === "es" && entry.data.status === "example",
);
---

<BaseLayout locale={locale} title={`${dict["phase0.title"]} | ${dict["site.name"]}`} description={dict["phase0.intro"]}>
  <main id="main" class="container phase0">
    <p class="badge-example" data-source="example">{dict["phase0.exampleBadge"]} — Fase 0</p>
    <h1>{dict["site.name"]}</h1>
    <p class="lead">{dict["site.tagline"]}</p>

    <h2>{dict["phase0.title"]}</h2>
    <p>{dict["phase0.intro"]}</p>

    <!-- PENDENT: dominio, email genérico, NOFC literal, puntos y redes
         sociales sin confirmar (P1/P3/P6/P8/P9). Ver PENDENTS.md. -->
    <p class="notice-pending" data-pending="true">{dict["phase0.pendingNotice"]}</p>

    <h2>{dict["phase0.componentsTitle"]}</h2>
    <div class="demo-row">
      <Button href="/es/" variant="primary">{dict["hero.noStrike.cta"]}</Button>
      <Button href="/es/" variant="institutional">{dict["hero.upcoming.cta"]}</Button>
      <Button href="/es/" variant="ghost">{dict["nav.home"]}</Button>
    </div>

    <div class="demo-row" aria-label="Estados de huelga">
      <StatusBadge status="convocada" label={dict["status.convocada"]} />
      <StatusBadge status="confirmada" label={dict["status.confirmada"]} />
      <StatusBadge status="cancel·lada" label={dict["status.cancelada"]} />
      <StatusBadge status="finalitzada" label={dict["status.finalitzada"]} />
    </div>

    <form method="dialog" aria-label={dict["phase0.componentsTitle"]}>
      <Input id="demo-nombre" name="nombre" label={dict["form.name"]} autocomplete="name" required requiredText={dict["form.required"]} />
      <Input id="demo-email" name="email" label={dict["form.email"]} type="email" autocomplete="email" required requiredText={dict["form.required"]} />
    </form>

    {
      exempleVaga && (
        <Card>
          <Fragment slot="header">
            <span class="badge-example" data-source="example">
              {dict["phase0.exampleBadge"]}
            </span>
            <StatusBadge status={exempleVaga.data.estat} label={dict["status.convocada"]} />
          </Fragment>
          <h3 data-source="example">{exempleVaga.data.titol}</h3>
          <p data-source="example">{exempleVaga.data.motius}</p>
        </Card>
      )
    }

    <h2>{dict["phase0.membersTitle"]}</h2>
    <p>{dict["phase0.membersPending"]}</p>
    <ul class="members">
      {
        membres.map((m) => (
          <li>
            <span class="member-avatar" aria-hidden="true">
              {m.data.nomPublic.charAt(0)}
            </span>
            <span data-pending="true">{m.data.nomPublic}</span>
          </li>
        ))
      }
    </ul>
  </main>
</BaseLayout>

<style>
  .phase0 {
    padding-block: var(--space-8) var(--space-16);
  }

  .lead {
    font-size: var(--text-lead);
    max-width: var(--measure);
  }

  .demo-row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    margin-block: var(--space-4);
  }

  .members {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-3);
  }

  .members li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    font-weight: 600;
  }

  .member-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--touch-target-min);
    height: var(--touch-target-min);
    border-radius: var(--radius-pill);
    background: var(--color-institutional);
    color: var(--color-on-institutional);
    font-family: var(--font-display);
    font-weight: 700;
  }
</style>
```

### `src/pages/index.astro`

```
---
/*
 * Raíz: el catalán es el idioma por defecto (sección 4).
 * NO hay redirección automática por idioma del navegador en el sitio
 * real. Esta raíz ofrece enlaces visibles sin redirección automática.
 */
---

<!doctype html>
<html lang="ca">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Comissió de Comunicació de Vagues</title>
  </head>
  <body>
    <p>
      <a href="/ca/">Català</a> · <a href="/es/">Castellano</a>
    </p>
  </body>
</html>
```

### `tsconfig.json`

```
{
  "extends": "astro/tsconfigs/strict",
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": false
  },
  "include": ["src", "astro.config.mjs", "scripts/**/*.mjs"],
  "exclude": ["dist", "node_modules", ".astro"]
}
```

## 4. Cómo probarlo

Con Node 22.23.4 o superior:

```bash
npm ci
npm run verify:phase0
npm run dev -- --host 0.0.0.0
```

Abrir `/ca/` y `/es/`. El selector cambia de idioma sin JavaScript. El sitio mostrado es una demostración de componentes; no contiene todavía el inicio, chat ni formularios finales. En el entorno actual se usó `npm exec --yes --package=node@22.23.4 -- npm run verify:phase0` porque el Node global es anterior al mínimo.

## 5. Definition of Done de los fundamentos

- [x] Proyecto estático y TypeScript estricto: `astro check`, 0 errores, 0 avisos, 0 sugerencias.
- [x] Tokens y componentes base; contraste de combinaciones documentado en `docs/design-tokens.md`. La auditoría real en navegadores y dispositivos está prevista para Fase 6.
- [x] Diccionarios CA/ES tipados: 59 claves por idioma; paridad incorporada al build. Prueba negativa: una clave alterada hizo fallar la comprobación y se restauró.
- [x] Colecciones y esquema de contenido: build correcto y prueba negativa de número de comunicado inválido, restaurado después.
- [x] Ejemplos y pendientes identificados; datos de menores limitados a nombre e inicial.
- [x] `PENDENTS.md` y `SUPUESTOS.md` creados; lint y comprobación automática de marcadores ejecutados.
- [x] `npm audit`: 0 vulnerabilidades en el momento de la prueba. No sustituye futuras auditorías de seguridad.
- [ ] Pendientes de fases posteriores: web final, legal, correo, chat, mapa, dominio, accesibilidad y rendimiento medidos.

## 6. Contenido de PENDENTS.md y SUPUESTOS.md

Sus decisiones siguen pendientes de las personas indicadas; no se han convertido en hechos confirmados.

### `PENDENTS.md`

````markdown
# PENDENTS.md — Datos y decisiones pendientes (Regla Zero, sección 1.4)

Todo lo que no ha aportado explícitamente el cliente queda registrado
aquí. Nada de esta tabla puede inventarse: se integra solo cuando
llegue el dato, en el sitio indicado.

Cuestionario pre-flight (0.3) respondido por el cliente el 2026-12-06.
Resumen fiel de las respuestas (sin reinterpretar en silencio):

- P1: «sí» habrá dominio; lo titulará un adulto: su padre. Nombre del
  titular y dominio exacto: no facilitados.
- P2: la comisión está aprobada por la dirección; «algo más o menos
  serio» → comisión con visto bueno de la dirección.
- P3: el email genérico «ya se verá»; cree que será con dominio propio
  pero no lo asegura. Gestor: sin decidir.
- P4: no hay profesor/a ni AMPA que maneje la web; la maneja el propio
  cliente. (Conflicto a resolver: las cuentas técnicas deben ser de un
  adulto, sección 7; el padre como titular es el candidato natural.)
- P5: autorización de familias «aún no».
- P6: texto literal del NOFC: «no sé».
- P7: ninguna vaga real convocada o prevista.
- P8: puntos de concentración «ya lo haremos».
- P9: redes sociales oficiales: «no sé».
- P10: presupuesto 0 €/mes con pruebas gratuitas (incl. dominio
  gratuito de prueba, a concretar).
- P11: «sí hay, será una clave de DeepSeek, creo». Clave NO entregada.
- P12: sin proveedor de email preferido.
- P13: sin colores/logo del instituto que usar.
- P14: modo claro y oscuro «si queda bien»; si no, solo claro. Y que
  se pueda cambiar el idioma «de … castellano y catalán» (texto
  ambiguo: podría mencionar también inglés; ver PEND-30).

| ID | Categoría | Qué falta | Quién lo aporta | Dónde impacta | Cómo se integrará |
|---|---|---|---|---|---|
| PEND-01 | credenciales técnicas | Dominio real exacto y nombre del titular adulto (el padre del cliente) | Cliente / su padre | `astro.config.mjs` (`site`), OG, sitemap, email (SPF/DKIM/DMARC) | Rellenar `site` en la config y `SITE.siteUrl` en `src/config/site.ts`; activar URLs absolutas en Fase 6 |
| PEND-02 | autorizaciones | Confirmación escrita del visto bueno de la dirección (P2 verbal: «aprobado por la dirección») | Comisión / dirección del centro | Avís legal, tono institucional, página «Sobre aquesta web» | Archivar la confirmación y citarla en el avís legal (Fase 5/6); mientras tanto no se presenta como web oficial del centro ni se afirma el visto bueno como hecho verificado |
| PEND-03 | credenciales técnicas | Email genérico de la comisión (¿con dominio propio?) y quién lo gestiona (P3) | Cliente | `src/config/contact.ts`, formulario de contacto, derechos RGPD, security.txt | Rellenar `CONTACT.genericEmail` en un solo sitio; la web lo muestra sin tocar componentes |
| PEND-04 | credenciales técnicas | Adulto responsable de las cuentas técnicas (hosting, email, IA). Hoy: «la manejo yo» (P4), incompatible con la sección 7 (cuentas a nombre de un adulto) | Cliente / su padre / centro | Hosting, email, chat IA, suscripciones | Crear todas las cuentas a nombre del adulto acordado (candidato: el padre titular del dominio) y guardar credenciales en un gestor compartido (Fase 7) |
| PEND-05 | autorizaciones | Autorización escrita de tutores de CADA miembro para: a) cognom complet, b) foto, c) curso (P5: «aún no») | Familias/tutores vía centro/comisión | `src/content/membres/*`, página «Qui som» | Con autorización por alumno: `autoritzat: true`, `nomPublic` con cognom, `curs` y foto si aplica. Sin autorización: solo nombre + inicial, sin foto, sin curso (ya aplicado) |
| PEND-06 | textos legales | Texto literal del NOFC sobre comunicación previa de huelgas (P6: «no sé») | Comisión / dirección (copia del NOFC) | Sección «Marc legal», chat, FAQ | Añadir la cita literal marcada `data-pending="true"` hasta recibirla; mientras tanto solo se cita la LODE art. 8 (redacción LOMLOE) con carácter orientativo |
| PEND-07 | textos legales | Fecha de «última revisión» de la información legal y validación del texto por el centro | Comisión / dirección | «Marc legal», chat | Campo visible en la página legal; se rellena al validar el texto |
| PEND-08 | contenido | Primera vaga real verificada: fecha/hora, convocante, motivos atribuidos y fuente oficial (P7: ninguna de momento) | Comisión (desde la organización convocante) | Hero (máquina de estados), calendario, chat, RSS, OG | Crear entrada en `src/content/vagues/` con `status: published`, `source: client`, `fontOficialUrl` y `verificatEl`; retirar o mantener el ejemplo marcado como ejemplo |
| PEND-09 | contenido | Puntos de concentración reales: dirección exacta y/o coordenadas, hora (P8: «ya lo haremos») | Comisión | `src/content/punts/*`, mapa (Fase 3) | Rellenar entradas de punts con `adreca`/`lat`/`lng`; sin coordenadas verificadas no aparecen en el mapa, solo en lista marcada |
| PEND-10 | contenido | URLs reales de redes sociales oficiales, si existen (P9: «no sé») | Comisión | `src/config/contact.ts` (`CONTACT.social`), footer, compartir | Rellenar solo URLs facilitadas; mientras tanto no se muestra ningún enlace social |
| PEND-11 | credenciales técnicas | Cuenta de hosting gratuita a nombre de adulto (dominio gratuito de prueba u otro) y plataforma elegida (P10) | Adulto titular (PEND-04) | Despliegue, funciones serverless (Fases 4-5) | Decidir plataforma (Cloudflare Pages / Netlify / Vercel) con el adulto; documentar en MANTENIMENT.md (Fase 7) |
| PEND-12 | credenciales técnicas | Proveedor de email, dominio alineado, registros SPF + DKIM + DMARC (P12: sin preferencia) | Adulto titular + comisión | Suscripciones (Fase 5), contacto (Fase 4) | Elegir proveedor con capa gratuita y servidores UE si es posible; paso a paso en este archivo y en MANTENIMENT.md |
| PEND-13 | credenciales técnicas | Clave de API de DeepSeek (P11: «creo que habrá una»), modelo y coste real estimado. NUNCA entregar la clave por chat ni por el repo | Cliente (a nombre del adulto, PEND-04) | Chat IA (Fase 4) | Guardar en variable de entorno `AI_API_KEY` del hosting (ver `.env.example`). En Fase 4, mientras no exista clave, plantear un modo simulado marcado como ejemplo |
| PEND-14 | textos legales | Responsable del tratamiento RGPD (una comisión de estudiantes no es persona jurídica) y email para ejercer derechos | Comisión con dirección/AMPA | Política de privacidad, suscripciones, contacto | Nombrar responsable (recomendación del encargo: acordarlo con dirección o AMPA) y reflejarlo en la política de privacidad |
| PEND-15 | textos legales | Redacción exacta validada del aviso para menores de 14 años en el alta de suscripción (LOPDGDD art. 7) | Centro / comisión | Formulario de suscripción (Fase 5) | Proponer un texto en Fase 5 y sustituirlo por el validado antes de publicar |
| PEND-16 | textos legales | Plazos de retención a validar: mensajes de contacto (propuesta 12 meses), registros de chat anonimizados (≤90 días), purga de bajas de suscripción (propuesta 30 días) | Comisión / centro | Privacidad, contacto, chat, suscripciones | Aplicar los plazos acordados en servidor/cron y reflejarlos en la política de privacidad |
| PEND-17 | decisiones de diseño | Identidad visual definitiva: monograma/símbolo CCV, favicon y variantes (P13: sin logo/colores del instituto) | Comisión (propuesta de diseño Fase 1) | Header, favicon, OG, comunicados PDF | Diseñar símbolo propio sencillo (6.4) y aprobarlo; los tokens de color ya están fijados en `tokens.css` |
| PEND-18 | decisiones de diseño | ¿Turnstile u otra protección anti-spam además de honeypot + tiempo mínimo? (sección 5.5) | Comisión / adulto técnico | Formulario de contacto (Fase 4) | Decidir en Fase 4; por defecto honeypot + tiempo mínimo + rate limit, sin fricción |
| PEND-19 | decisiones de diseño | Almacenamiento de suscriptores: SQLite/Turso, KV u opción no-code, con residencia de datos en la UE (sección 7) | Adulto titular + comisión | Suscripciones (Fase 5) | Decidir en Fase 5 sopesando RGPD/residencia; documentar exportación/backup |
| PEND-20 | credenciales técnicas | Variables de entorno completas de producción (IA, email SMTP, Turnstile si aplica): ver `.env.example` | Adulto titular | Hosting (Fases 4-5) | Rellenar en el panel del hosting; el repo solo contiene `.env.example` con valores ficticios |
| PEND-21 | contenido | Textos verbatim de PROPÒSIT y PROCÉS en castellano validados por la comisión (la traducción natural es de la Fase 0/1, sección 2.2) | Comisión | Home (Fase 1) | La comisión revisa la traducción propuesta y confirma o corrige el texto |
| PEND-22 | autorizaciones | Revisión anual de autorizaciones de miembros al cambiar la composición cada curso (sección 2.1) | Comisión entrante + centro | `src/content/membres/*` | Procedimiento en MANTENIMENT.md (Fase 7): rotación anual con `autoritzat` por alumno |
| PEND-30 | decisiones de diseño | Aclarar si en P14 se pidió también inglés («idioma de ingle[s?], castellano y catalán») o solo «entre castellano y catalán». El encargo (sección 4) define solo CA/ES | Cliente | i18n completo (diccionarios, rutas, hreflang) | Por defecto CA/ES (encargo). Si se confirma inglés, sería fase extra con diccionario EN completo y paridad verificada; no se implementa a ciegas (0.4 scope creep) |

````

### `SUPUESTOS.md`

````markdown
# SUPUESTOS.md — Decisiones sin confirmación explícita (sección 1.4)

Cada supuesto indica su impacto y cómo revertirlo. Si el cliente
confirma o corrige algo, se mueve de aquí a PENDENTS.md (resuelto) o
se corrige en el código indicado.

| # | Supuesto | Base | Impacto si es falso | Cómo revertirlo |
|---|---|---|---|---|
| S-01 | La web es de la comisión con visto bueno de la dirección (no web oficial del centro) | Respuesta P2 del cliente: «aprobado por la dirección» | El avís legal y el tono deberían ser los del centro | Cambiar el texto del avís legal (Fase 5) y el pie institucional; confirmación escrita en PEND-02 |
| S-02 | El titular del dominio será un adulto de la familia del cliente (su padre); nombre y dominio pendientes | Respuesta P1 | Hosting/email/DKIM ligados a otra persona | Rellenar `SITE.siteUrl` (`src/config/site.ts`) y `site` en `astro.config.mjs` (PEND-01) |
| S-03 | El email genérico será probablemente con dominio propio, pero no se afirma | Respuesta P3: «creo que será con dominio, pero no lo aseguro» | Contacto, derechos RGPD y security.txt usarían otro buzón | Un solo cambio en `src/config/contact.ts` (`CONTACT.genericEmail`) |
| S-04 | Forma pública de miembros: nombre + inicial del apellido, sin foto y sin curso | P5: autorización «aún no» + sección 2.3 | Con autorización se publicaría más (cognom, foto, curso) | Por alumno en `src/content/membres/*`: `autoritzat: true` + campos (PEND-05). NUNCA se han escrito cognoms completos en el repo |
| S-05 | Catalán por defecto y castellano completo; el inglés NO se implementa | Encargo sección 4 (solo CA/ES) y respuesta P14 ambigua («ingle…») | Si se confirmó inglés, faltaría el tercer idioma | Fase extra: diccionario EN + paridad + rutas `/en/` (PEND-30) |
| S-06 | Modo claro y oscuro, porque ambos cumplen AA (ratios en `docs/design-tokens.md`) | P14: «si queda bien, claro y oscuro» | Si el cliente prefiere solo claro, sobra el tema oscuro | Quitar el bloque oscuro de `src/design/tokens.css`; toggle en Fase 1 |
| S-07 | Chat con IA en modo simulado local hasta tener clave; proveedor previsto DeepSeek sin confirmar | P11: «será una clave de DeepSeek, creo» (sin clave entregada) | Producción requiere credencial real del cliente | Variable `AI_API_KEY` en hosting (`.env.example`, PEND-13); el modo simulado queda marcado `[EXEMPLE]`/`[EJEMPLO]` |
| S-08 | Presupuesto 0 €/mes con capas gratuitas; el «dominio gratuito» puede tener límites (renovación, subdominio) | P10 | Coste futuro o dominio temporal | Decidir plataforma/dominio con el adulto titular (PEND-11) |
| S-09 | Sin colores/logo del instituto: identidad propia CCV editorial (rojo boletín + azul marino + papel) | P13: «no» + secciones 3.4/6.4 | Si el centro exige su identidad, cambia la paleta | Editar solo `src/design/tokens.css` y el símbolo (Fase 1) |
| S-10 | El nombre oficial «Comissió de Comunicació de Vagues» se mantiene en catalán en la versión en castellano | Sección 4 del encargo | Preferencia contraria de la comisión | Cambiar `site.name` en `src/i18n/es.ts` |
| S-11 | Astro 7.4.14 (Content Collections con loaders glob; Node ≥ 22.23.4) | Actualización de seguridad en Fase 0: Astro 5 presentaba vulnerabilidades | Con el tiempo habrá que actualizar de major | Actualización planificada con build de verificación; el lockfile fija versiones exactas |
| S-12 | Fuentes Archivo + Fraunces self-hosted (Fontsource, OFL), subsets latin + latin-ext con `font-display: swap` | Sección 6.2 (soporte ç, ŀl, acentos) | Si la comisión prefiere otra familia del centro | Cambiar `--font-sans`/`--font-display` en `tokens.css` y los imports en `BaseLayout.astro` |
| S-13 | Sin analítica (ninguna) por defecto | Sección 8 | Si se quiere medir alcance, debe ser sin cookies o con banner | Decisión documentada + script sin cookies (Fase 6) |
| S-14 | Las traducciones al castellano de PROPÒSIT/PROCÉS son naturales, no literales, pendientes de validación | Sección 2.2 | La comisión puede preferir otra redacción | Corregir en diccionarios/home (PEND-21) |

````

## 7. Autoverificación Regla Zero

- Ejecutado `grep -rn "EXEMPLE\|EJEMPLO\|lorem\|TODO\|FIXME" src/` y `npm run check:zero`: 17 líneas con marcas de ejemplo; sin lorem ni TODO/FIXME en `src/`.
- Revisadas fechas, horas, números y URLs en `src/`: las fechas y cifras de huelga y comunicado aparecen en entradas de muestra; no se ha facilitado convocatoria real. Las cifras del esquema son únicamente ejemplos de formato.
- Comprobado que los apellidos completos de los miembros no aparecen en el repositorio de trabajo examinado; los archivos de miembros contienen únicamente nombre e inicial.
- Dominio y contacto genérico vacíos; no se inventan perfiles sociales.
- La comprobación automática busca marcadores, no puede demostrar por sí sola la procedencia de cada dato. Se mantendrá la revisión editorial manual.

FASE 0 COMPLETADA

Bloqueantes para fases posteriores y publicación: dominio, responsable adulto de cuentas y tratamiento, contacto genérico, autorizaciones, textos legales y confirmación del inglés; detalle en `PENDENTS.md`.
