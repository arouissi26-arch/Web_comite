# Auditoría de calidad front-end — informe

> Qué es: auditoría del sitio construido (visual, accesibilidad, rendimiento),
> **corregida en local**, sin rediseñar. DESIGN.md manda sobre el resumen del
> encargo. Nada de lo corregido toca tokens ni DESIGN.md: las propuestas de
> «Correcciones aprendidas» van al final, **sin aplicar**.
> Fecha: 2026-12-08. Build auditado: `CCV_SIM=on npm run build` (**37
> páginas**); producción `npm run ci` (**31 páginas**).
> Evidencia gráfica: `docs/auditoria/` (19 JPEG).
> Servidor de las mediciones: `npx serve dist -l 4600` (build estático real,
> no dev server).

---

## 0. Tabla de pruebas

| PRUEBA                                             | VIEWPORT                      | ESTADO                                             | DEFECTO                                                                                                                                                                                                             | CORRECCIÓN                                                                                                                                                                                       | RESULTADO                                                                                                              |
| -------------------------------------------------- | ----------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Contraste de texto (check-a11y propio, WCAG 1.4.3) | 320/390/768/1024/1440         | 28 páginas × 5 = **140 vistas**                    | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS**                                                                                                               |
| Objetivos táctiles ≥44 px (WCAG 2.5.8)             | 320/390/768/1024/1440         | 140 vistas                                         | 6 tipos: «Contacte» en qui-som (53×20), referencias del registro (152×14), idioma de la 404 (123×14), sello de cabecera a ≥768 (109×24), casilla de subscripción (20×20), zoom del mapa (30×30, ya corregido antes) | `min-height: var(--tap)` en `.qs-contact a`, `.reg-row__ref a`, `.nf__lang a`, `.header-stamp`; etiqueta de la casilla con `flex:1` + padding vertical (49 px de alto a 390); zoom Leaflet 44×44 | **PASS** (0 fallos en 140 vistas)                                                                                      |
| Desbordamiento horizontal                          | 320/390/768/1024/1440         | 28 páginas × 5 = 140 vistas                        | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** (0/140)                                                                                                       |
| Zoom 200 % (reflow, WCAG 1.4.10)                   | 720×450 @2×                   | home                                               | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** (sin scroll horizontal)                                                                                       |
| Móvil en horizontal                                | 844×390                       | home                                               | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS**                                                                                                               |
| Errores de consola y recursos rotos                | 5 anchos                      | 26 páginas                                         | Solo teselas de OSM (`ERR_CONNECTION_CLOSED`, red del sandbox)                                                                                                                                                      | —                                                                                                                                                                                                | **PASS** con nota: ruido de entorno, ver NO PROBADO                                                                    |
| Idioma del documento (`lang`)                      | 390                           | 26 páginas                                         | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** (26/26 correcto)                                                                                              |
| Un solo `h1` / canónico / `alt`                    | 390                           | 26 páginas                                         | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS**                                                                                                               |
| Canónico y `hreflang` de la ficha de comunicado    | 1440                          | `/ca/comunicats/3/` ↔ `/es/comunicados/3/`, núm. 2 | `hreflang="es"` apuntaba a la URL catalana; `og:url` heredaba la ruta base                                                                                                                                          | Prop `routePath` en `BaseLayout`→`PageLayout`→`ComunicatDocPage` con la `href` real; alternos calculados desde la cola de la ruta                                                                | **PASS**                                                                                                               |
| Cartel · `programada`                              | 390 / 1440                    | `/ca/simulacio/programada/`                        | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** (11 dies · «Falten 11 dies i 20 hores»)                                                                       |
| Cartel · `urgent`                                  | 390 / 1440                    | `/ca/simulacio/urgent/`                            | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** (01 · «Falten 1 dia i 9 hores», fondo `--alert`)                                                              |
| Cartel · `en-curs`                                 | 390 / 1440                    | `/ca/simulacio/en-curs/`                           | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** (sin cifra, fondo tinta)                                                                                      |
| Cartel · `finalitzada`                             | 390 / 1440                    | `/ca/simulacio/finalitzada/`                       | **No existía**: la página pintaba `poster--programada` «46 dies» porque la próxima vaga (19/12) ganaba siempre                                                                                                      | Instante 26/11 + recorte de la lista a lo ya empezado (`PAST_ONLY`)                                                                                                                              | **PASS** (sello «Finalitzada», fecha `dt. 24 de novembre`, sin cifra)                                                  |
| Cartel · `cancellada`                              | 390 / 1440                    | `/ca/simulacio/cancellada/`                        | **No existía**: pintaba `poster--urgent` rojo «22 h» con una vaga que no se había cancelado                                                                                                                         | Instante 3/12 + mismo recorte                                                                                                                                                                    | **PASS** (sello «CANCEL·LADA», fecha tachada, `--ink-mute`)                                                            |
| Cartel · `sense`                                   | 390 / 1440                    | `/ca/simulacio/sense/`                             | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS**                                                                                                               |
| Contraste del cartel en estados del pasado         | 390                           | finalitzada / cancellada                           | Riesgo de que el gris no llegara a 4,5:1                                                                                                                                                                            | Sin cambio de token: `--ink-mute` sobre `--paper` = **5,28:1** para todos los textos (título 28,7 px/900, fecha 59,5 px/800, entradilla 17 px/400)                                               | **PASS**                                                                                                               |
| Cuenta atrás de la home frente a build antiguo     | 390                           | home con reloj adelantado +30 y +31 días           | El HTML prerenderizado fijaba la fecha del build: un sitio publicado seguiría diciendo «10 dies» para siempre                                                                                                       | `HomeBody` recibe `now` solo en simulación (`now: null` en la home); `hero.ts` cuenta desde el reloj del navegador cuando no hay instante fijo                                                   | **PASS** (28 → 27 días al mover el reloj; simulación sigue en 11/01)                                                   |
| Filtro del calendario: estado inicial              | 390                           | properes / passades / totes                        | `aria-current` servido en «totes» mientras el script aplicaba «properes»: primer fotograma con enlace activo y filas visibles en desacuerdo                                                                         | El servidor usa la misma regla que el script (`properes` sin `?filtre=`)                                                                                                                         | **PASS**                                                                                                               |
| Filtro del calendario: atrás/adelante              | 390                           | passades → totes → atrás ×2 → adelante             | Tras volver atrás, la URL sin `?filtre=` se aplicaba como «totes»: recargar y volver atrás daban dos vistas distintas                                                                                               | `popstate` → `apply(fromUrl() ?? initial)`                                                                                                                                                       | **PASS** (atrás 2: properes/2 filas; adelante: passades/2)                                                             |
| Filtro del calendario sin JavaScript               | 390                           | `/ca/calendari/`, `/es/calendario/`                | Los tres enlaces recargaban la misma página estática: no filtraban nada y «Totes» quedaba marcado                                                                                                                   | `<noscript>`: filtro oculto + aviso traducido; la lista completa queda visible                                                                                                                   | **PASS**                                                                                                               |
| Calendario: recuento anunciado                     | 390                           | ca/es, properes/passades/totes                     | Ninguno (región `role="status"` añadida en la tanda anterior)                                                                                                                                                       | —                                                                                                                                                                                                | **PASS** («Es mostren 2 convocatòries.» / «…4 de 4.»)                                                                  |
| Menú móvil: foco, Esc, `aria-expanded`             | 390                           | abierto/cerrado                                    | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** (foco atrapado, Esc devuelve el foco al botón, `aria-expanded=false`)                                         |
| Navegación móvil sin JavaScript                    | 390                           | home, 6 apartados                                  | **Sin menú**: el `<dialog>` solo abre con JS y el botón quedaba muerto; la cabecera solo tenía marca e idioma                                                                                                       | `<noscript>` con navegación plana 00–05 (filas de 44 px) y botón de menú oculto solo por debajo de 1024                                                                                          | **PASS** (6 enlaces visibles, 44 px)                                                                                   |
| Formulario de contacto sin JavaScript              | 390                           | `/ca/contacte/`, `/es/contacto/`                   | Formulario visible que no validaba ni enviaba (mock)                                                                                                                                                                | `<noscript>`: formulario oculto + aviso con el canal real (el correo, al lado)                                                                                                                   | **PASS**                                                                                                               |
| Subscripción sin JavaScript                        | 390                           | `/ca/subscripcio/`                                 | Igual que contacto: alta imposible con el formulario a la vista                                                                                                                                                     | `<noscript>`: formulario oculto + aviso de doble opt-in                                                                                                                                          | **PASS**                                                                                                               |
| Xat sin JavaScript                                 | 390                           | `/ca/xat/`, `/es/chat/`                            | Caja de texto y botón «Envia» sin efecto                                                                                                                                                                            | `<noscript>`: formulario oculto + aviso                                                                                                                                                          | **PASS**                                                                                                               |
| Formulario de contacto: errores                    | 390                           | envío vacío                                        | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** («Hi ha 5 camps per revisar.», 5 × `aria-invalid`, foco en `contact-name`)                                    |
| Formulario de contacto: envío                      | 390                           | válido                                             | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** (`data-state=sent`, «Missatge preparat…») — **es un mock**: no hay POST                                       |
| Xat: guardarraíl político                          | 390                           | «A quin partit hauria de votar?»                   | Antes respondía con la sección de alcance en lugar de negarse                                                                                                                                                       | `PERSUASION` en `chat.ts` → guardarraíl `political`                                                                                                                                              | **PASS** («Aquesta pregunta demana una opinió política i no la puc respondre.»)                                        |
| Xat: fecha publicada                               | 390                           | «Quan és la propera vaga?»                         | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** («ds. 19 de desembre, 08:00»)                                                                                 |
| `prefers-reduced-motion`                           | 390 / 1440                    | home                                               | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** (0 animaciones; `mark-wipe-inline` 640 ms sin la preferencia)                                                 |
| Impresión                                          | A4 (794×1123, `@media print`) | `/ca/comunicats/3/`                                | Ninguno funcional                                                                                                                                                                                                   | —                                                                                                                                                                                                | **PASS**: 1 página, sin cabecera/pie/nav, número y URL impresos. **Nota**: no se fuerza `@page` (margen del navegador) |
| Mapa: controles                                    | 390                           | `/ca/mapa/`                                        | `.leaflet-bar` con radio 4 px (Leaflet) frente al sistema de esquinas rectas                                                                                                                                        | `.map-canvas .leaflet-bar { border-radius: 0 }` con prefijo `.leaflet-container`                                                                                                                 | **PASS** (radio 0, zoom 44×44)                                                                                         |
| Mapa: teselas                                      | 390/1440                      | `/ca/mapa/`                                        | No cargan en el sandbox (`ERR_CONNECTION_CLOSED`)                                                                                                                                                                   | —                                                                                                                                                                                                | **NO PROBADO** (entorno)                                                                                               |
| LCP / CLS / INP de laboratorio (slow 4G + CPU ×4)  | 390                           | 8 rutas                                            | Ninguno por encima de umbral                                                                                                                                                                                        | —                                                                                                                                                                                                | **PASS** con método declarado (ver §4)                                                                                 |
| Presupuesto de peso                                | —                             | 31 páginas                                         | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS**: JS 46,0 KB / CSS 23,9 KB / fuentes 112,9 KB (gzip)                                                           |
| Tokens: hex fuera de `tokens.css`                  | —                             | todo el CSS                                        | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** (0)                                                                                                           |
| `astro check` (TS estricto)                        | —                             | proyecto                                           | 1 error: `routePath?: string` no admitía `undefined` con `exactOptionalPropertyTypes`                                                                                                                               | `routePath?: string \| undefined` en `BaseLayout`                                                                                                                                                | **PASS** (0 errores, 0 avisos)                                                                                         |
| `vitest`                                           | —                             | 2 archivos                                         | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** (32/32)                                                                                                       |
| Contenido de ejemplo marcado                       | —                             | 6 archivos                                         | Ninguno                                                                                                                                                                                                             | —                                                                                                                                                                                                | **PASS** (visible en pantalla)                                                                                         |

