# DESIGN.md — Contrato visual de la CCV

> Documento normativo. Se lee **antes** de escribir cualquier componente.
> Si algo de aquí no se cumple, es un fallo, no una licencia creativa.
> Última revisión: 2026-12-07 · versión 0.1 (tanda 1: dirección de arte + sistema).

---

## 0. Cómo se usa este documento

1. Antes de escribir un componente con estilo: leer este archivo y
   `src/styles/tokens.css`.
2. Usar **solo** tokens. Si falta un valor, primero se añade a `tokens.css` y
   se documenta aquí, en el mismo commit.
3. Nunca un hex literal fuera de `tokens.css` (`npm run check:tokens` lo impide).
4. Después de corregir un fallo visual, se añade una línea a
   **Correcciones aprendidas** (§12) para que no vuelva.

---

## 1. Concepto: «El comunicat subratllat»

La protesta aparece en la **escala y el peso**: tipografía condensada
ultra-negra a tamaño de cartel y reglas gruesas de tinta. La seriedad aparece
en el **rigor**: rejilla estricta, numeración oficial, texto largo en serif,
registro de cambios y sellos de estado.

El único acento es un **marcador amarillo** que subraya _siempre_ un dato
verificable (fecha, hora, lugar, cifra de estado) y nunca decora. Subrayar el
dato es informar, no persuadir: encaja con la neutralidad.

**Lo que este concepto NO es** (y por qué se descartó):

| Alternativa                                                    | Por qué no                                                                   |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Rojo + negro «cartel de protesta»                              | Cliché y lectura partidista. El rojo se reserva a la urgencia real (< 48 h). |
| Neo-brutalismo (sombras duras, colores chillones)              | Estética de startup/Gen-Z; se lee como «trabajo de clase».                   |
| Terminal, lujo editorial, Apple                                | No corresponde ni a la audiencia ni al registro.                             |
| Editorial _newspaper_ retro (serif + columnas + filetes finos) | Serio pero sin urgencia: no hay escala de cartel.                            |

Riesgo propio y su mitigación: el marcador amarillo puede parecer «apuntes de
clase». Se controla con (a) bandas rectangulares planas a sangre, (b) rejilla
rígida y numeración oficial, (c) cero trazos a mano, cero rotaciones, cero
subrayados irregulares, (d) una sola banda dominante por vista.

---

## 2. Voz

- **Neutral e informativa.** La web informa; no capta ni persuade.
- **Prohibido el imperativo de captación**: «uneix-te», «lluita», «participa»,
  «fes-te sentir», «no hi faltis», «compta amb tu».
- Se informa del derecho y del procedimiento, no se anima a ejercerlo:
  «Per exercir el dret de vaga cal comunicar-ho amb 5 dies d'antelació».
- Registro: catalán y castellano nativos, frases cortas, sin épica.
  El sujeto es la información, no la comisión.
- Los miembros se citan siempre como **«Nom + inicial del cognom — curs»**
  (p. ej. «Daniel M. — B1»). Nunca apellidos completos, nunca fotos.
- El chat IA lleva etiqueta de transparencia permanente (Reglamento UE
  2024/1689, art. 50.1). No es descartable.
- Comunicados: numerados correlativamente, nunca editados en silencio, con
  registro de cambios visible.

---

## 3. Tipografía

Dos familias, autoalojadas, subseteadas y con fallback métrico. Nada de Google
Fonts en runtime (RGPD + LCP).

### 3.1 Archivo (variable) — display, cifras, UI

- Ejes usados: `wght 100–900`, `wdth 62–125`. Confirmado en el binario.
- Titulares y cifras: **wdth 68–72**, wght 800–900.
- UI (botones, navegación, etiquetas): **wdth 100**, wght 600–700.
- Sellos: wdth 80, wght 800, tracking +0.09em, mayúsculas.
- `font-variant-numeric: tabular-nums` **confirmado**: el binario incluye la
  feature `tnum` y produce cifras de ancho idéntico (0,476 em a wdth 68 /
  w900, medido en Chromium). No hace falta una mono de apoyo.

### 3.2 Newsreader (variable) — texto largo

- wght 400 (cuerpo) y 500 (énfasis). Serif de documento oficial.
- Eje `opsz` disponible, pero no se anima: un solo tamaño óptico por rol.

