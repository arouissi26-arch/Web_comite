# ENTREGA · Dirección de arte y sistema de diseño — CCV

> Documento de entrega de la tanda 1. Los siete apartados van en el orden
> pedido. **No se ha construido ninguna página final**: todo lo que hay es
> sistema, componentes y una página-espécimen interna para validarlo.

---

## 1 · Análisis

**Contexto.** La CCV es información, no militancia: seis estudiantes que
traducen una convocatoria ajena. El público real llega por WhatsApp e
Instagram, de pie, en un móvil de 390 px y con 4 segundos de paciencia. El
riesgo no es verse aburrido: es **parecer parte del conflicto**. Un cartel de
protesta grita; un comunicado oficial informa. La tensión entre esos dos
registros es todo el proyecto.

**Riesgos.** (1) El amarillo resbala hacia «apuntes de clase» y hacia el
lenguaje de la protesta gráfica. (2) El rojo de urgencia puede leerse como
alarma política. (3) Sin fotos, todo el peso cae en la tipografía: si la
tipografía es genérica, no hay diseño. (4) Contenido que cambia (fechas,
estados) exige no romper el layout al cambiar.

**Veredicto: la propuesta se sostiene, con una corrección.** «El comunicat
subratllat» funciona porque el subrayado es el gesto de alguien que **señala
un dato en un documento**, no el de alguien que lo grita en la calle. Pero
tal como se planteó, el hero-cartel competía con el marcador: dos elementos
gritando a la vez. Se resuelve con la regla de **una sola banda dominante por
vista** y con la **placa** (bloque de tinta) sustituyendo a la banda fina en
tamaño cartel. El marcador deja de ser textura y pasa a ser señalización.

**Preset más cercano:** el «editorial suizo de documento público» (Bauhaus
tardía + prensa oficial). Hay que **alejarse** por tres motivos: el suizo
canónico usa la retícula como decoración visible; aquí la retícula no se
enseña, sólo ordena. El suizo también ama el blanco frío; aquí el papel es
cálido porque el documento es de barrio, no de museo. Y el suizo no tiene
estados: aquí la web **cambia de forma** según lo que pasa, que es la razón de
ser de la comisión.

**Lo rechazado:** neobrutalismo (bordes duros como personalidad), rojo+negro
cliché (lee como pancarta política), Inter/Roboto/Space Grotesk (genéricas o
de moda), fotos de menores (prohibidas y además innecesarias), sombras y
degradados (el papel no proyecta sombra).

---

## 2 · Wireframes

Están en **`docs/WIREFRAMES.md`**, con nueve pantallas medidas:

| #   | Pantalla                                    | Ancho      |
| --- | ------------------------------------------- | ---------- |
| 1   | Home, hero PROGRAMADA                       | 390        |
| 2   | Home, hero URGENT < 48 h (invertido a rojo) | 390        |
| 3   | Home, hero PROGRAMADA (asimetría 8/4)       | 1440       |
| 4   | Calendario de huelgas                       | 390        |
| 5   | Detalle de comunicado (con registro)        | 1440       |
| 6   | Mapa de puntos de concentración             | 390        |
| 7   | Xat con IA (etiqueta permanente)            | 390        |
| 8   | Menú móvil abierto                          | 390        |
| 9   | Tabla resumen de medidas                    | 390 / 1440 |

Las medidas del wireframe no son inventadas: salen de `getBoundingClientRect()`
en Chromium (hero 679 px @390 / 616 px @1440; escenario de 6 estados 1036 px
@390 / 826 px @1440; número 384 px de tope y 230 px a 390 con dos cifras).
Hubo una versión anterior de este documento con cifras de memoria que no
coincidían; se sustituyeron por las medidas.

---

## 3 · Sistema confirmado

### 3.1 Tipografía

| Rol         | Familia                   | Ejes                           | Uso                            |
| ----------- | ------------------------- | ------------------------------ | ------------------------------ |
| Display/UI  | **Archivo** (variable)    | `wght` 600–900 · `wdth` 62–100 | Titulares, números, sellos, UI |
| Texto largo | **Newsreader** (variable) | `wght` 400–600                 | Cuerpo de comunicados y prosa  |