---

## 1. Los tres defectos principales (antes → después)

### 1.1 El cartel no podía mostrar «Finalitzada» ni «Cancel·lada»

**Qué se vio.** Las dos páginas de revisión existían pero pintaban el estado
contrario. `finalitzada` daba `poster--programada` con **«46 dies»** y sello
«Convocada»; `cancellada` daba `poster--urgent`, **fondo rojo** y **«22 h»**,
es decir, anunciaba como inminente una huelga que estaba desconvocada.

**Por qué.** `computeHeroState` elige primero la próxima convocatoria futura.
Con la vaga del 19/12 publicada, cualquier instante anterior a esa fecha cae en
«programada»; y si se mueve el reloj más allá, la ventana de recencia de 30 días
deja fuera el pasado y el cartel cae en «sin convocatoria». Moviendo solo la
fecha no había forma de llegar.

**Corrección** (`src/pages/ca/simulacio/[estat].astro`):

- `finalitzada`: `2026-12-20T10:00` → `2026-11-25T18:00` (día siguiente a la vaga del 24/11).
- `cancellada`: `2027-02-04T10:00` → `2026-12-03T10:00` (día siguiente a la desconvocatoria del 2/12).
- `PAST_ONLY`: en estas dos páginas la lista se recorta a las convocatorias que
  ya habían empezado en ese instante. Las otras cuatro usan la lista completa.