### 3.3 Cobertura catalana — verificación real

| Comprobación                         | Resultado                                                                                                                                             |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| à è é í ï ò ó ú ü ç ñ · (punt volat) | presentes en las dos familias                                                                                                                         |
| «l·l» (ela geminada)                 | renderiza correctamente; el punt volat no rompe línea                                                                                                 |
| U+0140 (ŀl)                          | **no incluida** en las distribuciones de Google Fonts. En catalán normativo no se usa; si aparece, cae al fallback. Anotado como limitación aceptada. |
| `tnum`                               | presente y funcional en Archivo y Newsreader                                                                                                          |

### 3.4 Escala (fluida 320 → 1440)

| Token       | Rango      | Uso                            |
| ----------- | ---------- | ------------------------------ |
| `--step--2` | 12 px      | micro-etiquetas, notas legales |
| `--step--1` | 13–14 px   | metadatos, sellos, UI pequeña  |
| `--step-0`  | 17–19 px   | cuerpo de texto largo          |
| `--step-1`  | 20–24 px   | entradilla, h3                 |
| `--step-2`  | 28–40 px   | h2 de sección                  |
| `--step-3`  | 40–64 px   | h1 de página                   |
| `--step-4`  | 56–112 px  | dato secundario                |
| `--step-5`  | 72–176 px  | número de sección 01–06        |
| `--step-6`  | 120–352 px | cifra del cartel               |

Interlineado: `--lh-poster` 0,82 · `--lh-display` 0,90 · `--lh-title` 1,02 ·
`--lh-ui` 1,25 · `--lh-body` 1,55.
Medidas: `--measure` 62ch (texto largo) · `--measure-tight` 42ch (entradillas).

**Cifra del cartel**: el tamaño no es fijo. Se calcula con
`min(--step-6, 96cqi / (nº de caracteres × 0,47))`, de modo que «12» llena la
columna igual que «999» y nada desborda a 320 px. Comprobado: 3 dígitos a
320 px ocupan 278 px de 288 px útiles.

### 3.5 Fuentes: carga y CLS

- Dos woff2, ambos en `/public/fonts`: Archivo 57 KB, Newsreader 55 KB.
- **Una sola precarga**: Archivo (es la fuente del LCP del hero).
- `font-display: swap` en las dos, con fallback métrico declarado
  (`size-adjust`, `ascent-override`, `descent-override` calculados sobre la
  anchura media de minúsculas de Helvetica/Arial y Georgia).

---

## 4. Color

Nombres por **rol**, nunca por aspecto. La tabla de ratios se genera sola con
`npm run check:tokens` → `docs/sistema-contraste.md`.

| Token              | Hex        | Rol                                 | Contraste verificado                   |
| ------------------ | ---------- | ----------------------------------- | -------------------------------------- |
| `--paper`          | `#F4F3EE`  | fondo base                          | —                                      |
| `--paper-sunk`     | `#E9E8E1`  | paneles, inputs, filas alternas     | —                                      |
| `--ink`            | `#11110E`  | texto, reglas, superficie invertida | 17,02:1 sobre paper                    |
| `--ink-soft`       | `#3A3A34`  | texto secundario, cuerpo atenuado   | 10,30:1                                |
| `--ink-mute`       | `#66655C`  | metadatos, placeholders             | 5,28:1 sobre paper · 4,77:1 sobre sunk |
| `--mark`           | `#FFD60A`  | banda de marcador (solo relleno)    | 13,40:1 con tinta encima               |
| `--on-mark`        | `#11110E`  | texto dentro de la banda            | 13,40:1                                |
| `--alert`          | `#D6281C`  | superficie de urgencia < 48 h       | blanco encima: 5,02:1                  |
| `--on-alert`       | `#FFFFFF`  | texto sobre alerta                  | 5,02:1                                 |
| `--alert-deep`     | `#A81A12`  | alerta como texto o borde de error  | 6,70:1 sobre paper                     |
| `--on-ink`         | `#F4F3EE`  | texto sobre tinta                   | 17,02:1                                |
| `--ink-hair`       | `#4A4A42`  | hairlines sobre tinta               | decorativo                             |
| `--line-soft`      | `#B9B7AB`  | hairlines decorativos sobre papel   | 1,81:1 (no interactivo)                |
| `--focus-on-paper` | `= --ink`  | anillo de foco sobre papel          | 17,02:1                                |
| `--focus-on-ink`   | `= --mark` | anillo de foco sobre tinta          | 13,40:1                                |