- **Autoalojadas** e **instanciadas** con fontTools (`scripts/fonts/subset.py`):
  Archivo latin 44,6 KB + latin-ext 41,9 KB; Newsreader 38,5 + 23,7 KB.
- **Verificado antes de fijar**: `tnum` real en Archivo (440/1000 a wdth 62 /
  wght 900, avance medio 0,46 em), cobertura ca/es completa, `ŀ` en latin-ext,
  punt volat `·` correcto. No hizo falta mono como tercera familia.
- **Solo 2 woff2 precargados** (latin de cada familia); `font-display: swap`.
- Fallbacks `Archivo Fallback` / `Newsreader Fallback` con `size-adjust`,
  `ascent-override`, `descent-override` y `line-gap-override` calculados desde
  las métricas reales → **CLS 0,0000 medido** a 390 y 1440.
- `font-weight: 600 900` / `400 600` declarados para que el navegador **no
  sintetice** pesos fuera del rango instanciado.

### 3.2 Paleta (10 hex canónicos)

| Token           | Hex       | Rol                                    | Par de contraste verificado      |
| --------------- | --------- | -------------------------------------- | -------------------------------- |
| `--paper`       | `#F4F3EE` | Lienzo. Papel prensa cálido, no blanco | ink 17,02 · mute 5,86            |
| `--paper-sunk`  | `#E9E8E1` | Paneles, inputs, filas hundidas        | mute 5,30 · paper-sunk/ink 15,40 |
| `--ink`         | `#11110E` | Texto, reglas, superficie invertida    | sobre paper 17,02                |
| `--ink-soft`    | `#3A3A34` | Entradillas y secundario               | 10,30 sobre paper                |
| `--ink-mute`    | `#5F5E57` | Metadatos                              | **5,86** sobre paper (AA)        |
| `--mark`        | `#FFD60A` | **Solo relleno** tras el dato clave    | ink encima 13,40                 |
| `--alert`       | `#D6281C` | **Solo** urgencia < 48 h               | blanco encima **5,02**           |
| `--on-alert`    | `#FFFFFF` | Único uso de blanco puro               | 5,02 sobre alert                 |
| `--print-ink`   | `#000000` | Impresión: PDF del comunicado          | 21,00 sobre print-paper          |
| `--print-paper` | `#FFFFFF` | Impresión                              | —                                |

**Prohibidos por contrato** (el checker falla si empiezan a pasar):
`--ink` sobre `--alert` (3,76), `--mark` sobre `--paper` (1,27),
`--ink-mute` sobre `--ink` (2,90).

Tinta sobre `--alert` **no pasa** — exactamente como avisaste. El hero urgente
invierte a fondo `--alert` con texto blanco. El par `--focus-inverse` sobre
`--alert` da 3,56:1 y solo se usa como anillo de foco (≥3:1, permitido).

### 3.3 Escala, rejilla, reglas, motion

- Escala fluida `--step--1 … --step-5`. Los números del hero **no** son un paso
  de escala: se calculan por ancho de contenedor (`--hero-num`).
- Rejilla **4 / 8 / 12** col; gutter **16 / 24 / 24**; margen **16 / 32 / 48**;
  máx **1360**; breakpoints **768 / 1024 / 1440**.
- Reglas **6 / 2 / 1 px**; radios **2 / 0**; cero sombras, cero degradados.
- Motion **120 / 200 / 640 ms**; `prefers-reduced-motion` respetado.
- `--tap: 44px` en todo lo interactivo.

---

## 4 · DESIGN.md

Contrato permanente en la raíz, 16 secciones. Incluye:

- Concepto y voz (informa, no capta; prohibido «uneix-te», «lluita»).
- Tokens por rol, escala, espaciado, rejilla.
- **Reglas del marcador**: una sola banda dominante por vista; nunca texto
  sobre `--mark`; a tamaño cartel se usa placa.
- Sellos: seis estados distinguibles **sin color**.
- Iconografía: solo SVG de trazo 2 px.
- **Anti-patrones** (12 entradas).
- **§16 «Correcciones aprendidas»**: 14 entradas, todas fallos reales de esta
  validación. No está vacía porque los fallos existieron.

---

## 5 · Archivos base