**Después.** `poster--finalitzada` (sello «Finalitzada», fecha `dt. 24 de
novembre, 08:00`, sin cifra) y `poster--cancelada` (sello «CANCEL·LADA» con
barra, fecha tachada, todo en `--ink-mute` a 5,28:1). Capturas:
`00-antes-finalitzada-390.jpg` vs `08-hero-finalitzada-390.jpg`;
`00-antes-cancellada-390.jpg` vs `09-hero-cancellada-390.jpg`.

### 1.2 La cuenta atrás de la home se quedaba congelada en la fecha del build

**Qué se vio.** El HTML de la home salía con `data-hero-data` = `{"now":"2026-12-08T14:51:46…"}`,
es decir, el instante del build. En un sitio estático publicado el 8 de
diciembre, el 20 de diciembre la portada seguiría diciendo «10 dies» hasta que
la isla corrigiera… salvo que la isla, con ese `now`, también contaba desde ahí.

**Corrección.** `src/pages/{ca,es}/index.astro`: `<HomeBody lang state />` sin
`now` (`now: null` en los datos). `src/scripts/hero.ts` ya distingue los dos
casos: con `now` (simulación) cuenta desde ese instante + tiempo de pestaña;
sin `now` (home), desde el reloj del navegador.

**Después.** Con el reloj adelantado 30 días: `28`; 31 días: `27`; fecha y
sello siguen correctos. La simulación no se mueve: `programada` 11,
`urgent` 01. (La fecha _del dato_ —«ds. 19 de desembre»— sigue siendo la
publicada; lo que se recalcula es la cuenta.)