**Pares prohibidos** (el script falla si dejan de fallar):

- `--ink` sobre `--alert` = 3,76:1 → **el texto del cartel urgente va en
  blanco**. Nunca tinta sobre rojo.
- `--mark` como color de texto sobre `--paper` = 1,27:1 → el amarillo es
  relleno, nunca texto.

**Regla del rojo**: `--alert` solo existe cuando faltan menos de 48 h (o en
una cancelación de última hora). Si un mes no hay urgencia, el rojo no aparece
en ninguna parte de la web.

---

## 5. Marcador: cuándo sí y cuándo no

- **Sí**: fechas, horas, lugares, cifras de estado, cifras de servicio mínimo.
  Dato que alguien citaría al reenviar el mensaje por WhatsApp.
- **No**: titulares, nombres propios, adjetivos, llamadas a la acción.
  Si dudas, no se subraya.
- **Una sola banda dominante por vista.** En la home la banda del hero gana;
  el resto de secciones no llevan marcador salvo que el hero no tenga cifra.
- Se implementa con un degradado de un solo color (`linear-gradient(mark,mark)`)
  recortado a la altura de la banda: no hay imagen, no hay rotación, no hay
  trazo a mano. `box-decoration-break: clone` hace que en dos líneas cada una
  lleve su banda.

---

## 6. Sellos de estado

Se distinguen **sin depender del color**:

| Estado               | Relleno   | Forma                                                            | Texto        |
| -------------------- | --------- | ---------------------------------------------------------------- | ------------ |
| CONVOCADA            | `--ink`   | rectángulo sólido                                                | `--on-ink`   |
| URGENT               | `--alert` | rectángulo sólido                                                | `--on-alert` |
| EN CURS              | `--mark`  | rectángulo sólido                                                | `--on-mark`  |
| PENDENT DE CONFIRMAR | ninguno   | **borde discontinuo**                                            | `--ink-soft` |
| FINALITZADA          | ninguno   | **solo contorno**, atenuado                                      | `--ink-mute` |
| CANCEL·LADA          | ninguno   | contorno + **barra diagonal** sobre el sello y **fecha tachada** | `--ink-mute` |

Las mayúsculas se permiten **solo** en los sellos (texto corto, tracking
abierto). Prohibidas las etiquetas «eyebrow» en mayúsculas sobre los títulos:
el sitio no tiene eyebrows, tiene números de sección.

---

## 7. Rejilla, espaciado y ritmo

- 4 columnas (< 768) · 8 (≥ 768) · 12 (≥ 1024). Gutter 16/24/24.
  Margen lateral 16/32/48. Máximo 1360 px.
- Breakpoints literales: 768 · 1024 · 1440. El menú móvil vive hasta 1023 px.
- Escala de espacio base 4: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 144.
- **Ritmo vertical deliberadamente irregular**:
  - hero: `--section-hero` (pegado a la cabecera: es una noticia, no una portada)
  - sección normal: `--section-m` (112 px)
  - sección invertida: `--section-l` (96–176 px): el cambio de superficie ya
    separa, así que se le da más aire
  - subscripción: `--section-tight` (40 px): bloque corto y seco
  - pie: 64 px
- Una sección a sangre invertida (tinta) por página, mínimo.
- Jerarquía por reglas: 6 px (cierre de cabecera / apertura de bloque),
  2 px (separación de bloques), 1 px (detalle interno). **Sin sombras.**

---

## 8. Componentes y reglas de forma

- **Radios**: 0 por defecto. 2 px **solo** en campos de formulario y botones.
  Prohibidas las píldoras (`border-radius: 999px`).
- **Botones**: tres variantes (sólido, contorno, enlace). Altura mínima 44 px.
  Variante `compact` solo dentro de barras, nunca como CTA.
- **Campos**: etiqueta siempre visible, ayuda y error en texto (✕ delante).
  El error no se comunica solo con color. Fondo `--paper-sunk`, borde
  `--ink-mute` (4,77:1).