```
src/styles/     tokens.css · reset.css · base.css · fonts.css · components.css
src/layouts/    BaseLayout.astro
src/components/ Container · Grid · ui/(Button, Rule, MarkBand, StatusStamp,
                Field, Input) · typography/(Heading, Text) · site/SiteHeader
                hero/(HeroCartell, HeroStatesDemo)
src/i18n/       ca.ts · es.ts · index.ts
src/lib/        strike.ts · states.ts · site.ts · server/palette.ts
scripts/        check-tokens.mjs · prepare-contrast.mjs · check-og.mjs
                render-og.mjs · lib/og-svg.mjs · sitemap.mjs
                check-budget.mjs · fonts/subset.py
```

- **`check:tokens`** verifica: hex fuera de `tokens.css`, pares de contraste AA,
  pares prohibidos que no deben pasar, tokens referenciados sin definir, y
  (nuevo) **mayúsculas fuera de `.stamp`**.
- Enganchado al CI: `check:tokens → astro check → lint → build`.
- `AGENTS.md` con las 7 reglas para mantenimiento por estudiantes con IA.

---

## 6 · Página espécimen

`/ca/_sistema` — `noindex`, fuera de sitemap y fuera del presupuesto de CSS
(es una página de validación, no producto). Contiene:

- Escala real con **«l·l»** y punt volat, más comparativa tabular/proporcional.
- Paleta con **ratios medidos** generados desde `tokens.css`
  (`prepare-contrast.mjs` → `contrast.generated.json`). La tabla no se escribe
  a mano: si un color cambia, la tabla cambia.
- Los 6 sellos, botones y campos con foco y hover.
- MarkBand dentro de texto, a tamaño de titular (placa) y sobre invertido.
- **Hero-cartel en sus 6 estados, interactivo**, con altura estable.

---

## 7 · Capturas — qué verifiqué de verdad

| Comprobación                             | Resultado                                        |
| ---------------------------------------- | ------------------------------------------------ |
| Escenario del hero, 6 estados (390/1440) | **1036 px / 826 px**, idénticos en los 6 → CLS 0 |
| 3 cifras a 320 px                        | 126 px de tipo, sin scroll horizontal ✓          |
| Hero (alto real)                         | 679 px @390 · 616 px @1440                       |
| CLS de página (390 / 1440)               | **0,0000 / 0,0000**                              |
| LCP local                                | 344 ms / 128 ms                                  |
| Menú móvil: `Esc` cierra y devuelve foco | `aria-expanded` pasa a `false` ✓                 |
| Header sticky a 3000 px de scroll        | `top: 0`, visible ✓                              |
| Tipografía instanciada vs original       | idéntica en el espécimen ✓                       |
| Imagen OG                                | 1200×630, 31,7 KB, tipografía real ✓             |

**Fallos reales encontrados y corregidos en esta pasada** (están en §16):

1. El menú móvil partía «01» en dos líneas.
2. `Esc` dejaba `aria-expanded="true"`.
3. La banda perdía el espacio entre palabras (era `padding-inline`).
4. Seis etiquetas seguían en MAYÚSCULAS contra el propio §4; una tenía el
   comentario diciendo lo contrario justo encima.
5. `tokens.css` declaraba tokens que un comentario juraba haber borrado.
6. La imagen OG usaba `Arial Narrow` y versalitas.
7. El guardia de la imagen OG **nunca saltaba**: comparaba la paleta consigo
   misma.

**Lo que no puedo afirmar:** no he probado en Safari ni en un móvil físico. Las
capturas son Chromium headless en este entorno.

---

## Lo genérico y lo cambiado (crítica)

**Lo genérico que queda:** la estructura del home (hero → propósito → accesos
→ comunicados → suscripción) es la de cualquier web institucional. Es
deliberado: el público llega a buscar una fecha, no a admirar una navegación.
La personalidad está en el cartel y en el documento, no en el recorrido.

**Lo que cambié respecto a lo que propusiste:** el hero-cartel era el elemento
memorable y el marcador era el gesto. Al principio competían. La regla de «una
banda dominante» y la placa en tamaño cartel los separa: **el número es el
cartel, el marcador es el dato**. También bajé los titulares a caja natural:
las mayúsculas quedan solo en los sellos, que es donde significan algo (un
sello se estampa, un titular no).