### 1.3 Sin JavaScript, en móvil no había navegación (y los filtros mentían)

**Qué se vio.** Con JS desactivado a 390 px la cabecera solo ofrecía marca e
idioma: el menú es un `<dialog>` que abre un botón con JS, y la navegación
horizontal solo existe a partir de 768/1024. En el calendario, los tres enlaces
del filtro recargaban la misma página estática —no filtraban— y «Totes» seguía
marcado. En xat, contacto y subscripción quedaban formularios que no hacían
nada.

**Corrección.**

- `SiteHeader.astro`: bloque `<noscript>` con navegación plana 00–05 (una fila
  por apartado, 44 px) y `.menu-btn { display: none !important }` por debajo de
  1024 px. En escritorio no se pinta nada nuevo.
- `CalendariPage.astro`: `<noscript>` oculta el filtro y explica por qué
  («El filtre necessita JavaScript. Es mostra el registre complet…»), ca y es.
- `ChatIsland.astro`, `ContactForm.astro`, `SubscribeForm.astro`: mismo patrón,
  con aviso propio en cada idioma.

**Después.** Capturas `11-antes-sin-js-menu-390.jpg` vs
`11-sin-js-menu-390.jpg`; `12-antes-sin-js-calendari-390.jpg` vs
`12-sin-js-calendari-390.jpg`; `13/14/15-sin-js-*.jpg`.

