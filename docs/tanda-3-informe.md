# Tanda 3 — Revisión de dirección de arte sobre el sitio completo

> Qué es este documento: la revisión del sitio **ya construido** con el ojo de
> dirección de arte, aplicando el bucle obligatorio (capturar → ver → los tres
> defectos peores → corregir → recapturar). No es una tanda de construcción: no
> se ha añadido ninguna sección nueva.
> Fecha: 2026-12-07. Build verificado: `CCV_SIM=on npm run build` = **37
> páginas**; `npm run ci` verde (31 páginas en producción).

---

## 0. Discrepancias con lo pedido en este mensaje

Este encargo **repite la especificación** de las tandas 1 y 2, que ya estaban
construidas y aprobadas. Antes de tocar nada he comprobado punto por punto qué
existía ya y qué no. Lo que sigue son las únicas diferencias reales con el texto
de este mensaje; el resto estaba construido.

| Punto del encargo                                                                         | Estado antes de esta tanda                                                                   | Qué he hecho                                                                                                              |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| «La banda de marcador del hero se pasa de izquierda a derecha una vez» con la receta dada | **No existía**: no había ninguna animación en el sitio (`--dur-slow` estaba `@reserved`)     | Implementada, pero **no con `clip-path` sobre la fecha**: ver §2, defecto 2. Añadida también al wordmark como banda plana |
| «Wordmark con MarkBand detrás de las letras»                                              | Existía como `::after` con `z-index: -1`                                                     | Ahora es un elemento propio (`z-index: 0/1`) para que la banda no pueda caer detrás del fondo de la cabecera              |
| «Si falta traducción, mostrar el idioma disponible con aviso visible»                     | Existía en calendario y en el índice de comunicados; **no** en la ficha del comunicado       | Pendiente declarado (§5): requiere poder renderizar el Markdown de la entrada ca dentro de la página es                   |
| «El build de producción falla o avisa si queda contenido de ejemplo»                      | `check-content` avisa; solo falla con `CCV_STRICT=1`, y ese flag **no está en `npm run ci`** | Pendiente de tu decisión (§5): activarlo hace fallar el build hoy, con los 6 archivos de ejemplo que hay                  |
| «Cuenta atrás y barra de estado (Preact o custom element; justifica)»                     | TS puro en un `<script>` (2,6 KB gzip)                                                       | Sin cambio: la justificación sigue en `src/scripts/hero.ts` y en §3                                                       |
| «Banner de urgencia antes del header»                                                     | Existía                                                                                      | Corregido el objetivo táctil del CTA (36 → 44 px) y la línea suelta que dejaba al envolver en móvil                       |
| «No instales librerías de generación de OG»                                               | No instaladas (`scripts/og.mjs` propio)                                                      | Sin cambio                                                                                                                |

**Nada de lo que pides contradice DESIGN.md.** Lo único que he tenido que
interpretar es la receta de `clip-path`: tal cual, escondía la fecha (§2).

---

## 1. Los tres defectos visuales peores (antes → después)

Los tres salen de mirar las capturas, no de leer el código. Medidos en el DOM
con Chromium sobre el build real.

### Defecto 1 — El número del índice de comunicados se comía la referencia

**Antes.** `/ca/comunicats/` a 1024 y 1440 px: `003` bajaba 105 px por debajo de
su fila y su parte inferior pisaba «COMUNICAT NÚM. 003/2026» y el título. El
número y el texto se leían como un error de composición, no como un registro.

Medido: `.com-row__num` = caja de 160 × 131 px con `bottom` 533, `.com-row__ref`
empezaba en y = 508 → **25 px de solape**. Causa real: la cifra a `--step-5`
(163,2 px, wdth 68, tracking −4,9 px) mide **219 px** y la pista era de 10 rem
(160 px): 11 px de desbordamiento horizontal, y `align-items: baseline` la
colgaba hacia abajo.

**Corrección.**

- `src/components/pages/ComunicatsIndexPage.astro` · `.com-row__link` (≥768):
  `align-items: baseline` → `start`; `grid-template-columns: 10rem …` → `13rem …`.
