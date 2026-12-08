# DESIGN.md — Contrato visual de la CCV

> **Lee este archivo antes de escribir cualquier componente con estilo.**
> Los valores viven en `src/styles/tokens.css`. Este documento explica
> **por qué** existen y **cuándo** se usan. Si algo no está aquí, no se
> inventa: se añade primero a `tokens.css` y a este archivo.

---

## 1. Qué es esto

Web de la **Comissió de Comunicació de Vagues (CCV)**, comisión de seis
estudiantes de un instituto de secundaria de Barcelona. Ejerce de **enlace
informativo** entre las organizaciones que convocan huelga (normalmente el
Sindicat d'Estudiants) y el alumnado. **No convoca, no afilia, no persuade.**

Esa restricción no es estética: es legal y de diseño. Todo lo que sigue
existe para que la web parezca **un documento oficial y verificable**, no
un cartel de propaganda ni un trabajo de clase.

## 2. Concepto: «El comunicat subratllat»

- **La protesta aparece en la escala y el peso**: tipografía condensada
  ultra-negra a tamaño de cartel, reglas gruesas de tinta. La energía está
  en el tamaño, no en el color ni en el ruido.
- **La seriedad aparece en el rigor**: rejilla estricta, numeración oficial
  (01–06), texto largo en serif, registro de cambios, sellos de estado,
  cero adornos.
- **El único acento es un marcador amarillo que subraya siempre un dato**
  (fecha, hora, lugar). Subrayar el dato es informar; decorar sería
  persuadir.

**Preset del que nos alejamos:** cartel de protesta rojo/negro
(alto contraste + plantilla de manifiesto). Se descarta porque (a) es un
cliché reconocible que se lee como militancia, (b) quema el rojo, que aquí
está reservado a la urgencia real de <48 h, y (c) su repertorio —inclinación,
textura, repetición gritada— no admite el rigor documental que exige la
función de enlace. Tampoco se usa neo-brutalismo (sombras duras, colores
chillones): lee como startup o como trabajo de clase, justo el riesgo a
evitar.

**Riesgo propio, controlado:** el marcador puede parecer «apuntes de clase».
Mitigación aplicada y verificada en el espécimen: bandas rectangulares
planas a sangre (no trazos a mano, sin rotación), rejilla rígida, numeración
oficial y sellos de estado. El amarillo aparece **una vez dominante por
vista**; nunca es fondo de sección ni relleno decorativo. Veredicto: riesgo
bajo si se respetan las reglas de §7.

## 3. Tipografía

Dos familias, autoalojadas en `/public/fonts` (paquetes
`@fontsource-variable` 5.3.1, licencia OFL). Sin Google Fonts: RGPD y
rendimiento.

| Rol | Familia | Eje / peso | Uso |
| --- | --- | --- | --- |
| Cartel y titulares | **Archivo Variable** | `wdth 62–85`, `wght 800–900` | números del hero, titulares |
| UI y etiquetas | **Archivo Variable** | `wdth 100`, `wght 600–700` | navegación, botones, sellos, metadatos |
| Texto largo | **Newsreader Variable** | `wght 400–500` | comunicados, propósito, chat |

**Verificado sobre los woff2 reales (fontTools), no supuesto:**

- Archivo: un solo archivo por subset contiene `wght 100–900` **y**
  `wdth 62–125`. Ojo: el `index.css` de Fontsource es solo-`wght` y **no**
  tiene condensado; por eso los `@font-face` son manuales en `fonts.css`.
- Newsreader: `wght 200–800`. Se descarta la variante `opsz`
  (128 KB vs 56 KB en latin): a tamaños de cuerpo la ganancia es marginal.
- Cobertura catalán/castellano: `latin` cubre `à è é í ò ó ú ç ï ü ñ ·`
  (U+00B7, el punt volat de «l·l»); `ŀ` (U+0140) solo existe en `latin-ext`.
  Ambos subsets se declaran: `ŀl` se sirve desde latin-ext solo si aparece.
- `tnum` presente en ambas familias ⇒ **no hace falta una tercera mono**.
- Fallbacks con métricas ajustadas (`size-adjust`/`ascent-override`) a
  partir de `hhea`: Archivo 87,8 % / 21 %; Newsreader 73,5 % / 26,5 %.
- Precarga: **solo 2 woff2** (Archivo latin + Newsreader latin).
- Sin itálica de Archivo (ahorra ~190 KB). Newsreader sí tiene itálica,
  para citas en comunicados.

**Escala fluida** (`--step--1` … `--step-6`), medida para que el número del
hero (3 dígitos, `wdth 62`, `wght 900`) quepa a 320 px: 0,432 em por dígito
→ a 320 px el cuerpo es 179 px y 3 dígitos miden 232 px sobre 288 px útiles.

**Reglas:** `font-variant-numeric: tabular-nums` (clase `.num`) en toda
fecha, hora y cuenta atrás. Nada de mayúsculas en titulares. Prohibidas las
etiquetas «eyebrow» en mayúsculas encima de un título.

## 4. Rejilla, espaciado y ritmo

- Columnas: **4** (<768) · **8** (≥768) · **12** (≥1024).
- Gutter 16 / 24 / 24 px. Margen 16 / 32 / 48 px. Máx. **1360 px**.
- Breakpoints literales en `@media`: **768 / 1024 / 1440 px**. El menú
  móvil sigue activo **hasta 1023 px**.
- Espaciado base 4 (`--space-1` … `--space-36`).
- **Ritmo vertical deliberado:** cada sección usa un padding distinto
  (`--section-xs/s/m/l`). Una sección a sangre invertida (tinta) y una
  deliberadamente corta (suscripción). Repetir el mismo padding en todas
  las secciones produce la sensación de plantilla: está prohibido.

## 5. Tokens por rol

Los valores están en `tokens.css`; esta tabla dice **para qué** sirve cada uno.

| Token | Rol | Nunca |
| --- | --- | --- |
| `--paper` | fondo base de la web | como texto |
| `--paper-sunk` | paneles, inputs, filas alternas | como fondo de sección entera |
| `--ink` | texto, reglas gruesas, superficie invertida | sobre `--alert` (3,76:1) |
| `--ink-soft` | texto secundario | en metadatos |
| `--ink-mute` | metadatos sobre `paper` / `paper-sunk` | sobre `--ink` |
| `--ink-mute-on-ink` | metadatos sobre superficie invertida | sobre `paper` |
| `--mark` | **relleno** detrás del dato clave | como texto o icono |
| `--alert` | **solo** urgencia <48 h | decoración, errores de formulario |
| `--on-alert` | texto sobre `--alert` | sobre `--mark` (1,41:1) |
| `--focus` | anillo de foco | quitarlo nunca |
| `--focus-on-ink` / `--focus-on-alert` | foco en superficies invertidas | — |

**Tabla de contraste verificada** (`npm run check:tokens`, WCAG 2.2):

| Par | Ratio | Umbral |
| --- | --- | --- |
| ink / paper | 17,02:1 | 4,5 ✓ |
| ink / paper-sunk | 15,40:1 | 4,5 ✓ |
| ink-soft / paper | 10,30:1 | 4,5 ✓ |
| ink-soft / paper-sunk | 9,32:1 | 4,5 ✓ |
| ink-mute / paper | 5,28:1 | 4,5 ✓ |
| ink-mute / paper-sunk | 4,77:1 | 4,5 ✓ |
| paper / ink (invertida) | 17,02:1 | 4,5 ✓ |
| ink-mute-on-ink / ink | 9,48:1 | 4,5 ✓ |
| ink / mark | 13,40:1 | 4,5 ✓ |
| on-alert / alert | 5,02:1 | 4,5 ✓ |
| alert / paper | 4,52:1 | 3 (solo grande/UI) |
| **ink / alert** | **3,76:1** | **prohibido** |
| **on-alert / mark** | **1,41:1** | **prohibido** |

> El cartel urgente usa **texto blanco sobre `--alert`**, nunca tinta.

## 6. Componentes base

`Container`, `Grid`, `Button`, `StatusStamp`, `MarkBand`, `Rule`,
`Field`, `Heading`, `Text`, `PosterHero`. Todo en CSS plano con tokens
(clases `.btn`, `.stamp`, `.mark-band`, `.field`…). **No Tailwind**: los
defaults de un framework contaminarían las decisiones congeladas aquí.

Reglas transversales:

- **Sin sombras, sin degradados, sin glassmorphism.** Jerarquía por reglas
  (6 / 2 / 1 px) y rellenos planos.
- **Radios 0**, salvo `--radius-ui` (2 px) en botones y campos. Nada de píldoras.
- Objetivo táctil mínimo `--tap` (44 px), también en los sellos.
- Hover = cambio de fondo o color. **Nunca** elevación, desplazamiento ni sombra.

## 7. El marcador (`MarkBand`)

1. **Una sola banda dominante por vista.** En el resto de casos, `.mark-band`
   en línea, solo detrás de un dato.
2. **Siempre subraya un dato** (fecha, hora, lugar). Nunca decora, nunca
   envuelve una frase larga, nunca es fondo de sección.
3. **Texto siempre en tinta** (`13,40:1`). Blanco sobre amarillo está prohibido.
4. **Solo datos vigentes y confirmados**: convocada, urgent y en curs
   llevan marcador; pendiente de confirmar, finalitzada y cancel·lada no
   (la cancelada va tachada).
5. Plana y rectangular, **a sangre cuando cruza el cartel**. Sin rotación,
   sin trazo a mano, sin textura.

## 8. Sellos de estado

Distinguibles **sin depender del color**; el color solo refuerza.

| Estado | Forma | Superficie del cartel |
| --- | --- | --- |
| CONVOCADA | relleno tinta, texto papel | paper |
| URGENT (<48 h) | relleno `--alert`, texto blanco | `--alert` |
| EN CURS | relleno `--mark`, texto tinta | tinta (invertida) |
| PENDENT DE CONFIRMAR | borde discontinuo 2 px | paper |
| FINALITZADA | solo contorno, texto `--ink-mute` | paper |
| CANCEL·LADA | contorno + fecha tachada | paper |

Son el **único** lugar del sistema donde se permiten mayúsculas.

## 9. El cartel de estado (`PosterHero`) — elemento memorable

Composición **asimétrica**: números gigantes a la izquierda; sellos, datos
y CTA en columna derecha (escritorio ≥768). En móvil: sello → números →
banda → datos → CTA.

Regla dura: **la cifra gigante solo existe si hay cuenta atrás.** Sin
convocatoria no hay número (`count: null`), no un «0» ni un «—» disfrazado
de dato.

Cuando el hero sale de pantalla, una barra de estado compacta mantiene
sello + dato + acceso visibles.

## 10. Voz

- Neutral, informativa, verificable. **Ningún imperativo de captación**:
  nada de «uneix-te», «lluita», «no faltis», «compte enrere per a la
  teva vaga».
- Se describe **qué ocurre y qué procede**: fecha, hora, lugar, requisitos,
  quién convoca, qué pide el centro.
- La fecha de última actualización es parte del contenido, no un adorno.
- Los comunicados se numeran correlativamente, **nunca se editan en
  silencio** y llevan registro de cambios visible.
- El chat con IA lleva **etiqueta de transparencia permanente**
  (Reglamento UE 2024/1689, art. 50.1).
- Personas siempre como «Nom + inicial del cognom — curs» («Daniel M. — B1»).
  **Sin fotos de menores.**

## 11. Motion

| Sí se anima | No se anima |
| --- | --- |
| apertura/cierre del menú (`--dur-base`) | reveals al hacer scroll |
| entrada del banner de urgencia | animación de dígitos de la cuenta atrás |
| transición de superficie al cambiar de estado (`--dur-slow`) | parallax, desplazamientos, zoom |
| hover de botones y enlaces (`--dur-fast`) | movimiento de las reglas o del marcador |

`prefers-reduced-motion` desactiva todo (ver `reset.css`).

## 12. Iconografía e imágenes

- Iconos **dibujados a mano** como SVG de trazo cuadrado de 2 px,
  `currentColor` (menú, descargar, externo, punto, flecha). **Ninguna
  librería de iconos.**
- Sin stock, sin fotos de personas, sin ilustraciones.
- Material visual: tipografía, reglas, el propio mapa (Leaflet + OSM) y
  **una** imagen OG tipográfica.

## 13. Anti-patrones (prohibido)

- Degradados, sombras, glassmorphism, `backdrop-filter`.
- Radios > 2 px, píldoras, bordes redondeados en imágenes.
- Hero centrado con badge encima y dos botones simétricos.
- Rejillas de tarjetas idénticas (3–4 cajas con icono + título + texto).
- Eyebrows en mayúsculas sobre los títulos.
- Iconos genéricos de librería, emojis como iconos.
- Fotos de stock o de personas.
- Más de una banda de marcador dominante por vista; marcador como fondo.
- Texto blanco sobre amarillo; tinta sobre rojo.
- Colores literales fuera de `tokens.css`.
- Italiana/cursiva decorativa, subrayados de colores, negritas como
  sustituto de jerarquía.
- Repetir el mismo padding en todas las secciones.

## 14. Correcciones aprendidas

Cada error visual corregido se anota aquí con la regla que lo evita.
Las siete primeras entradas salieron de revisar las capturas reales
del espécimen (`docs/DISENO.md` §5).

1. **Un dato se muestra una vez por vista.** Si la fecha va en el
   marcador, no se repite en la ficha de datos.
2. **El marcador del cartel sangra** a todo el ancho de la ventana; nada
   más sangra dentro del cartel.
3. **Invertir un fondo exige invertir los componentes.** Las superficies
   usan `.on-ink` / `.on-alert`, que ya ajustan botones, metadatos y foco.
   Sin eso, un CTA tinta sobre tinta desaparece.
4. **El amarillo nunca es fondo de sección.** Si lo es, deja de ser acento.
5. **La cifra gigante solo existe si hay cuenta atrás.** Nada de «0», «—»
   ni «?» como sustitutos de un dato que no existe.
6. **El marcador solo subraya datos vigentes y confirmados.** Pendiente,
   finalizada y cancelada van sin amarillo; la cancelada, tachada.
7. **Tablas de más de 3 columnas se apilan por debajo de 768 px.**

Correcciones de la tanda 2 (revisar las capturas a 320/390/768/1024/1440):

8. **La cabecera de página interior es un componente, no un accidente.**
   `.page-head` + `.page-title` + `.page-lead`: regla gruesa, titular en
   condensada `--step-3/4` y entradilla a `--measure`. Sin ella, diez
   páginas abrían con un H1 del tamaño del cuerpo pegado a la regla.
9. **Los rótulos de sección van en caja baja.** Ni `text-transform:
   uppercase` ni `letter-spacing` de eyebrow: el sistema no usa versalitas
   de adorno (§13). Excepción: los sellos de estado, que son un timbre.
10. **El amarillo nunca es texto ni filete lateral.** Solo relleno detrás
    de un dato, o subrayado de un dato (§7). Ni citas, ni rótulos, ni
    avisos legales: para eso, papel sobre tinta o `--ink-mute`.
11. **Nada de aforo doble en el cierre de sección.** El cartel no repite
    `--section-m` abajo si la sección siguiente ya trae su padding: la
    suma (224 px) se lee como un hueco, no como ritmo.
12. **A ≥1024 una sección no puede quedarse en media pantalla.** Si la
    pieza es una hoja (comunicado) o una cita larga, ocupa la rejilla y
    el rótulo pasa al margen; nunca una columna de 40ch con 600 px vacíos
    a su derecha.
13. **Los datos que viajan a una isla no llevan funciones.** La isla los
    recibe por `JSON.stringify`, que borra las funciones: las plantillas
    de texto usan `{marcador}` + `fill()`. Un `nextStrike: (d) => …` hacía
    que el xat contestara siempre «no tengo esa información».
14. **Toda cifra de rendimiento se mide, no se estima.** `_perf.mjs`
    (js gzip por página, LCP, CLS) y `_flow.mjs` (menú abierto, xat,
    errores de formulario, mapa) forman el bucle; si una medición no se
    puede hacer en el entorno, se declara pendiente en vez de suponerla.
15. **Un icono dibujado con CSS no es un nombre accesible.** `display:
    none` sobre la etiqueta del botón de menú dejaba, en móvil, un botón
    con solo dos barras: axe lo marcaba `button-name` en todas las
    páginas. La etiqueta se oculta *visualmente* (1 px, `clip-path`), no
    se borra del árbol, y su texto cambia con `aria-expanded` («Obre» /
    «Tanca»). Regla: todo control con icono tiene texto, oculto o visible.
16. **Un control dentro de otro control no es más accesible, es menos.**
    Leaflet ya hace cada marcador `role="button"` + `tabindex="0"`; un
    `<button>` dentro daba `nested-interactive` y duplicaba la parada de
    tabulación. Regla: el nombre accesible va como texto del marcador
    (número visible + etiqueta de 1 px), no como control anidado. Con
    `_a11y.mjs` como gate: cero incidencias graves en las diez vistas.

<!-- Ejemplo de formato:
- **Defecto:** el CTA desaparecía sobre la sección invertida.
  **Regla:** las superficies de sección usan `.on-ink`/`.on-alert`, que ya
  invierten botones, metadatos y foco. No se crean casos especiales.
-->
