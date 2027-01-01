# DESIGN.md — Contrato visual de la CEFA

> **Este documento es un contrato, no una guía de inspiración.**
> Si un componente contradice este archivo, el componente está mal.
> Si este archivo no cubre un caso nuevo, se decide aquí **antes** de escribir CSS.

- **Versión:** 1.0 · 2026-12-07 · Tanda 1 (dirección de arte y sistema)
- **Fuente de verdad de valores:** [`src/styles/tokens.css`](src/styles/tokens.css)
- **Verificación automática:** `npm run check:tokens`
- **Quién mantiene esto:** el estudiante responsable de la web, con ayuda de un modelo de IA.
  Lee § Mantenimiento antes de tocar nada.

---

## 1. Qué es la CEFA (y qué no)

La **Comissió d'Estudiants FEDAC Amílcar** es un grupo de seis estudiantes de un
instituto de secundaria de Barcelona. Hace de **enlace informativo** entre las
organizaciones que convocan huelgas estudiantiles (normalmente el Sindicat
d'Estudiants) y el resto del alumnado, y de **mediador** con la dirección del
centro para que los procedimientos sean claros.

- **No es** un sindicato.
- **No es** una organización política.
- **No convoca** huelgas: informa de las que convocan otras entidades.
- **No persuade**: comunica un derecho que ya existe.

**Propósito (verbatim, no reescribir):**

> «Exercir d'enllaç informatiu per garantir que tots els estudiants disposin
> d'informació clara, veraç i actualitzada sobre les convocatòries de vaga
> estudiantil que es puguin produir durant el curs, així com dels procediments
> i requisits establerts pel centre per exercir aquest dret correctament.»

**Proceso (verbatim):**

> «Quan organitzacions com el Sindicat d'Estudiants convoquen una vaga, la
> comissió s'encarrega d'informar i comunicar a tot l'alumnat sobre la vaga i
> els objectius i causes que té.»

Esta neutralidad **no es una limitación legal que estorba al diseño: es el
concepto**. Una comisión informativa que parece un panfleto deja de ser creíble
para las familias y para la dirección del centro.

---

## 2. Concepto: «el comunicat subratllat»

La protesta se expresa en la **escala y el peso**: tipografía condensada
ultra-negra a tamaño de cartel y reglas de tinta gruesas. La seriedad se expresa
en el **rigor**: rejilla estricta, numeración oficial 01–06, texto largo en
serif, sellos de estado y registro de cambios visible.

El **único acento** es un marcador amarillo que subraya **siempre un dato**
(fecha, hora, lugar) y **nunca decora**. Subrayar el dato es informar, no
persuadir: encaja con la neutralidad de la comisión.

### 2.1 Presets descartados (y por qué)

| Preset                                            | Por qué NO                                                                     |
| ------------------------------------------------- | ------------------------------------------------------------------------------ |
| Rojo + negro «cartel de protesta»                 | Cliché y lectura partidista. El rojo debe quedar reservado a la urgencia real. |
| Neo-brutalismo (sombras duras, colores chillones) | Estética de startup/Gen-Z; lee «trabajo de clase».                             |
| Terminal / hacker / monoespaciado                 | Habla a un público que no es este y sugiere «informática», no «derecho».       |
| Lujo editorial (María/Sang Bleu look)             | Registro equivocado para un instituto público; excluye a la audiencia móvil.   |
| Apple / minimalismo SaaS                          | Sin carácter; exactamente el fallo del intento anterior.                       |
| Periódico clásico con filetes                     | Se queda a medio camino: serio pero sin la escala de la protesta.              |

**El validador conceptual es el «filtro de la dirección del centro»**: cualquier
decisión visual que un jefe de estudios pudiera leer como proselitismo está mal.

### 2.2 Riesgo propio y mitigación

| Riesgo                                                           | Mitigación (implementada)                                                                                                                          |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| El amarillo parece «apuntes de clase» (Fluoro Yellow, rotulador) | Bandas **rectangulares planas**, sin trazo ni transparencia, dimensionadas en `em` y ancladas a la línea base. Una sola banda dominante por vista. |
| Parecer un cartel de protesta partidista                         | Cero rojo fuera de `<48 h`; cero iconografía de puño; cero imperativos. La superficie invertida es del **papel de prensa**, no de la bandera.      |
| Parecer trabajo de clase                                         | Sistema de tokens, numeración oficial, serif de documento, registro de cambios y una página-espécimen de validación.                               |
| Ser genérico (el fallo anterior)                                 | El hero es un cartel tipográfico de estado, no una «hero card»; la jerarquía se construye con reglas, no con tarjetas.                             |

---

## 3. Voz y tono

**Sí:** informar, explicar, describir procedimientos, citar fuentes, dar fechas
verificadas, reconocer incertidumbre («pendiente de confirmar»).

**No (imperativos de captación, prohibidos):**
`uneix-te`, `lluita`, `suma't`, `defensa els teus drets`, `no hi faltis`,
`mobilitza't`, `fes-te sentir`, `la teva veu compta`.

| Contexto       | Correcto                              | Incorrecto           |
| -------------- | ------------------------------------- | -------------------- |
| CTA calendario | «Veure el calendari complet»          | «Uneix-te a la vaga» |
| Estado         | «Convocada»                           | «Preparem la vaga!»  |
| Mapa           | «Punts de concentració»               | «Vine al carrer»     |
| Suscripción    | «Un correu quan hi hagi convocatòria» | «No et perdis res!»  |

**Formatos obligatorios**

- Fechas: `11 de març de 2027` (texto) y `11/03/2027` (tabular). Siempre `tabular-nums`.
- Horas: `08:00` (24 h).
- Miembros: `Nom + inicial del cognom — curs` → `Daniel M. — B1`. Sin fotos, sin redes personales.
- Comunicados: numerados correlativamente `CEFA-2027-001`. **No se editan en silencio**: cada corrección aparece en el registro de cambios.
- La comisión nunca habla en nombre de las organizaciones convocantes: `Convoca: Sindicat d'Estudiants dels Països Catalans`.

---

## 4. Color

Cada color tiene **un papel y un límite**. No hay paleta secundaria decorativa.

| Token                           | Hex                   | Rol                                 | Límite de uso                                                                                         |
| ------------------------------- | --------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `--paper`                       | `#F4F3EE`             | Lienzo base                         | Fondo por defecto de toda la web. Nunca como texto sobre `--mark`.                                    |
| `--paper-sunk`                  | `#E9E8E1`             | Paneles, inputs, filas alternas     | Sólo para separar planos apilados.                                                                    |
| `--ink`                         | `#11110E`             | Texto, reglas, superficie invertida | Superficies invertidas: sección de propósito y hero «en curs».                                        |
| `--ink-soft`                    | `#3A3A34`             | Texto secundario                    | Entradillas, descripciones, etiquetas de dato sin énfasis.                                            |
| `--ink-mute`                    | `#5F5E57`             | Metadatos                           | **Sólo** sobre `--paper` y `--paper-sunk`. Prohibido sobre `--ink` (2,9:1).                           |
| `--mark`                        | `#FFD60A`             | Marcador                            | **Siempre relleno detrás de un dato.** Nunca color de texto, nunca borde decorativo, nunca logo.      |
| `--alert`                       | `#D6281C`             | Urgencia                            | **Sólo** en estado `<48 h` (hero invertido, sello urgent, aviso global). Cero `--alert` fuera de ahí. |
| `--on-alert`                    | `#FFFFFF`             | Texto sobre alerta                  | Único blanco puro del sistema.                                                                        |
| `--print-ink` / `--print-paper` | `#000000` / `#FFFFFF` | Impresión                           | Sólo dentro de `@media print`.                                                                        |

### 4.1 Pares de contraste verificados

`npm run check:tokens` recalcula estos ratios desde `tokens.css` y falla si
alguno baja del mínimo (WCAG 2.2 AA: 4,5 texto normal · 3 texto grande, UI y foco).

| Par                   | Ratio      | Mínimo | Uso                                                                  |
| --------------------- | ---------- | ------ | -------------------------------------------------------------------- |
| ink / paper           | 17,02:1    | 4,5    | Texto principal                                                      |
| ink-soft / paper      | 10,30:1    | 4,5    | Texto secundario                                                     |
| ink-mute / paper      | 5,86:1     | 4,5    | Metadatos                                                            |
| ink-mute / paper-sunk | 5,30:1     | 4,5    | Metadatos en panel                                                   |
| paper / ink           | 17,02:1    | 4,5    | Texto sobre invertido                                                |
| paper-sunk / ink      | 15,40:1    | 4,5    | Texto secundario sobre invertido                                     |
| ink / mark            | 13,40:1    | 4,5    | Texto sobre banda/placa                                              |
| on-alert / alert      | 5,02:1     | 4,5    | Texto del cartel urgente                                             |
| paper / alert         | 4,52:1     | 4,5    | Texto pequeño sobre alerta                                           |
| mark / ink            | 13,40:1    | 3      | Acento sobre invertido                                               |
| alert / paper         | 4,52:1     | 3      | Indicador de error                                                   |
| focus / paper         | 17,02:1    | 3      | Anillo de foco                                                       |
| focus-inverse / ink   | 13,40:1    | 3      | Foco sobre invertido                                                 |
| focus-inverse / alert | 3,56:1     | 3      | Foco sobre urgencia                                                  |
| **ink / alert**       | **3,76:1** | —      | **PROHIBIDO** (el checker falla si alguien lo «arregla» sin revisar) |
| **ink-mute / ink**    | **2,90:1** | —      | **PROHIBIDO** (sobre invertido se usa `--paper-sunk`)                |
| **mark / paper**      | **1,27:1** | —      | **PROHIBIDO** (el marcador nunca es texto sobre papel)               |

**Corrección respecto a la propuesta inicial de tokens:** `--ink-mute` pasa de
`#66655C` (4,77:1 sobre `--paper-sunk`, al límite) a **`#5F5E57`** (5,30:1). El
margen extra evita que cualquier ajuste futuro de `--paper-sunk` rompa el AA.

---

## 5. Tipografía

Dos familias, **autoalojadas** en `/public/fonts` (cero peticiones a Google:
RGPD y rendimiento).

| Familia                 | Ejes                                             | Uso                                       | Verificación                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Archivo Variable**    | `wght 100–900` · `wdth 62–125` (un solo archivo) | Display, titularidad, UI, cifras          | `wdth` y pesos extremos confirmados; `tnum` real (todos los dígitos **440/1000 em** a `wdth 62 / wght 900`); catalán completo en `latin`; `ŀ` (U+0140) presente en `latin-ext` |
| **Newsreader Variable** | `wght 200–800`                                   | Texto largo: comunicados, propósito, chat | `tnum` = true; catalán completo en `latin`; `ŀ` en `latin-ext`                                                                                                                 |

**No hace falta una tercera familia mono**: Archivo tiene `tabular-nums`. Se
descarta añadir una mono para no cargar un tercer archivo por una función que
ya existe (se midió: `.tf` uniforme a 440 unidades).

**Sustituciones descartadas por contrato:** Inter, Roboto, Arial, Open Sans,
Lato, Space Grotesk y system fonts.

### 5.1 Escala (fluida 320 → 1440)

| Token            | Rango           | Uso                                                                   |
| ---------------- | --------------- | --------------------------------------------------------------------- |
| `--step--1`      | 12 → 13 px      | Metadatos, notas, etiquetas de dato                                   |
| `--step-0`       | 17 → 19 px      | Cuerpo de texto y UI                                                  |
| `--step-1`       | 20 → 24 px      | Entradillas, H3                                                       |
| `--step-2`       | 28 → 40 px      | H2 de sección                                                         |
| `--step-3`       | 40 → 64 px      | H1 de página                                                          |
| `--step-4`       | 56 → 112 px     | Titular de cartel                                                     |
| `--step-5`       | 72 → 176 px     | Marcador de sección 01–06                                             |
| Números del hero | 32 → **384 px** | **No** es un paso de escala: se calcula por ancho de contenedor (§ 7) |

**Regla de cifras:** fechas, horas, porcentajes y la cuenta atrás llevan siempre
`font-variant-numeric: tabular-nums` + `font-feature-settings: 'tnum' 1`. Los
números nunca «bailan» al cambiar.

**Regla de etiquetas:** los sellos de estado son el **único** lugar donde se
permiten MAYÚSCULAS de etiqueta. Prohibidos los «eyebrows» en mayúsculas sobre
títulos. Las etiquetas de dato (`Convoca`, `Dates`, `Hora`) van en minúsculas,
peso 700 y `--track-label`.

### 5.2 Fallbacks y CLS

`fonts.css` define `Archivo Fallback` y `Newsreader Fallback` con
`ascent-override`, `descent-override`, `line-gap-override` y `size-adjust`
calculados desde las métricas reales de los woff2:

- Archivo: `ascent 878 / descent 210 / gap 0` (upm 1000) → **87,8 % / 21 % / 0 %**, `size-adjust: 92 %`.
- Newsreader: `ascent 1470 / descent 530 / gap 0` (upm 2000) → **73,5 % / 26,5 % / 0 %**, `size-adjust: 94 %`.

Sólo se **precargan 2 woff2** (los `latin`). `latin-ext` se descarga únicamente
si la página usa `ŀ`.

---

## 6. Espaciado y rejilla

Base 4. La escala no es continua: hay **saltos deliberados**.

| Token           | Valor              | Uso                          |
| --------------- | ------------------ | ---------------------------- |
| `--space-1…4`   | 4 / 8 / 12 / 16 px | Ritmo interno de componentes |
| `--space-6…12`  | 24 / 32 / 48 px    | Separaciones medias          |
| `--space-16…24` | 64 / 96 px         | Aperturas y bloques grandes  |
| `--section-m`   | 112 px             | Listas y contenido           |
| `--section-l`   | 96 → 176 px        | Aperturas de sección         |
| `--section-ink` | 64 → 112 px        | Sección invertida            |

No hay pasos intermedios tipo `--section-xs`: la sección de suscripción se
resuelve con `--space-12` (48 px) y los accesos rápidos con `--space-16`
(64 px). Añadir un token nuevo para un único uso es exactamente el tipo de
deuda que este documento existe para impedir.

**Ritmo vertical deliberado:** la web alterna una sección corta (suscripción) con
una apertura larga, y una sección a sangre invertida (propósito). Si dos bloques
consecutivos usan `--section-m`, **uno de los dos está mal**.

### 6.1 Rejilla

| Rango       | Columnas | Gutter | Margen | Máx.    |
| ----------- | -------- | ------ | ------ | ------- |
| < 768 px    | 4        | 16 px  | 16 px  | fluido  |
| 768–1023 px | 8        | 24 px  | 32 px  | fluido  |
| ≥ 1024 px   | 12       | 24 px  | 48 px  | 1360 px |

**Breakpoints (literales en `@media`): 768 · 1024 · 1440.** El menú móvil sigue
activo hasta 1023 px. El componente `.container` aplica márgenes y ancho máximo;
`.grid` + `GridItem` (`base`/`md`/`lg`) reparten columnas sin CSS a mano.

### 6.2 Reglas y radios

- **Tres grosores y nada más:** `--rule-heavy` 6 px · `--rule` 2 px · `--hairline` 1 px.
- **Radios:** `0` por defecto; `--radius-ui` **2 px** sólo en campos y botones. **Cero píldoras.**
- **Sin sombras, sin degradados, sin glassmorphism.** La profundidad se expresa apilando planos de color y reglas.

---

## 7. El elemento memorable: el hero-cartel de estado

La cuenta atrás **se compone como un cartel tipográfico**, no como un contador:

- Números en Archivo `wdth 62 / wght 900`, alineados a la izquierda, pegados al borde.
- Una **placa de marcador** (bloque plano) imprime la fecha completa bajo el número.
- Escritorio: asimetría 8/4 — cartel a la izquierda, sellos + datos verificados + CTA a la derecha.
- Móvil: cartel a ancho completo, datos apilados; la placa nunca toca el margen del viewport.

**Tamaño del número (técnica, no valor suelto):**

```
--hero-num = clamp(--hero-num-min,
                  ancho_contenedor_cqi / (cifras × 0,44 em),
                  --hero-num-max)      /* 384 px */
```

Se calcula por **ancho de contenedor** (`cqi`), nunca por viewport, para que el
mismo componente funcione embebido a 390 y a 1440. `0,44 em` es el ancho medido
de una cifra tabular a `wdth 62`.

**Máquina de estados** (`src/lib/strike.ts`, función pura y testeable):

| Estado      | Condición                     | Cartel                                                                                                                  |
| ----------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `scheduled` | falta > 48 h                  | Papel, número de tinta, placa amarilla                                                                                  |
| `urgent`    | falta ≤ 48 h                  | **Inversión a `--alert`**, texto blanco, placa blanca, CTA invertido. Activa el aviso global                            |
| `ongoing`   | hoy es día de huelga          | **Inversión a tinta**, número amarillo, placa amarilla                                                                  |
| `pending`   | fecha anunciada sin ratificar | Número **sólo contorno**, placa discontinua + nota explicativa                                                          |
| `finished`  | pasó la fecha                 | Número en `--ink-mute`, placa a contorno fino                                                                           |
| `cancelled` | anulada con fuente            | Número y fecha **tachados en rojo**, placa a contorno                                                                   |
| `none`      | sin convocatoria              | **«0 vagues»** en tinta sólida (tope 16 rem) + placa amarilla «Cap vaga convocada», fecha de última actualización y CTA |

Al salir el hero de pantalla, una **barra de estado compacta** mantiene visible
el estado y los días restantes (pendiente de implementar en la tanda de páginas).

---

## 8. Marcador: reglas de uso

**Qué se marca:** fecha de la convocatoria, hora, lugar de concentración,
número de comunicado, cifra de la cuenta atrás. **Dato, siempre dato.**

**Qué NO se marca nunca:** palabras del titular, nombres de organizaciones,
verbos, logotipos, iconos, bordes decorativos.

**Cuántas:** **una sola banda/placa dominante por vista.** Se admiten bandas
pequeñas adicionales sólo dentro de texto largo cuando el dato es la razón de ser
del párrafo (p. ej. la fecha en un comunicado).

**Formas (dos, y sólo dos):**

| Forma                     | Uso                                           | Implementación                                                                                                                                    |
| ------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Banda** (`.mark-band`)  | Subraya una palabra dentro de texto, 12–24 px | Gradiente lineal duro anclado a la línea base (`--mark-band-rise/sink/desc`), `box-decoration-break: clone`, sangrado lateral `--mark-band-bleed` |
| **Placa** (`.mark-plate`) | Imprime una línea entera a tamaño de titular  | Bloque de color plano con relleno en `em`                                                                                                         |

**Prohibido:** trazos a mano, rotulador, transparencias, mezcla de capas,
`text-shadow`, highlight que cambie el color del texto.

**En superficies invertidas** la banda/placa **no cambia de color por defecto**:
el amarillo sobre tinta da 13,4:1. La única excepción es el cartel urgente, donde
la placa se invierte a blanco con tinta roja (5,02:1) porque blanco sobre
amarillo sería 1,4:1.

---

## 9. Sellos de estado

Se distinguen **sin depender del color** (forma + relleno + borde):

| Estado               | Relleno  | Borde                | Marca           | Extra                 |
| -------------------- | -------- | -------------------- | --------------- | --------------------- |
| CONVOCADA            | tinta    | tinta                | cuadrado        | —                     |
| URGENT               | alerta   | alerta               | cuadrado blanco | texto blanco          |
| EN CURS              | marcador | marcador             | cuadrado tinta  | —                     |
| PENDENT DE CONFIRMAR | —        | **discontinuo 2 px** | cuadrado hueco  | —                     |
| FINALITZADA          | —        | fino `--ink-mute`    | cuadrado        | texto mute            |
| CANCEL·LADA          | —        | fino `--ink-mute`    | **aspa**        | fecha tachada en rojo |

- Son el **único** sitio donde se permiten MAYÚSCULAS.
- Altura mínima de lectura 20 px; no se usan como botones.
- Sobre superficie invertida existe la variante `stamp--on-ink`.

---

## 10. Motion

El movimiento va en **dos capas**. La primera funciona siempre, sin JS. La segunda es un extra
que llega tarde y que nunca puede quitar nada de lo que ya se lee.

**Capa 1 — CSS (siempre).** Foco, cambio de estado de un campo, apertura del menú, superficie
del cartel y la **intro** de cada página: el `h1` sube con máscara, las cifras del cartel se
levantan, el sello y la placa entran (`--dur-intro`). Si se llega desde otra página del sitio,
una **banda** de `--mark` barre la pantalla (`.wipe`, la activa un script en línea en `<head>`
solo con navegación del mismo origen). La dibuja **una sola capa**: si el navegador hace view
transition, sus pseudo-elementos (`.wipe--vt`); si no, el `.curtain` (`.wipe--curtain`). Todo son `@keyframes` con `both`/`backwards`:
sin JS el resultado final es el mismo y el FCP no espera a nada.

**Capa 2 — GSAP (diferida).** `src/lib/anim/loader.ts` la importa después de `load` + tiempo
libre, nunca en `/admin` y nunca con `prefers-reduced-motion: reduce`. Tiene su **propio
presupuesto: 64 KB gzip** (`check-budget.mjs`); el JS inicial sigue en ≤ 20 KB. Núcleo común en
`movimiento.ts` (titulares por líneas, filas en cascada, sellos, placas, rótulo del pie, barra de
lectura, botones magnéticos con `pointer: fine`); coreografía de cada página en `paginas.ts`.

**Contrato de la capa 2 (no se negocia):**

- Solo se preparan elementos **por debajo de la pantalla** al iniciar (`debajo()`). Lo que ya se
  ve no se esconde nunca para volver a enseñarlo.
- Toda animación **termina sola** en su estado final visible (opacidad 1, sin transform, sin
  recorte). Nada de _scrub_ que pueda dejar texto a medio encender si el lector se para.
- **Los números de la cuenta atrás no se animan**: saltan en seco, son un dato. Se puede revelar
  la cifra, nunca «contar» hasta ella. Un _scramble_ termina en la cadena exacta.
- Curvas y duraciones salen de los tokens (`curva()` convierte `--ease-*` en `CustomEase`).
- Nada retrasa una navegación ni bloquea un clic.

**Sonido.** Desactivado por defecto. Se activa con el conmutador de la cabecera (≥ 768 px) o del
pie; la preferencia vive en `localStorage` (`cefa_so`, declarado en la política de cookies).
Sonidos sintetizados con WebAudio, sin archivos. **Nunca suena sin un gesto** del visitante.
El botón de la cabecera sólo existe entre 768 y 1199 px (en 1200+ la navegación llena la fila);
reserva su hueco con `data-sound-pending` para no mover nada al aparecer.

**Intro en vídeo (portada, CADA vez que se carga).** `IntroVideo` ofrece la presentación en un diálogo
que solo existe con JS (`html.intro-pend`); sin JS la portada se lee entera. El vídeo no se
descarga hasta pulsar «Veure» (`preload="none"`), suena porque hay gesto, y al acabar o al
saltar las dos mitades se abren sobre la portada. No se guarda nada en el dispositivo. «Veure només el final» empieza a 4 s del final (`#t=`) para ver solo la transición. Se retira sola a los 6 s si el
módulo no arranca, y no sale con `Save-Data`.

**Suscripción = la llamada principal.** `SubscribeStrip` ya no es una franja corta: es un bloque a
sangre en `--mark` con tinta, título de cartel y botón grande, justo antes del pie en todas las
páginas salvo la propia suscripción. Es la única superficie estática amarilla de gran tamaño y se
justifica porque es lo más importante del sitio; no se extiende a nada más. La intro en vídeo es
crema (`--paper`), como la web, y se abre en dos mitades; el pie ofrece «Tornar a veure la
presentació» (vuelve a la portada con `#intro`). Al acabar el vídeo, sobre tinta, la placa CEFA crece hasta ocupar la
pantalla; **al bajar** (rueda, dedo, teclas o «Baixa per entrar a la web ↓») se encoge y vuelve a
su sitio en la cabecera mientras la portada sube; subir lo deshace. Se construye gigante y se
reduce con `scale` (texto nítido). Con «Ara no», la marca aterriza sola; sin movimiento, cierre
seco.

**El amarillo en movimiento** (banda del cambio de página y barra de lectura) no es un
marcador: no lleva texto ni está detrás de un dato, dura menos de un segundo o es una línea de
4 px. Es la única excepción a § 8 y no se extiende a nada estático.

| Token          | Valor                       | Uso                                             |
| -------------- | --------------------------- | ----------------------------------------------- |
| `--dur-fast`   | 120 ms                      | Hover, foco, cambios de color                   |
| `--dur-base`   | 200 ms                      | Apertura de menú, inversión de estado           |
| `--dur-slow`   | 640 ms                      | Superficie del hero, cortinilla                 |
| `--dur-intro`  | 900 ms                      | Intro CSS de la página (titular, cifras, sello) |
| `--ease-out`   | `cubic-bezier(.22,1,.36,1)` | Entradas y cambios de estado                    |
| `--ease-inout` | `cubic-bezier(.65,0,.35,1)` | Movimiento de paneles, cortinilla               |

**Transición entre páginas:** `@view-transition { navigation: auto }` (CSS, sin JS). La
página saliente se funde en `--dur-fast` y la entrante sube `--space-2` en `--dur-base`.
La cabecera lleva `view-transition-name` propio y no se mueve.

**Filas enlazadas** (acceso rápido, índice de comunicados): al pasar el ratón o con
foco, el fondo pasa a `--paper-sunk` y la flecha avanza `--space-2`. El texto no se mueve.

`prefers-reduced-motion: reduce` pone las duraciones a `0ms` **desde tokens**, no carga GSAP
y no activa la cortinilla, así que ningún componente puede ignorarlo. La cuenta atrás se
actualiza con JS como máximo cada segundo y **no** usa `requestAnimationFrame` continuo.

---

## 11. Iconografía

- **Sólo SVG dibujados en el proyecto**: trazo de **2 px**, `stroke-linecap: butt`,
  `stroke-linejoin: miter`, `fill: none`, caja 24×24. Cero librerías de iconos.
- Iconos permitidos: menú, cerrar, descargar, enlace externo, punto, flecha, reloj, ubicación.
- Siempre `aria-hidden="true"` + texto visible. Un icono nunca es la única etiqueta
  (los `aria-label` en iconos sueltos necesitan un nombre textual estable).
- El cuadrado de 8 px de los sellos es el «icono» mínimo del sistema.

---

## 12. Imágenes

- **Cero fotos de personas** (menores) y **cero stock**.
- Material visual: tipografía, reglas, el propio mapa y la **imagen OG tipográfica**
  (`public/og/ccv-og.svg`, generada desde tokens por `scripts/gen-og.mjs`).
- El mapa (Leaflet + OSM) es el único contenido externo y se carga **bajo demanda**
  (clic explícito), con aviso de privacidad. Nunca como hero.
- Ilustraciones: no se usan. Si algún día hicieran falta, serían SVG de trazo plano
  coherentes con § 11.

---

## 13. Accesibilidad (parte del diseño, no un extra)

- Objetivo **WCAG 2.2 AA**: contraste, foco visible, 44 px de superficie táctil (`--tap`; con ratón, `--tap-fine` 32 px en listas largas de enlaces, por encima de los 24 px de 2.5.8), zoom 200 % sin pérdida.
- El foco es siempre un anillo de **2 px** (`--focus` / `--focus-inverse`), nunca `outline: none`.
- Los errores de formulario se marcan con borde + texto + `role="alert"`; nunca sólo color.
- El menú móvil usa `<dialog>` nativo (`showModal`): foco atrapado y `Esc` gratis.
- La cuenta atrás lleva su valor accesible en un nodo `aria-live="off"` (no interrumpe).
- El chat IA lleva **etiqueta de transparencia permanente** (Reglamento UE 2024/1689, art. 50.1).
- `lang` correcto en `<html>` y en los cambios de idioma; `hreflang` recíproco ca↔es.
- Skip link como primer elemento enfocable.

---

## 14. Anti-patrones (prohibido, sin excepciones)

1. **Degradados** de color (el único «gradiente» permitido es el corte duro de `.mark-band`, que no es un degradado real).
2. **Sombras** (`box-shadow`, `text-shadow`, `drop-shadow`).
3. **Glassmorphism** y cualquier transparencia decorativa.
4. **Radios > 2 px.** Nada de píldoras.
5. **Hero centrado con badge** encima del titular.
6. **Grids de tarjetas idénticas** (el hero, las listas y los comunicados tienen formas distintas).
7. **Eyebrows en mayúsculas** sobre títulos.
8. **Iconos genéricos** de librería o emoji como icono de interfaz.
9. **Stock fotográfico** y fotos de menores.
10. **Colores fuera de tokens** (el checker falla).
11. **Texto en `--mark`** o `--mark` como color de texto.
12. **`--alert` fuera de la urgencia `<48 h`.**
13. **Movimiento que esconde lo que ya se ve**, que necesita JS para enseñar contenido, que «cuenta» un número hasta su valor o que deja texto a medias si el lector se para (§ 10). Y **sonido sin gesto** del visitante.
14. **Imperativos de captación** en el copy.
15. Una segunda banda/placa dominante en la misma vista.

---

## 15. Mantenimiento (protocolo obligatorio)

1. **Antes de escribir cualquier componente con estilo:** leer este archivo y `src/styles/tokens.css`.
2. **Usar sólo tokens.** Si falta un valor: añadirlo primero a `tokens.css`, documentarlo aquí, y luego usarlo.
3. **Nunca hex literales** fuera de `tokens.css` (`npm run check:tokens` falla).
4. **Nunca tamaños de layout a mano** en `.astro`: se declaran en `components.css` o en el token.
5. **Después de corregir un fallo visual:** añadir la regla a § 16 «Correcciones aprendidas».
6. **CI obligatorio:** `npm run check:tokens && npm run check && npm run lint && npm run build`.

**Dónde va cada cosa**

| Necesidad                                | Archivo                            |
| ---------------------------------------- | ---------------------------------- |
| Valor de diseño (color, espacio, tamaño) | `src/styles/tokens.css`            |
| Estilo de un componente reutilizable     | `src/styles/components.css`        |
| Estilo exclusivo de una página           | `<style>` de ese `.astro`          |
| Datos (fechas, comunicados, puntos)      | `src/lib/site.ts`                  |
| Lógica de estado de huelga               | `src/lib/strike.ts`                |
| Textos ca/es                             | `src/i18n/ca.ts`, `src/i18n/es.ts` |

---

## 16. Correcciones aprendidas

> Registro vivo. Cada entrada es un fallo visual real, detectado en captura o en
> revisión, con la regla que evita que se repita. **Este documento empieza vacío
> a propósito**: se llena sólo con fallos que ocurrieron de verdad. Las 28
> entradas actuales salieron de las dos validaciones (sistema y web completa);
> ninguna es hipotética.

| #   | Síntoma                                                                                                                                                 | Causa                                                                                                                                                             | Regla                                                                                                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | La banda del marcador caía por debajo de la línea base en titulares grandes y parecía un subrayado de rotulador                                         | La banda estaba anclada al **borde inferior de la caja**, que incluye el descendente (0,21 em)                                                                    | La banda se ancla a la **línea base** con `--mark-band-rise` / `--mark-band-sink` / `--mark-band-desc`. Nunca a `0 100%`                                                                                                       |
| 2   | El texto se pintaba **detrás** de la banda en el cartel urgente                                                                                         | El fondo de la banda y el texto competían por el mismo contexto de apilado al invertir el relleno                                                                 | La banda pinta el fondo en el elemento externo; el texto va en un `<span class="mark-band__ink">` con `position: relative`. A tamaño de cartel se usa **placa** (`.mark-plate`), no banda                                      |
| 3   | En el hero urgente los botones **desaparecían** (rojo sobre rojo)                                                                                       | `.btn--solid` heredaba tinta sobre superficie `--alert`                                                                                                           | Todo componente sobre `--alert` o `--ink` re-declara color y borde explícitamente (`:global(.btn)` en el hero)                                                                                                                 |
| 4   | El texto «Falten» quedaba pisado por el sangrado de la banda                                                                                            | La etiqueta del dato iba en línea a la izquierda de la placa                                                                                                      | La etiqueta del dato va **encima** de la placa, alineada al mismo borde que el número                                                                                                                                          |
| 5   | El hero en estado _cancel·lada_ mostraba «00» y una fecha sin tachar; el _finalitzada_ tampoco explicaba nada                                           | El tachado se aplicaba a `.hero__date-value`, que ya no existía tras pasar a placa                                                                                | Estado anulado = número tachado **y** placa tachada. Estado finalizado = número mute **y** placa a contorno. La forma debe explicarse sin la palabra                                                                           |
| 6   | El amarillo aparecía como una línea perdida en la parte superior de la página                                                                           | `background-position` del marcador se aplicaba también a enlaces/cabecera de otra página                                                                          | El marcador sólo se aplica a `.mark-band` / `.mark-plate`; nunca como `background` suelto                                                                                                                                      |
| 7   | La etiqueta de estado del cartel («URGENT») iba seguida de la hora en la misma línea y ensuciaba la composición                                         | Se metió un dato operativo dentro del sello                                                                                                                       | El sello va solo. Los datos operativos (hora, día) van en la línea de datos, no pegados al sello                                                                                                                               |
| 8   | El menú móvil partía la numeración en dos líneas («0» sobre «1»)                                                                                        | Columna de rejilla fijada en `2.4ch`, menor que el ancho real del número a `--step-3`                                                                             | Columnas de numeración siempre `auto` + `white-space: nowrap`; el número es el ancla visual del menú                                                                                                                           |
| 9   | Tras cerrar el menú con `Esc`, el botón seguía anunciando `aria-expanded="true"`                                                                        | `Esc` cierra el `<dialog>` de forma nativa y no pasaba por la función `closeMenu()`                                                                               | Todo `<dialog>` sincroniza estado y foco desde el evento `close`, no sólo desde el botón                                                                                                                                       |
| 10  | La banda del marcador **perdía el espacio entre palabras** al envolver alrededor de un dato                                                             | El sangrado lateral se hacía con `padding-inline`, que se come el espacio del nodo de texto                                                                       | El sangrado se hace sólo por la derecha (`padding-inline-end` + `margin-inline-end` negativo). Nunca `padding-inline`                                                                                                          |
| 11  | Seis etiquetas seguían en MAYÚSCULAS aunque § 4 las reserva a los sellos — una tenía hasta el comentario en contra                                      | `text-transform: uppercase` copiado de un sistema anterior                                                                                                        | Guardia automática en `check:tokens`: cualquier `text-transform: uppercase` fuera de `.stamp` falla el build                                                                                                                   |
| 12  | `tokens.css` declaraba `--section-xs` y `--section-s` justo **debajo** del comentario que decía que no existían                                         | El comentario se escribió al borrar los tokens y el código no se tocó                                                                                             | Un token muerto se borra en la misma edición que su comentario. Si el comentario y el código se contradicen, gana el código y el comentario se corrige                                                                         |
| 13  | La imagen OG montaba una tarjeta distinta a la del sistema: versalitas de titular y `Arial Narrow` de reserva                                           | El SVG se escribió a mano con la fuente del sistema, no con la del proyecto                                                                                       | La imagen OG se construye con `Archivo` y la paleta; se rasteriza con `npm run render:og` y `check:og` falla si la paleta cambia sin regenerarla                                                                               |
| 14  | El guardia de la imagen OG **nunca saltaba**: comparaba la paleta consigo misma                                                                         | El prebuild reescribía el archivo de versión antes de que el check lo leyera                                                                                      | La versión la escribe **sólo** quien produce el artefacto. Un guardia que comparte escritor con su fuente de verdad no verifica nada                                                                                           |
| 15  | El cartel anunciaba **«0 dies»** a menos de 24 h del inicio (justo en el estado urgente)                                                                | `countdownParts().days` cuenta días **completos**: a 20 h vale 0 y la cifra grande no tenía unidad alternativa                                                    | Bajo 24 h la cifra son **horas** y la unidad cambia con ella (`countdownFigure`, testeado). El número y la etiqueta salen de la misma función: no pueden desincronizarse                                                       |
| 16  | Con el estado simulado del preview, el número decía «0» y el texto accesible «93 dies»; en producción el texto se corregía solo al minuto y la cifra no | La isla del contador usaba `Date.now()` del visitante; el HTML se generó en el servidor con otro «ahora»                                                          | El servidor emite `data-rendered-at`; la isla calcula un desfase (>1 min) y cuenta desde la referencia del servidor. SSR y cliente comparten instante                                                                          |
| 17  | A 1024 px la página tenía **scroll horizontal de 250 px**                                                                                               | `.hero__poster` era una columna `auto` que crecía con el número (fuente de 384 px) y `padding-inline-end: 3.2em` resolvía contra esos 384 px = 1.228 px de aire   | La columna del cartel es `minmax(0, …)`; el aire de la unidad se reserva en la misma unidad que su tamaño (nunca `em` del número en un `padding`). Todo `em` de un contenedor con `font-size` de cartel es una trampa          |
| 18  | La palabra «dies» flotaba a 100 px de las cifras, y con otro viewport se solapaba con el «3»                                                            | La unidad se colocaba con `absolute` + `calc(font-size × cifras × avance)`: una estimación del ancho del texto, que deja de ser cierta cuando el `clamp()` satura | La unidad es un **ítem más del flex** del número (`align-items: flex-end`). Para que la cifra no ocupe la línea entera, `.hero__digits` es `inline-block`. Cero aritmética de anchos                                           |
| 19  | La fecha del registro de cambios se **solapaba** con la nota, en escritorio                                                                             | Columna fija de `8rem` (128 px) para un texto de 144 px («8 de desembre del 2026»)                                                                                | Columnas de texto variable: `max-content` (o `1fr`), nunca anchos fijos en `rem`. Un ancho fijo es una fecha en otro idioma esperando a romper                                                                                 |
| 20  | El sello de estado se imprimía como una **mancha negra** con texto blanco ilegible                                                                      | Los rellenos de estado (tinta/alerta/marcador) son color de pantalla; en papel se emborronan                                                                      | `@media print` anula los rellenos de `.stamp` y deja contorno + texto en `--print-ink`. El estado se comunica por la FORMA y la palabra, no por el fondo                                                                       |
| 21  | El menú móvil **no era de pantalla completa**: medía 618 px en una ventana de 900 y asomaba el backdrop negro                                           | La hoja del navegador da a `<dialog>` `height: fit-content` y `margin: auto`; `inset: 0` no las anula                                                             | `<dialog>` a pantalla completa fija `block-size: 100dvh` + `margin: 0` explícitos. `inset` solo no basta                                                                                                                       |
| 22  | Con el menú abierto, el foco se perdía en `BODY` entre el último enlace y el primero                                                                    | El `Tab` del último elemento se iba al documento antes de envolver; `<dialog>` no cierra el ciclo en Chromium                                                     | Trampa de foco explícita en `keydown` (primero ⇄ último) además del `showModal()`. Se comprueba tabulando 12 veces                                                                                                             |
| 23  | La cabecera se comprimía: la marca a 0 px y los seis enlaces desbordando entre 1024 y 1200                                                              | Punto de corte de la navegación en 1024 sin contar marca completa + sello + conmutador; contenedor limitado a `--grid-max`                                        | La navegación numerada entra en **1200**; la cabecera usa todo el ancho disponible; por debajo, menú de pantalla completa (mejor que una barra de dos líneas)                                                                  |
| 24  | El último comunicado partía su referencia en tres líneas: «CEFA- » / «2027- » / «003»                                                                   | `--step-5` en una columna de 20rem y el guion es un punto de salto válido                                                                                         | La referencia oficial es **un dato indivisible**: `white-space: nowrap` y tamaño derivado de la **columna** (`cqi` con `container-type: inline-size` en el hueco del número, no en la ventana)                                 |
| 25  | El sitemap declaraba `/es/calendari/` (no existe) y la canonical de cada comunicado apuntaba al índice de la sección                                    | El sitemap construía las alternates por convención (`/ca` + resto) y `PageLayout` derivaba la ruta del `routeKey`, no del documento                               | El sitemap se genera leyendo el **HTML real** (canonical + `rel=alternate`) y falla si falta una alternate o no existe en `dist/`. Las páginas de detalle pasan `path` y `altPath` explícitos                                  |
| 26  | Todas las `canonical` llevaban **doble barra**: `https://…//ca/calendari/`                                                                              | `Astro.site` ya termina en `/` y el código concatenaba otra                                                                                                       | Las URLs absolutas se construyen con `new URL(ruta, Astro.site)`, nunca con plantillas de texto                                                                                                                                |
| 27  | El filtro del calendario (`?f=passades`) enseñaba **siempre lo mismo**                                                                                  | Un sitio estático se genera una vez: `Astro.url.searchParams` vale vacío en el build                                                                              | Filtro sin servidor: dos secciones reales (`#properes`, `#passades`) + anclas; JS sólo realza (oculta la otra). Sin JS se ven las dos, que es más útil que ver una vacía                                                       |
| 28  | El aviso de urgencia decía «Urgent» y el cartel «Falten» dos veces a 30 px de distancia                                                                 | La etiqueta de la placa y el prefijo del contador usaban la misma clave (`countdownLabelShort`)                                                                   | La placa lleva **sólo la fecha**. La palabra «falten» la dice el número; repetirla es ruido, no énfasis                                                                                                                        |
| 29  | La hoja del último comunicado terminaba en «— [object Object]»                                                                                          | La nota de cambio es bilingüe (`{ca, es}`) y se pintaba el objeto entero                                                                                          | Todo campo bilingüe se lee con `[locale]`. Guardia: `texto-renderizado.test.ts` falla si alguna página contiene `[object Object]` o `undefined`                                                                                |
| 30  | «Actualitzat el2026-12-07» en el pie de todas las páginas y «2convocatòries» en el calendario                                                           | JSX se come el salto de línea entre un texto y una expresión `{…}`; además la fecha iba en ISO                                                                    | Entre texto y expresión en líneas distintas, `{' '}` explícito. Fechas de lectura con `formatDate` (texto), nunca ISO. Guardia en el mismo test                                                                                |
| 31  | El aviso de «Dades d'exemple» llevaba barra **roja** en calendario y comunicados, y otra forma distinta en inicio                                       | Cada página copió su propio `.example-note` scoped con `--alert`                                                                                                  | Un solo `.example-note` en `components.css`: contorno **discontinuo** (= no confirmado, como PENDENT). `--alert` sigue reservado a urgencia < 48 h                                                                             |
| 32  | Los enlaces del pie parecían una escalera en escritorio (48 px entre líneas)                                                                            | `min-height: --tap` (44 px) aplicado también con ratón                                                                                                            | Con `(pointer: fine)`, listas largas de enlaces usan `--tap-fine` (32 px ≥ 24 px de WCAG 2.5.8). En táctil sigue `--tap`                                                                                                       |
| 33  | Contacte y Subscripció decían «és una demostració: no envia res» con los formularios **ya conectados** a `/api/contact` y `/api/subscribe`              | El aviso del prototipo sobrevivió a la conexión real                                                                                                              | Un aviso de estado se borra en el mismo cambio que lo deja de hacer verdad. Si depende de la configuración, lo decide el servidor, no un texto fijo                                                                            |
| 34  | El pie terminaba en una lista de enlaces, sin cierre                                                                                                    | Faltaba la última línea del cartel                                                                                                                                | Rótulo `CEFA` a sangre (`50cqi` del pie, `--ink-soft` sobre `--ink`, `aria-hidden`). Decorativo: la marca legible sigue arriba                                                                                                 |
| 35  | En producción el script en línea de la página 404 (y el nuevo de la cortinilla) **no se ejecutaban**                                                    | El generador de la CSP solo hasheaba `<script type="module">`; los scripts clásicos en línea quedaban fuera de `script-src`                                       | `csp-hashes.mjs` hashea **todo** script en línea ejecutable (sin `src`, tipo vacío, `module` o `text/javascript`). El test de la CSP detecta los scripts por su cuenta, con otra expresión: no comparte la lógica que verifica |
| 36  | El cambio de página mostraba un **fundido amarillo turbio** con la cabecera por encima                                                                  | La cortinilla y la view transition animaban a la vez                                                                                                              | El paso entre páginas lo dibuja **una sola capa**: con view transition, la banda son sus pseudo-elementos; sin ella, `.curtain`                                                                                                |
| 37  | Con movimiento reducido el cambio de página seguía durando 0,25 s                                                                                       | Duración por defecto del navegador, no de tokens                                                                                                                  | Bajo `reduce`, `@view-transition { navigation: none }`. Ninguna duración puede salir de fuera de los tokens                                                                                                                    |
| 38  | La frase del propósito quedaba al **18 %** de opacidad (≈ 1,6:1) si el lector se paraba a mitad                                                         | Revelado ligado al scroll (_scrub_)                                                                                                                               | El texto que hay que leer nunca depende de la posición del scroll: entradas de una vez y por tiempo                                                                                                                            |
| 39  | El botón de sonido desbordaba la cabecera a 1366 px y empujaba la navegación al aparecer                                                                | Un control que carga tarde sin hueco reservado, en una fila ya llena                                                                                              | Lo que aparece con JS reserva su hueco (`data-sound-pending`) y no entra en la cabecera de 1200 px en adelante                                                                                                                 |
| 40  | Filas ocultas con `visibility` sacaban sus enlaces del Tab e imprimían en blanco; una fila al 97 % de la ventana se escondía al cargar                  | `visibility: hidden` y umbral «debajo» al 95 %                                                                                                                    | Ocultar sólo con opacidad; completar en `focusin` y `beforeprint`; «debajo» es `top >= innerHeight`, entero fuera                                                                                                              |
| 41  | Las páginas legales pintaban `/* DESCRIPCIÓN PARA BUSCADORES… */` encima de la cabecera y todo el `<head>` acababa en `<body>`                          | Un comentario JS quedó fuera del frontmatter de Astro, en la plantilla                                                                                            | Los comentarios de código viven en el frontmatter. Guardia en `texto-renderizado.test.ts`: nada precede a `<!DOCTYPE>` y ningún `/*` llega al texto                                                                            |
| 42  | «dies» flotaba por debajo del número, pequeño y despegado                                                                                               | La unidad se alineaba con el borde de la caja de la cifra (`flex-end`), que lleva aire de interlínea debajo del glifo                                             | La unidad se alinea con la **línea base** de la cifra (`align-items: last baseline`), sin relleno inferior, y es un poco mayor                                                                                                 |
| 43  | La pantalla de presentación salía cortada en todos los móviles (500 px de ancho en 360)                                                                 | Columna `auto` de la rejilla: crecía con el contenido, y el título en `--step-5` no cabía                                                                         | Columna `minmax(0, 1fr)`; en móvil el título usa `--step-3`                                                                                                                                                                    |
| 44  | En catalán, el botón de menú se salía de la pantalla por debajo de 375 px                                                                               | «SENSE CONVOCATÒRIA» es más largo que en castellano y el sello no podía partirse                                                                                  | Por debajo de 340 px de contenedor el sello compacto va en dos líneas. Medir siempre las cabeceras en los dos idiomas                                                                                                          |
| 45  | El aviso de cookies tapaba un tercio de la pantalla del móvil                                                                                           | Los dos botones, demasiado anchos para ir juntos, se apilaban                                                                                                     | Por debajo de 768 px van en dos columnas iguales a `--step--1`. Aceptar y rechazar siguen pesando lo mismo                                                                                                                     |
| 46  | «Cap vaga convocada», el dato principal de la portada, salía a 20 px en móvil                                                                           | El mínimo del `clamp` era `--step-1`, tamaño de texto corriente                                                                                                   | El titular de un estado vacío no baja de `--step-2`                                                                                                                                                                            |
| 47  | En el panel, cada página dejaba ~3000 px en blanco y en móvil el menú se imprimía encima del contenido                                                  | El menú ocupaba «99 filas» con separación entre ellas, y en móvil seguía ocupándolas en una sola columna                                                          | `row-gap: 0`; en móvil el menú va en `grid-row: auto` y después del contenido. Capturar el panel **con sesión** en 390 px antes de darlo por bueno                                                                             |
| 48  | En el móvil los botones de las tablas del panel quedaban fuera de la pantalla                                                                           | Scroll lateral sin ninguna pista                                                                                                                                  | `.adm-table--stack`: por debajo de 640 px cada fila es una ficha con sus rótulos                                                                                                                                               |
| 49  | En las subpáginas del panel los mensajes de «bien» y «error» se leían como un párrafo más                                                               | `.adm-msg` solo tenía estilo dentro de la portada (`<style>` con ámbito)                                                                                          | Lo que usan varias páginas del panel va en el estilo global de `PanelPagina.astro`                                                                                                                                             |
| 50  | En Gmail móvil en modo oscuro, la cabecera amarilla de los correos salía con el texto en blanco                                                         | Gmail invierte el texto oscuro aunque esté sobre un color que no toca                                                                                             | En correo, nunca texto oscuro sobre fondo de color: cabecera y botón en `--ink` con `--mark`                                                                                                                                   |
| 51  | En «Vagues detectades» la dirección salía pegada a la palabra anterior («mira93…»)                                                                      | Astro quita el salto de línea entre un texto y una expresión `{…}`                                                                                                | Si una expresión va detrás de texto en otra línea, escribir `{' '}`                                                                                                                                                            |
| 52  | La ficha de la vaga que se aprueba se enseñaba como el archivo en crudo                                                                                 | Se pintaba el frontmatter tal cual                                                                                                                                | A quien aprueba se le enseña en frases (`resumenVaga`), nunca el código                                                                                                                                                        |
