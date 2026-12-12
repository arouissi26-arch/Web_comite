# FASE 2 · Entrega — web completa de la CEFA

Rama `arena/a822e162-web-comite`. Commits `bfe31d7`, `278b2d6`, `753ff5b`
(fase 1 cerrada en `6df81d5` + `ca325f4`).

Todo lo que sigue se ha **ejecutado**, no razonado: capturas en Chromium real,
`print` emulado, formularios y menú accionados con Playwright, medidas tomadas
del DOM. Lo que no se ha podido probar está en §7 y no se presenta como verde.

---

## 1. Qué hay

**31 páginas** (30 públicas + 404), 14 documentos lógicos con hreflang recíproco.

| Sección       | ca                         | es                          |
| ------------- | -------------------------- | --------------------------- |
| Inicio        | `/ca/`                     | `/es/`                      |
| Calendario    | `/ca/calendari/`           | `/es/calendario/`           |
| Comunicados   | `/ca/comunicats/`          | `/es/comunicados/`          |
| Detalle       | `/ca/comunicats/AAAA-NNN/` | `/es/comunicados/AAAA-NNN/` |
| Mapa          | `/ca/mapa/`                | `/es/mapa/`                 |
| Chat          | `/ca/xat/`                 | `/es/chat/`                 |
| Contacto      | `/ca/contacte/`            | `/es/contacto/`             |
| Suscripción   | `/ca/subscripcio/`         | `/es/suscripcion/`          |
| Quiénes somos | `/ca/quisom/`              | `/es/quienes-somos/`        |
| Privacidad    | `/ca/privacitat/`          | `/es/privacidad/`           |
| Aviso legal   | `/ca/avis-legal/`          | `/es/aviso-legal/`          |
| Registro      | `/ca/registre-de-canvis/`  | `/es/registro-de-cambios/`  |

`/` redirige a `/ca/`. `404` sale en el idioma del navegador (`lang` del
documento incluido) y con `noindex`.

## 2. Verificación ejecutada

```
npm run check:tokens   109 archivos · 8 colores · 21 pares · 0 hex fuera
npx astro check        85 archivos · 0 errores · 0 avisos
npx eslint .           0 errores
prettier --check .     al día
npm test               28 tests (24 máquina de estados + 4 cifra del cartel)
npm run build          31 páginas · sitemap 14 URLs · presupuesto ✓
```

**Contraste**: los 21 pares del sistema (fase 1). Nuevos elementos de fase 2
usan sólo pares existentes; el sello en papel pasa a `--print-ink` sobre
`--print-paper` (21:1).

**CLS medido** con `PerformanceObserver` en build de producción, 390 y 1440:
**0,0000** en `/ca/`, `/ca/calendari/` y `/es/`.

**Desbordes horizontales**: 22 rutas × 5 anchos (320/390/768/1024/1440)
= 110 comprobaciones, **0 desbordes, 0 errores de consola**.

**Accesibilidad medida** (13 rutas × 2 anchos): un solo `h1` por página, sin
saltos de nivel, sin controles sin nombre accesible, sin inputs sin `<label>`,
`<main>`/`<header>`/`<footer>`, `lang` y `title`. Foco visible en los 14
primeros tabuladores; skip link salta a `#contingut`.

**Formularios** (Playwright, no revisión a ojo): envío vacío → 4 errores ligados

- resumen con foco + foco al primer campo inválido; email inválido → sólo ese
  error; envío correcto → estado de confirmación. Suscripción: alta devuelve
  **pending** (nunca confirma sola).

**Menú móvil**: `showModal`, `aria-expanded` sincronizado, foco atrapado
(12 tabulaciones sin salir del diálogo), `Esc` cierra y devuelve el foco al
botón, 8 enlaces, pantalla completa real (900 px en ventana de 900).

**Print preview** (media `print` emulada en Chromium, PDF A4 generado): sin
cabecera, sin pie, sin barra de estado, sin acciones; cabecera impresa con el
número y la URL; sellos sin relleno; fondos anulados.

**Mapa** con Leaflet cargado bajo el botón: 9 teselas, 2 marcadores cuadrados
numerados «1» y «2», atribución «Leaflet | © OpenStreetMap», sin JS la lista de
puntos es completa.

**Chat**: responde al requisito del centro citando el procedimiento; a
«ajuda'm a convèncer» **se niega con el guardarraíl de persuasión**. Etiquetas
«IA»/«Tu» correctas tras el arreglo del bug de contexto.