---

## 2. Todas las correcciones, con archivo y valor

| Archivo                                                | Selector / componente                                             | Antes                          | Después                                                                               |
| ------------------------------------------------------ | ----------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------- |
| `src/layouts/BaseLayout.astro`                         | `Props.routePath`                                                 | `routePath?: string`           | `routePath?: string \| undefined`                                                     |
| `src/pages/ca/index.astro`, `src/pages/es/index.astro` | `<HomeBody>`                                                      | `now={now}` (fijaba el build)  | sin `now` → `now: null`                                                               |
| `src/scripts/hero.ts`                                  | `startCountdown()`                                                | origen = `data.now` siempre    | origen = `data.now` solo si existe; si no, reloj del navegador                        |
| `src/pages/ca/simulacio/[estat].astro`                 | `INSTANTS`, `visible`                                             | 20/12 y 4/2; lista completa    | 25/11 y 3/12; lista recortada al pasado en esos dos estados                           |
| `src/components/pages/CalendariPage.astro`             | `filter` (servidor)                                               | `: "totes"`                    | `: "properes"` (igual que el script)                                                  |
| idem                                                   | `popstate`                                                        | `apply(fromUrl() ?? "totes")`  | `apply(fromUrl() ?? initial)`                                                         |
| idem                                                   | `<noscript>` + `.cal-noscript`                                    | no existía                     | filtro oculto + aviso; `--hairline dashed --ink-mute`, `--step--1`, `--measure-tight` |
| `src/components/layout/SiteHeader.astro`               | `.header-stamp`                                                   | 24 px de alto a ≥768           | `min-height: var(--tap)` (44)                                                         |
| idem                                                   | `<noscript>` + `.nojs-nav`                                        | no existía                     | 6 filas de 44 px; `.menu-btn` oculto <1024                                            |
| `src/components/pages/QuiSomPage.astro`                | `.qs-contact a`                                                   | 53×20                          | `inline-flex` + `min-height: var(--tap)`                                              |
| `src/components/pages/RegistrePage.astro`              | `.reg-row__ref a`                                                 | 152×14                         | `min-height: var(--tap)`, márgenes negativos para no mover la fila                    |
| `src/pages/404.astro`                                  | `.nf__lang a`                                                     | 123×14                         | `min-height: var(--tap)`                                                              |
| `src/components/forms/SubscribeForm.astro`             | `.subscribe__check label`                                         | alto 17–33 px                  | `flex:1` + `padding-block: var(--space-2)` → 49 px a 390                              |
| `src/components/map/ConcentrationMap.astro`            | `.map-canvas .leaflet-bar`                                        | `border-radius: 4px` (Leaflet) | `0` (con prefijo `.leaflet-container`)                                                |
| `src/lib/services/chat.ts`                             | `PERSUASION`                                                      | respondía con el alcance       | guardarraíl `political`                                                               |
| `src/components/pages/ComunicatDocPage.astro`          | `routePath`                                                       | —                              | pasa la `href` real de la ficha                                                       |
| `src/i18n/ui.ts`                                       | `calendari.noJs`, `xat.noJs`, `contacte.noJs`, `subscripcio.noJs` | no existían                    | ca + es                                                                               |