- `.com-row__num` (≥768): `font-size: min(--step-5, 8.4rem)` → de 163,2 px a
  **134,4 px**, y `scrollWidth === clientWidth === 208` (cero desbordamiento).

**Después.** Número y cuerpo comparten la primera línea de base; hueco de 24 px
entre cifra y texto; 0 px de solape en 768, 1024 y 1440.

> Nota de método: el primer intento fue `font-size: clamp(…, 30cqi, …)` con
> `container-type: inline-size` en el propio número. No funciona: un elemento no
> resuelve sus **propias** unidades de contenedor, así que `cqi` caía al viewport.
> Queda anotado en DESIGN.md §12 para no repetirlo.

### Defecto 2 — El aviso «DADES D'EXEMPLE» ocupaba cuatro líneas sobre el cartel

**Antes.** A 320 y 390 px la cabecera medía **166 px** y de ellos 62 eran el
aviso: la frase completa («Aquesta informació és material de prova. No correspon
a cap convocatòria real.») metida encima del cartel, en el único sitio donde el
lector aún no sabe qué está leyendo. El cartel perdía media pantalla.

**Corrección.**

- `src/components/layout/SiteHeader.astro`: el aviso pasa a **una línea de
  sello** (`d.common.exampleShort` = «DADES D'EXEMPLE — material de prova»), con
  `white-space: nowrap` + `text-overflow: ellipsis`. La explicación completa se
  queda donde se lee: el pie del cartel (`poster__example`) y cada ficha.
- Altura de la cabecera a 390 px: **166 → 94 px**. El pie de cartel
  (`Darrera verificació`) sube de 705 a 632.

**Bug de markup encontrado al hacerlo:** el aviso era un `<p>` con un
`<Container>` (un `<div>`) dentro. El navegador cierra el `<p>` al parsear, el
`div` sale fuera y el párrafo se queda vacío: **el fondo y el filete del aviso
no se pintaban** (9 px de caja vacía). Ahora el contenedor es un `<div>` y el
texto un `<p>` dentro. Verificado: la caja mide 24 px y pinta el fondo.

### Defecto 3 — El filtro del calendario no filtraba (y el `aria-current` mentía)

**Antes.** `?filtre=passades` y `?filtre=totes` devolvían **las mismas cuatro
filas**: en un build prerenderizado servido sin normalizar la barra final, la
query no llega al archivo. Peor: el HTML marcaba «Properes» como
`aria-current="page"` mientras se veían las cuatro convocatorias, y en el menú
de escritorio había **dos** elementos anunciados como «página actual».

**Corrección.**

- `src/components/pages/CalendariPage.astro`: las cuatro filas van **siempre**
  en el HTML con `data-when="properes|passades"` (contenido indexable, sin JS);
  un `<script>` de **815 B gzip** enseña y esconde, actualiza la URL con
  `pushState` y respeta el botón Atrás.
- Estado del filtro: `aria-current="true"` (estado de la misma página), nunca
  `"page"`.
- Recuento por filtro: `Properes 02 · Passades 02 · Totes 04`.
- «Passada» = ya **terminada** (usa `endsAt`), no «empezada hace más de 12 h»:
  una huelga de dos días aparecía como pasada el mismo día.
- Sin JS: 4 filas visibles y «Totes 04» activo — enlaces y contenido no pueden
  contradecirse.

**Después.** Con JS: 2 filas en «Properes», 4 en «Totes», vuelta atrás
correcta. Sin JS: 4 filas, coherente. `pageerror`: 0.

---

## 2. La animación de la banda (y por qué no es la receta literal)

La receta pedida (`clip-path: inset(0 100% 0 0)` sobre `.mark-band--enter`) es
correcta **para una banda vacía** y está implementada tal cual para
`MarkBand variant="band"`. Pero el dato subrayado del cartel es un `.mark` que
contiene **la fecha**: recortar su caja esconde la fecha entera mientras dura la
animación (640 ms), que es información, no adorno.

Solución, en `src/styles/base.css`:

- `.mark-band--enter` → `clip-path` (receta literal, banda sin texto).
- `.mark--enter` → se anima el **ancho del `background-image`**
  (`@keyframes mark-wipe` y `mark-wipe-inline`), el mismo gesto de izquierda a
  derecha, con el texto completo desde el primer frame.

Verificado con emulación de `prefers-reduced-motion`: `no-preference` arranca en
`background-size: 32%` y termina en `100%`; `reduce` no declara animación y el
estado final se ve de inmediato. Con `clip-path` no soportado, la banda aparece
completa.

---

## 3. Justificación de islas (JS)

| Isla                    | Implementación              | Peso (gzip)      | Por qué                                                                                        |
| ----------------------- | --------------------------- | ---------------- | ---------------------------------------------------------------------------------------------- |
| Cuenta atrás + barra    | `<script>` TS puro          | **2,6 KB**       | tres `textContent` cada 60 s + un `IntersectionObserver`. Preact (~4 KB) no reconciliaría nada |
| Menú móvil              | `<script>` vanilla          | ~0,4 KB          | abrir/cerrar `<dialog>` nativo: foco atrapado y Esc son del navegador                          |
| Filtro de calendario    | `<script>` TS puro          | **0,8 KB**       | enseña/esconde filas; sin él los enlaces con `?filtre=` siguen funcionando                     |
| Mapa                    | isla + Leaflet (por página) | 1,9 KB + 41,9 KB | solo en `/mapa/`, y solo al entrar en pantalla                                                 |
| Chat                    | `<script>` TS puro          | 2,2 KB           | una lista que solo crece                                                                       |
| Contacto / subscripción | `<script>` TS puro          | 1,3 / 1,0 KB     | validación y estados                                                                           |
| Resto de páginas        | 0 islas                     | 0 KB             | contenido puro                                                                                 |

**JS total del sitio (gzip): 43,9 KB / 100** (41,9 son Leaflet, que solo carga
en el mapa). CSS 23,8 / 40 KB. Fuentes 112,9 / 160 KB.

---

## 4. Comprobación anti-slop (con evidencia)

| Regla                                            | Evidencia                                                                                                                                                                                |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Máx. 2 secciones de tarjetas idénticas           | No hay rejilla de tarjetas en ninguna página. Las cajas con borde son: `.doc`, `.sheet`, `.sub-minors`, `.poster`; cada una tiene forma y función propias.                               |
| Solo las dos familias del sistema                | `grep font-family`: únicamente `var(--font-display)` / `var(--font-text)` fuera de `fonts.css` (que declara los `@font-face`).                                                           |
| Ni degradados morados/azules ni degradados       | `linear-gradient` aparece **solo** como relleno plano de marcador (`mark`, `.index-row__value--marked`, `.menu-item[aria-current]`): dos paradas del mismo color. 0 degradados de color. |
| Sin hero centrado con badge                      | El cartel es asimétrico 5/7 a ≥1024 y apilado con la cifra a la izquierda por debajo.                                                                                                    |
| Sin la misma animación en todos los bloques      | Solo existen dos animaciones: `mark-swipe`/`mark-wipe` (una vez, al cargar, en el hero) y `bar-in` (opacidad de la barra de estado). Nada más.                                           |
| Sin iconos genéricos como sustituto de dirección | El catálogo propio tiene 7 iconos (`Icon.astro`) y solo se usan como flecha/descarga/menú; la dirección la da el texto.                                                                  |
| Sin stock                                        | Cero imágenes de personas; el material es tipografía, reglas, mapa y OG tipográfica.                                                                                                     |
| Sin espacio vacío «minimalista»                  | Ritmo declarado: `--section-hero`, `--section-m`, `--section-l`, `--section-tight`, pie 64 px (DESIGN.md §7). No hay dos bloques con el mismo `padding-block`.                           |
| Padding vertical idéntico en todas las secciones | Ídem: cuatro ritmos distintos + el pie.                                                                                                                                                  |
| Lectura, contraste y función primero             | `check-a11y` OK en todas las rutas y anchos; contraste AA en todo el texto renderizado.                                                                                                  |

**Sin sombras:** quedaban dos `box-shadow` (uno `:target` del calendario y dos
`none` de Leaflet). El del calendario era una barra de marcador hecha con sombra
de 0 difuminado — fuera: ahora es `border-left` de 6 px, y el texto no se mueve.

---

## 5. Pendientes que dependen de ti (no los he tocado)

1. **Texto del `<14`**: sigue marcado «Text legal pendent de revisió per part de
   la comissió». Es el único texto legal que he dejado visiblemente incompleto.
2. **Correo genérico**: `CCV_EMAIL` no está definida; el pie y contacto muestran
   «Correu pendent de confirmar». No he inventado ninguna dirección.
3. **Ficha de comunicado sin traducción**: se sirve en catalán con aviso en el
   índice y el calendario, pero **la ficha en sí no lleva la banda de aviso**.
   Para arreglarlo hay que renderizar el Markdown de la entrada ca dentro de la
   página es; es un cambio de 15 líneas que prefiero que apruebes antes de tocar
   la cadena de contenido legal.
4. **`CCV_STRICT=1` en `npm run ci`**: haría **fallar** el build hoy, porque los
   6 archivos de comunicados son `example: true`. Es la decisión correcta para
   publicar, no para esta fase. Dime cuándo lo activo.
5. **Revisión del texto de neutralidad** (bloque invertido de la home) y de las
   dos páginas legales, que siguen en `ESBORRANY`.
6. **Teselas del mapa**: sigue en `tile.openstreetmap.org`. Recomendación
   (MapTiler / Stadia / PMTiles propio) en DESIGN.md §13; no doy el cambio por
   hecho.
7. **Auditoría**: no empezada, como pediste. Este documento es la revisión de
   arte, no la auditoría.

---

## 6. Archivos tocados en esta tanda

```
src/styles/base.css                              animación de la banda (wipe + swipe)
src/styles/poster.css                            .poster__lead-note
src/i18n/ui.ts                                   ca+es: heroLead, sourceNote, sourceNone,
                                                 senseNote, dateLabel*, placeLabel,
                                                 indexNote, emptyFilter, exampleShort,
                                                 emailPendingNote
src/components/layout/SiteHeader.astro           banda del wordmark propia; aviso de ejemplo
                                                 en una línea y con contenedor válido;
                                                 route nullable; idioma → portada
src/components/layout/SiteFooter.astro           route nullable
src/components/layout/UrgencyBanner.astro        CTA 44 px; sin filete suelto en móvil
src/components/poster/StatusPoster.astro         entradilla; cadenas a i18n; fecha con banda
src/components/pages/ComunicatsIndexPage.astro   número dimensionado y alineado
src/components/pages/ComunicatDocPage.astro      espacio antes de la referencia
src/components/pages/CalendariPage.astro         filtro con islas; mes por idioma; :target sin sombra
src/components/pages/ContactePage.astro          cadena a i18n
src/components/pages/SubscripcioPage.astro       sin duplicar el texto de <14
src/components/forms/SubscribeForm.astro         aviso pendiente fuera del párrafo
src/components/ui/MarkBand.astro                 prop `enter`
src/pages/404.astro                              route={null}
src/layouts/PageLayout.astro / BaseLayout.astro  route nullable
DESIGN.md                                        §12: 11 correcciones nuevas con su regla
docs/tanda-3-informe.md                          este documento
capturas/tanda3/                                 25 + 16 capturas del bucle, posteriores a los arreglos
```

---

## 7. Cómo revisarlo

```
npm run build:sim        # 37 páginas (incluye /ca/simulacio/*)
npm run preview          # http://localhost:4321
```

- Home: `/ca/` y `/ca/simulacio/urgent/` a 320 / 390 / 768 / 1024 / 1440.
- Menú abierto: botón «Menú» a 320 / 390 / 768.
- Comunicados: `/ca/comunicats/` (el defecto 1) y `/ca/comunicats/3/` (imprimir).
- Calendario: `/ca/calendari/` y pulsa «Passades» (defecto 3); `/es/calendario/`
  para los meses en castellano.
- Capturas ya hechas: `capturas/tanda3/`.

**DETENTE AQUÍ.** No paso a la auditoría hasta que escribas **APROBADO** o me
digas qué cambio de los tres defectos (o de los pendientes del §5).