## 3. JS inicial por página (gzip, medido en `dist/`)

| Página                                                            |   JS inicial |     CSS |
| ----------------------------------------------------------------- | -----------: | ------: |
| Inicio ca/es                                                      |      1,36 KB | 19,9 KB |
| Calendario ca/es                                                  |      1,00 KB | 19,9 KB |
| Mapa ca/es (Leaflet **no** cuenta: import dinámico tras el botón) |      2,68 KB | 19,9 KB |
| Chat ca/es                                                        |      2,21 KB | 19,9 KB |
| Contacto ca/es                                                    |      1,46 KB | 19,9 KB |
| Suscripción ca/es                                                 |      1,22 KB | 19,9 KB |
| Comunicados (índice/detalle)                                      | 0,73/0,83 KB | 19,9 KB |
| Quiénes somos · Registro                                          |      0,73 KB | 19,9 KB |
| 404                                                               |      0,54 KB | 19,9 KB |

Sin framework en cliente. Islas: `<ccv-countdown>` (~0,4 KB), menú vanilla,
barra de estado (IntersectionObserver), mapa (difiri do), chat, dos formularios.

`check-budget.mjs` reescrito: **antes sumaba el CSS inline de las 29 páginas**
(«3,2 MB») y contaba Leaflet como inicial. Ahora mide **por página, en gzip**, y
sólo el JS que se descarga al abrir.

## 4. Defectos encontrados y corregidos

Todos aparecieron en captura o en medición, no en revisión teórica.

| #   | Defecto (antes)                                                                                             | Fix (archivo · valor)                                                                |
| --- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 1   | **«0 dies»** en el cartel a menos de 24 h (justo en estado urgente)                                         | `lib/strike.ts` · `countdownFigure()` cuenta horas bajo 24 h y devuelve su unidad    |
| 2   | Número «0» con texto accesible «93 dies» (preview simulado); en prod el texto se autocorregía y la cifra no | `HeroCartell.astro` · `data-rendered-at` + desfase en la isla (sólo si >1 min)       |
| 3   | **Scroll horizontal de 250 px a 1024**                                                                      | `.hero__poster` → `min-inline-size: 0`; `55cqi`→`40cqi`                              |
| 4   | `padding-inline-end: 3.2em` con fuente de 384 px = **1.228 px de aire**                                     | `HeroCartell` · padding en la unidad de la cifra, no en `em` del número              |
| 5   | «dies» flotaba a 100 px / se solapaba con el «3»                                                            | La unidad es **ítem del flex**; `.hero__digits { inline-block }`                     |
| 6   | Fecha del registro de cambios **solapada** con la nota                                                      | `StatementPage` · columnas `max-content max-content 1fr`                             |
| 7   | Sello de estado **mancha negra** al imprimir                                                                | `components.css` · `@media print` sin relleno, `--print-ink`                         |
| 8   | Menú móvil a **618 px** en ventana de 900                                                                   | `.menu-panel` · `block-size: 100dvh; margin: 0`                                      |
| 9   | Foco perdido en `BODY` al tabular en el menú                                                                | `SiteHeader` · trampa explícita en `keydown`                                         |
| 10  | Marca a **0 px** y nav desbordando entre 1024–1200                                                          | Nav desde **1200**, cabecera a todo el ancho                                         |
| 11  | Referencia **«CEFA- / 2027- / 003»** en tres líneas                                                         | `LatestStatement` · `nowrap` + `cqi` con `container-type` en la columna              |
| 12  | Home **sin `h1`** en 6 de 7 estados (`aria-labelledby` a id inexistente)                                    | `HeroCartell` · h1 siempre, oculto cuando manda el cartel                            |
| 13  | Registro de cambios a 320: nota en **4 palabras por renglón**                                               | `StatementPage` · móvil: versión+fecha arriba, nota a todo el ancho                  |
| 14  | Ficha de calendario a 320: convocante en **6 líneas de 2 palabras**                                         | `CalendarEntry` · `max-content` en la etiqueta                                       |
| 15  | «Qui som»: h1 de **13 renglones** a 320                                                                     | `AboutPage` · `--step-2` en móvil, escala completa desde 768                         |
| 16  | Filtro `?f=passades` **no filtraba** (sitio estático, `searchParams` vacío en build)                        | `CalendarPage` · dos listas reales `#properes`/`#passades` + JS de realce            |
| 17  | Sitemap declaraba **`/es/calendari/`** (no existe)                                                          | `scripts/sitemap.mjs` lee el HTML real y falla si una alternate no existe en `dist/` |
| 18  | Canonical de cada comunicado apuntaba **al índice**                                                         | `PageLayout` acepta `path`/`altPath`; el detalle los pasa                            |
| 19  | Todas las canonical con **doble barra**                                                                     | `BaseLayout` · `new URL(ruta, Astro.site)`                                           |
| 20  | El aviso urgente decía «Falten» y la placa «Falten»                                                         | Placa sólo fecha (`hero.dateLabel`)                                                  |
| 21  | La numeración de comunicados tenía un **hueco** (faltaba el 001)                                            | Guardia en el build lo detectó; se añadió `ccv-2027-001.md`                          |