- **Foco**: contorno de 3 px, cuadrado, sin difuminar, offset 2 px. Sobre
  papel en tinta; sobre tinta en marcador; sobre alerta en tinta. Nunca
  `outline: none` sin sustituto.
- **Iconos**: catálogo propio, SVG de trazo cuadrado de 2 px sobre lienzo 24,
  sin relleno, `currentColor`. Nada de librerías. Disponibles: flecha derecha,
  flecha arriba, descarga, externo, menú, cerrar, punto (cuadrado), check.
- **Imágenes**: no hay fotos de personas ni stock. El material visual es
  tipografía, reglas, el mapa y la imagen OG tipográfica.
- **Superficie invertida** (`.surface-ink`): una por página. Los sellos y
  botones tienen variante propia para ella (no se recolorean a mano).
- **Numeración 01–06** como motivo: menú, sumario de la home, comunicados.
  Es la misma numeración oficial de los comunicados, no un adorno.

---

## 9. Movimiento

- **Se anima**: cambio de estado del cartel (fondo y sello, 200 ms), hover de
  botón (relleno, 120 ms), apertura del menú móvil (opacidad, 120 ms),
  tick de la cuenta atrás (sin transición en las cifras, para no marear).
- **No se anima**: entrada de secciones al hacer scroll, parallax, texto que
  aparece letra a letra, iconos que rebotan, contadores que aceleran.
- `prefers-reduced-motion: reduce` desactiva todo (ya está en `reset.css`).

---

## 10. Rendimiento y accesibilidad (presupuesto)

| Métrica    | Objetivo | Cómo se consigue                                                                                            |
| ---------- | -------- | ----------------------------------------------------------------------------------------------------------- |
| LCP        | ≤ 2,5 s  | la cifra del hero es texto (no imagen); una sola precarga; CSS crítico en línea (`inlineStylesheets: auto`) |
| INP        | ≤ 200 ms | cero JS en el contenido; islas solo para cuenta atrás, mapa y chat                                          |
| CLS        | ≤ 0,1    | fallbacks métricos, dimensiones explícitas, sin banners que empujen                                         |
| JS inicial | ≤ 100 KB | sin framework de UI: islas en TS puro o Preact mínimo, solo donde haga falta                                |

- Skip link en todas las páginas.
- `lang` correcto y `hreflang` recíproco ca/es + `x-default`.

---

## 11. Anti-patrones (lista negra)

Ninguno de estos elementos puede aparecer en una revisión:

- Degradados, sombras (`box-shadow`), `text-shadow`, glassmorphism, blur.
- Radios > 2 px; píldoras; círculos decorativos.
- Hero centrado con insignia/badge encima del titular.
- Rejillas de tarjetas idénticas (3 columnas de cards con icono + título + párrafo).
- Eyebrows en mayúsculas sobre títulos.
- Iconos genéricos de librería (Font Awesome, Heroicons, Lucide…).
- Fotos de stock, ilustraciones genéricas, emojis como iconos.
- Texto amarillo sobre papel; tinta sobre alerta.
- Más de una banda de marcador dominante por vista.
- Animaciones de entrada por scroll; contadores animados.
- Imperativos de captación en cualquier texto.

---

## 12. Correcciones aprendidas

> Cada error visual corregido se anota aquí, con la regla que lo evita.
> Formato: `AAAA-MM-DD · qué se vio · regla`.

- 2026-12-07 · El cartel salió sin maquetar en el espécimen (faltaba importar
  `poster.css`): el CSS de un componente debe importarse **dentro** del
  componente, no depender de que la página lo recuerde.
- 2026-12-07 · La cifra con `--step-6` desbordaba en «999» y en «13:00»:
  el tamaño de la cifra se calcula por número de caracteres, no se fija.
- 2026-12-07 · El titular del cartel urgente salía en tinta sobre rojo
  (3,76:1): en el cartel, el color del texto lo define el estado
  (`--poster-fg`), nunca el color global de títulos.
- 2026-12-07 · Los sellos sobre superficie invertida usaban tinta (invisible):
  cada superficie define su variante de sello.