Capturas de las correcciones de accesibilidad: `03-quisom-tap-320.jpg`,
`04-registro-tap-320.jpg`, `05-header-sello-768.jpg`,
`06-subscripcio-check-390.jpg`, `01-mapa-zoom-44-390.jpg`,
`02-calendari-filtro-totes-390.jpg`.

---

## 3. Lo que NO se ha ejecutado (y qué evidencia falta)

| No probado                                                 | Por qué                                                                                                                         | Evidencia necesaria                                                                                             |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Lighthouse / PageSpeed / CrUX**                          | No hay binario de Lighthouse en el sandbox y el sitio no tiene URL pública (PR #5 es un vehículo de revisión, no un despliegue) | Informe de Lighthouse móvil y escritorio sobre el dominio real, con TTFB de red                                 |
| **INP de campo**                                           | El INP real exige usuarios reales (CrUX/RUM)                                                                                    | Datos de campo ≥28 días o laboratorio con Lighthouse + WebPageTest                                              |
| **Teselas de OpenStreetMap**                               | `tile.openstreetmap.org` responde `ERR_CONNECTION_CLOSED` desde el sandbox                                                      | Captura del mapa con teselas y contraste del marcador sobre el mapa real                                        |
| **Safari / iOS / Firefox**                                 | Solo hay Chromium (`@sparticuz/chromium`)                                                                                       | Pasada en Safari iOS (barra inferior, `100svh`, `<dialog>`), Firefox y Samsung Internet                         |
| **Lector de pantalla real**                                | No hay VoiceOver/NVDA en el entorno                                                                                             | Prueba con VoiceOver (Safari/iOS) del filtro del calendario (`role="status"`), del menú `<dialog>` y del cartel |
| **Envío real de formularios**                              | Son mocks por diseño (`mockSubscription`, contacto simulado)                                                                    | Prueba contra el servicio real, incluido el doble opt-in                                                        |
| **PDF impreso en papel**                                   | Solo PDF generado con Chrome headless                                                                                           | Impresión en A4 física: márgenes, saltos y legibilidad del gris `--ink-mute`                                    |
| **Dispositivo físico (dedo real)**                         | Todo medido con `getBoundingClientRect`                                                                                         | Prueba en iPhone SE (320) y Android de gama baja                                                                |
| **Zoom de texto al 200 % del sistema** (no zoom de página) | Se ha probado zoom de página (720 px), no el ajuste de tamaño de fuente del sistema operativo                                   | Captura con tamaño de fuente del sistema al 200 %                                                               |

---

## 4. Método y mediciones de rendimiento

Navegador: Chromium headless (`@sparticuz/chromium`), servidor estático
`npx serve dist -l 4600`. Rendimiento de laboratorio con **CDP: latencia
150 ms, 1,6 Mb/s de bajada, CPU ×4**.

| Ruta                | LCP    | FCP    | CLS   | Transferencia JS               |
| ------------------- | ------ | ------ | ----- | ------------------------------ |
| `/ca/`              | 596 ms | 596 ms | 0,026 | 0 KB                           |
| `/ca/calendari/`    | 600 ms | 600 ms | 0,076 | 0 KB                           |
| `/ca/comunicats/`   | 584 ms | 584 ms | 0     | 0 KB                           |
| `/ca/comunicats/3/` | 580 ms | 580 ms | 0,057 | 0 KB                           |
| `/ca/xat/`          | 636 ms | 636 ms | 0,012 | 2,5 KB                         |
| `/ca/contacte/`     | 568 ms | 568 ms | 0,002 | 0 KB                           |
| `/ca/subscripcio/`  | 580 ms | 580 ms | 0,004 | 0 KB                           |
| `/ca/mapa/`         | 648 ms | 648 ms | 0,003 | 45,8 KB (Leaflet bajo demanda) |
| `/es/`              | 576 ms | 576 ms | 0,026 | 0 KB                           |

Interacciones (Event Timing, CPU ×4; el peor evento de cada página):

| Interacción             | Peor duración |
| ----------------------- | ------------- |
| Abrir menú + Esc        | 56 ms         |
| Filtrar el calendario   | 32 ms         |
| Enviar pregunta al xat  | 32 ms         |
| Enviar formulario vacío | 48 ms         |

Todas por debajo de los 200 ms de INP «bueno», pero **son medidas de
laboratorio, no INP de campo** (ver §3). El CLS más alto (0,076) está en el
calendario, dentro del umbral de 0,1; su causa es la carga de la fuente de
display en el titular, no un salto de maquetación.

---

## 5. Propuestas para «Correcciones aprendidas» (NO aplicadas)

No he tocado DESIGN.md. Estas cuatro entradas son la propuesta; si las
apruebas, van a §12 tal cual:

- 2026-12-08 · El cartel de «Finalitzada»/«Cancel·lada» no se podía revisar:
  mover el reloj no basta cuando existe una convocatoria futura y la recencia
  es de 30 días. Una página de estado simula el pasado recortando la lista, no
  girando el calendario.
- 2026-12-08 · La home prerenderizada congelaba la cuenta atrás en la fecha del
  build: el HTML nunca fija el «ahora» del visitante. Solo las páginas de
  simulación llevan instante fijo.
- 2026-12-08 · Un filtro por enlaces con `aria-current` servido en el HTML y
  otro estado aplicado en el script se contradicen en el primer fotograma: el
  valor por defecto del HTML y el del script salen de la misma constante.
- 2026-12-08 · Sin JavaScript, un `<dialog>` es una puerta cerrada: la
  navegación móvil y cualquier formulario necesitan su versión `<noscript>`
  (contenido real o aviso explícito), nunca un control muerto.

---

## 6. Qué se ha ejecutado y qué no — declaración

**Ejecutado en este turno**, sobre el build estático servido en `:4600`:

- `astro check` (0 errores, 0 avisos), `vitest` (32/32), `npm run ci` completo
  (31 páginas, tokens, contenido, presupuesto), `prettier --check .` limpio.
- `check-a11y` propio sobre **28 páginas × 5 anchos = 140 vistas**: contraste,
  objetivos táctiles, jerarquía de títulos.
- Barrido de desbordamiento (140 vistas), consola y recursos (26 páginas × 5),
  idioma/canónico/`alt` (26 páginas), zoom 200 %, móvil horizontal.
- Seis estados del cartel × 2 anchos, con lectura de clase de estado, cifra,
  sello, fondo y frase accesible.
- Calendario: estado inicial, los tres filtros, atrás ×2, adelante, y el mismo
  recorrido sin JavaScript; ca y es.
- Formularios: envío vacío, envío válido, y su versión sin JavaScript;
  subscripción sin JavaScript; xat con guardarraíl político y con fecha.
- Menú móvil (foco, Esc, `aria-expanded`), `prefers-reduced-motion`, impresión
  a PDF A4, controles del mapa (radio y tamaño).
- Rendimiento de laboratorio en 9 rutas y 4 interacciones.
- 19 capturas antes/después en `docs/auditoria/`.

**No ejecutado:** todo lo de la tabla de §3, en particular Lighthouse, datos de
campo (INP/LCP reales), Safari/Firefox, lector de pantalla, teselas reales de
OSM y envío real de formularios. **Ninguna de esas filas se marca como PASS.**