Los 14 defectos de fase 2 están en **DESIGN.md §16, entradas 15–28**, con la
regla que evita repetirlos.

## 5. Discrepancias con el brief (manda DESIGN.md)

| Brief                                             | Real                        | Decisión                                                     |
| ------------------------------------------------- | --------------------------- | ------------------------------------------------------------ |
| `--ink-mute`, `--step-6`, pesos Archivo concretos | tokens reales son otros     | Se usaron los tokens; no se tocaron                          |
| `CLAUDE.md`                                       | `AGENTS.md`                 | Se leyó AGENTS.md                                            |
| Unión de **6** estados del hero                   | son **7** (falta `pending`) | Se mantienen 7; `pending` tiene forma propia (contorno)      |
| «Descargar PDF»                                   | no hay backend de PDF       | `window.print()` + print CSS A4 verificado; el botón lo dice |
| Wordmark con `.mark-plate`                        | —                           | Se usa; pendiente de tu visto bueno visual                   |
| Filtro del calendario por parámetro               | imposible en estático       | Reemplazado por dos listas + anclas (mejor sin JS)           |
| «Sin JS la lista del mapa es completa»            | así está                    | Leaflet sólo bajo botón                                      |

## 6. Contenido

- **3 comunicados** (`ccv-2027-001/002/003`), todos `example: true`, con
  registro de cambios contiguo desde v1.
- **2 convocatorias + 1 de ejemplo histórico**.
- **Guardia de contenido en el build**: numeración correlativa, `changes`
  contiguo, ejemplos fuera de producción. Verificado en los dos sentidos: con
  `ALLOW_EXAMPLES=1` compila (31 páginas); sin él, **falla** listando los 4
  documentos de ejemplo.
- **Plantillas** en `src/content/_plantillas/` (`vaga-exemple.md`,
  `comunicat-exemple.md`) + README de 10 minutos.
- **Nada inventado**: correo por `PUBLIC_CEFA_EMAIL` (si falta, «pendent de
  configurar»), centro pendiente, miembros ocultos por defecto.

## 7. Pendiente de probar (no verificado — no afirmo que funcione)

1. **Lectores de pantalla reales** (NVDA/VoiceOver). Comprobado el árbol
   accesible por DOM, no la locución.
2. **Safari y Firefox**. Todo lo visual está medido en Chromium. `100dvh`,
   `container-type` y `text-wrap` necesitan revisión cruzada.
3. **Impresora física**. Print emulado + PDF A4, no papel real.
4. **Teselas reales**: en el sandbox OSM responde `ERR_CONNECTION_CLOSED`; se
   verificó el contenedor, los 9 huecos de tesela, los marcadores y la
   atribución, pero no los píxeles del mapa.
5. **Zoom de texto al 200 %** y reflow a 320 CSS px (SC 1.4.4/1.4.10): medido a
   320 de ancho, no con zoom del navegador.
6. **Backend**: contacto y suscripción son mocks por diseño.
7. **Contraste del sello urgente en papel** con impresora que ignora
   `-webkit-print-color-adjust`.

## 8. Para revisar ahora

El servidor de preview está sirviendo `dist/` en el puerto **4330**.

Rutas que más conviene mirar:

- `/ca/` y `/es/` — el cartel con «93 dies» y el sumario.
- `/ca/comunicats/2027-003/` + **Ctrl/Cmd+P** — el A4.
- `/ca/calendari/` — pulsa «Passades» y «Totes».
- `/ca/quisom/` — la lista de miembros oculta y por qué.
- Cualquier página en móvil → «Menú».

**No avanzo a auditoría sin tu aprobación.**