- 2026-12-07 · El espécimen generaba scroll horizontal a 1440 px por una
  columna de rejilla sin `minmax(0, …)`: toda columna con texto grande usa
  `minmax(0, 1fr)`.
- 2026-12-07 · En móvil la unidad del cartel quedaba lejos de la cifra y el
  nav del espécimen tapaba el cartel: en móvil los elementos se apilan sin
  aire muerto y nada fijo tapa el contenido que se está revisando.
- 2026-12-07 · Las fechas en `Finalitzada`/`Cancel·lada` mostraban «00 dies»:
  cuando la cifra no es el dato, desaparece y manda la fecha.
- 2026-12-07 · El botón sólido pasaba a gris al hacer hover: interpolar entre
  `--ink` y `transparent` produce un gris sucio. Los cambios de estado se hacen
  entre dos colores **opacos** (`--ink` ↔ `--paper`).
- 2026-12-07 · El botón deshabilitado era idéntico al activo. Ahora es contorno
  discontinuo con texto `--ink-mute`: se reconoce sin depender de la opacidad.
- 2026-12-07 · El subrayado del enlace subía a 6 px en hover y se leía como un
  tachón: el grosor máximo de un subrayado es `--rule` (2 px).
- 2026-12-07 · Los sellos con relleno propio (en curs, urgent) perdían su color
  de texto sobre superficie invertida: el relleno manda sobre la inversión.
- 2026-12-07 · La tabla de contrastes del espécimen desbordaba a 320 px:
  `table-layout: fixed` y celdas con `word-break`.
- 2026-12-07 · «13:00» desbordaba su columna e invadía la de datos: el
  contenedor de consulta (`container-type`) estaba en la rejilla, no en la
  columna de la cifra. `cqi` debe medir el ancho donde vive el número.
- 2026-12-07 · En `en curs` el botón sólido era tinta sobre tinta: invisible.
  En el cartel, las dos acciones son navegación y se presentan iguales, con el
  contorno del color del estado.
- 2026-12-07 · La regla genérica de `.btn--outline` se comía las variantes de
  superficie por orden de aparición. Las variantes van SIEMPRE después y con
  especificidad explícita.
- 2026-12-07 · El chequeo de contraste medía «texto de botón sólido contra el
  fondo de la página»: falso positivo. Ahora mide contra el fondo propio del
  elemento cuando lo tiene.
- 2026-12-07 · A 390 px la cifra ocupaba 211 px de alto y el cartel entero
  685: se añade un tercer tope `34svh` (30svh en cadenas largas) para que el
  titular y las acciones estén en la primera pantalla. El tope por ancho sigue
  mandando en escritorio.

---

## 13. Pendiente de decisión (no bloquea la tanda 2)

- Nombre de dominio real (`site` en `astro.config.mjs` y `SITE.url`).
- Correo genérico definitivo (`SITE.email`).
- ¿El chat IA usa API real desde el primer día o arranca simulado?
- ¿Los comunicados se editan como `.md` en el repo o llegan por formulario?

---

## 14. Verificación ejecutada en esta tanda

Todo lo de abajo está comprobado en Chromium 158 headless sobre el build real,
no estimado a ojo.

| Comprobación                                               | Resultado                  |
| ---------------------------------------------------------- | -------------------------- |
| Scroll horizontal a 320 / 360 / 390 / 768 / 1024 / 1440 px | ninguno                    |
| Cifra del cartel a 320 px con 3 dígitos                    | 158 px de 288 px útiles    |
| Cifra a 1024 px (hero a dos columnas)                      | 315 px, tope de `--step-6` |
| Contraste real de todo el texto renderizado (WCAG 2.2 AA)  | 0 fallos                   |
| Objetivos táctiles ≥ 44 px a 390 px                        | 0 fallos                   |
| Un solo `h1`, sin saltos de nivel                          | correcto                   |
| `outline` desactivado sin sustituto                        | 0 casos                    |
| JS inicial                                                 | 0 KB                       |
| CSS (gzip)                                                 | 5,9 KB                     |
| Fuentes                                                    | 112,9 KB en 2 woff2        |

Los scripts `check-a11y.mjs`, `check-budget.mjs` y `check-tokens.mjs` repiten
estas comprobaciones en cada push (`.github/workflows/ci.yml`).
