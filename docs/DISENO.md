# docs/DISENO.md — análisis, wireframes y registro de construcción

Documento de trabajo de la tanda 1 (dirección artística + sistema).
El contrato permanente es `DESIGN.md`; aquí queda el razonamiento y la
evidencia visual.

---

## 1. Análisis (≤250 palabras)

**Uso real.** Se llega desde un enlace pegado en WhatsApp, con una mano,
móvil a plena luz, y se decide en unos segundos si la huelga existe y si
me afecta. El dato que se busca es fecha, y el estado. La web se lee como
una vista previa de mensaje: título, una cifra, una fecha. Secundariamente,
familias y profesorado leen en escritorio y necesitan rigor y procedencia.

**Riesgos.** (a) Parecer trabajo de clase: tipografía por defecto, tarjetas
iguales, márgenes tímidos. (b) Parecer partidista: rojo/negro, imperativos,
estética de manifiesto. Ambos destruyen la función de enlace, que exige
credibilidad y neutralidad.

**Veredicto sobre el punto de partida: mantener, con dos correcciones.**
Se mantiene «el comunicat subratllat» y el hero-cartel: es el único
dispositivo que resuelve a la vez la urgencia (escala) y el rigor
(documento). Corrección 1: el estado *en curs* invierte el cartel **a
tinta, no a amarillo**; con fondo `--mark` el amarillo deja de ser acento y
el marcador pierde su función. Corrección 2: la cifra gigante **solo existe
si hay cuenta atrás**; en pendiente, finalizada o cancelada se retira y la
fecha va sin marcador (tachada si está cancelada): no se subraya lo que ya
no ocurre ni lo que no está confirmado.

**Preset más cercano:** cartel de protesta rojo/negro. Nos alejamos porque
quema el rojo (reservado a <48 h) y su repertorio —inclinación, textura,
grito— impide leerse como documento verificable.

---

## 2. Wireframes

Convenciones: `[ ]` bloque, `█` superficie invertida, `▓` banda de
marcador, `─` regla, `·` margen. Móvil = 390 px (4 col, margen 16).
Escritorio = 1440 px (12 col, margen 48, máx. 1360).

### 2.1 Home móvil 390 — estado PROGRAMADA

```
·16──────────────────────────────374·
 ────── 6px ──────
 CCV            01 02 03 04 05 06  ☰
 ────── 2px ──────
 [CONVOCADA]                        sello 44px alto
 Falten 11 dies per a la vaga       step-1, 2 líneas
 convocada pel Sindicat…
 11 dies                            step-6 ≈211px, wdfl 62/900
▓▓▓17 de desembre de 2026▓▓▓▓▓▓▓▓▓▓  banda A SANGRE, 48px alto
 Data ·Hora·Lloc (dl)               step--1 etiquetas
 Veure el comunicat 03              botón full-width 44px
·
 ────── 6px ──────  (sección 01 · Calendari)
 01  Calendari de vagues            h-2
 ─────────────────────────────
 17 DES   Vaga general   [CONVOCADA]
 12 DES   Assemblea      [PENDENT]
 ────── (lista, no tarjetas: filas separadas por hairline)
```
Ritmo: hero `--section-s`, lista `--section-m`. El hero ocupa ~90 vh:
por debajo del pliegue no hay nada urgente que perder.

### 2.2 Home móvil 390 — estado URGENT (<48 h)

```
█▓▓▓▓▓▓ AVÍS: VAGA EN MENYS DE 48 H ▓▓▓▓▓▓█  banner global, --alert
·                                      ·
 CCV                             ☰
 ████████████████████████████████████  superficie --alert
 [URGENT · <48H]  blanco              sello invertido
 La vaga comença en menys de 48 h.    blanco
 31 h                                 step-6 blanco
 ████17 de desembre de 2026██████████  banda BLANCA, texto --alert
 Hora · Lloc                          metadatos blancos
 Veure el comunicat 03                botón blanco/rojo
 ████████████████████████████████████
```
Cambios respecto a PROGRAMADA: superficie `--alert`, banda blanca (único
caso), texto `--on-alert`. Nada más cambia: el layout no se recompone para
no desorientar. El banner global se añade por encima del header y empuja el
contenido; no es fijo ni tapa.

### 2.3 Escritorio 1440 — hero asimétrico

```
·48────────────────────────────── 1344 ────────────────────48·
──────────────────── 6px ────────────────────────────────────
 CCV         01 Calendari 02 Comunicats …            CA | ES
──────────────────── 2px ────────────────────────────────────
┌ cols 1-7 ───────────────────────┐ ┌ cols 9-12 ─────────────┐
│ [CONVOCADA]                     │ │ Hora  8:00 h           │
│ Falten 11 dies per a la vaga    │ │ Concentració           │
│ convocada pel Sindicat…         │ │ Pati del centre        │
│                                 │ │ [Veure el comunicat 03]│
│ 11 dies  ← 376px wdth62/900     │ │                        │
└─────────────────────────────────┘ └────────────────────────┘
▓▓▓▓ 17 de desembre de 2026 ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ A SANGRE
```
La banda ocupa la fila completa y el dato se alinea al margen de rejilla:
cruza por debajo de los dígitos y **nunca** pasa por debajo del CTA (el
dato y la acción no compiten). Altura del hero ≈ 620 px.

### 2.4 Calendario (escritorio)

```
 02  Calendari de vagues                       ← numeración 01–06
 ────── 6px ──────
 DES  17 · dijous   Vaga general         [CONVOCADA]   → detall
 DES  12 · dissabte Assemblea oberta     [PENDENT]
 NOV  28 · divendres Vaga de transport   [FINALITZADA]
 ────── hairline entre filas, no tarjetas ──────
```
Cronológico descendente, agrupado por mes. El estado va en la columna
derecha alineada; en móvil, debajo del título. Filas, no tarjetas: la
densidad es información.

### 2.5 Detalle de comunicado

```
 Comunicat 03 / 2026            ← numeración oficial + año
 ────── 6px ──────
 Vaga general del 17 de desembre
 Publicat 02.12.2026 · Actualitzat 05.12.2026   (meta)
 ────── 2px ──────
 Texto en Newsreader, --measure 62ch, a 1 columna
 ▓ 8:00 h ▓ en línea, solo el dato
 ──────
 Registre de canvis
 05.12 · s'afegeix l'hora de concentració
 03.12 · correcció del nom de l'entitat convocant
 [Descarrega el PDF]  ← print CSS, sin backend
```

### 2.6 Mapa

```
 Punts de concentració
 ┌───────────────────────────────┐
 │  mapa OSM (Leaflet, sin clave)│  60 vh, bordes 2px tinta, sin radio
 │        ●   ●                  │
 └───────────────────────────────┘
 · 1 · Pati del centre · 8:00 h   lista sincronizada con el mapa
 · 2 · Pl. Sant Jaume · 9:30 h
```

### 2.7 Chat

```
 Xat informatiu
 ███ Etiqueta permanent: respon un sistema automàtic ███  (art. 50.1)
 [pregunta de l'usuari]                    burbuja tinta, radio 2px
 [resposta]                                burbuja paper-sunk
 [camp d'entrada.................] [Envia]
```

### 2.8 Menú móvil abierto

```
 ████████████████████████████████████  panel tinta a pantalla completa
 █ CCV                        ✕     █
 █ ────── 2px papel ──────           █
 █ 01  Inici                         █  56px de alto por fila
 █ 02  Calendari                     █  (mín. 44px táctil)
 █ 03  Comunicats                    █
 █ 04  Mapa                          █
 █ 05  Xat                           █
 █ 06  Contacte                      █
 █ ──────                            █
 █ CA | ES                           █
 ████████████████████████████████████
```

---

## 3. Sistema (resumen operativo)

Todo en `tokens.css` y con el porqué en `DESIGN.md`. Nada de valores
sueltos. Puntos verificados:

- Fuentes: 2 familias, 6 woff2 (latin + latin-ext × Archivo, Newsreader
  normal e itálica). Precarga de 2. `tnum` presente ⇒ sin tercera mono.
- Contraste: 16 pares declarados y verificados por script; 2 pares
  prohibidos comprobados como tales.
- Rejilla 4/8/12, gutter 16/24/24, margen 16/32/48, máx. 1360.
- Reglas 6/2/1. Radios 0 y 2 px. Objetivo táctil 44 px.

---

## 4. Capturas (evidencia real)

Generadas con Chromium headless (`npm run shots`) contra el build
estático, con las fuentes cargadas (`document.fonts.check` = true):

- `screenshots/1440-home.png`, `screenshots/1440-cartells.png`
- `screenshots/390-home.png`, `screenshots/390-cartells.png`
- `screenshots/metrics.json` — tamaños computados reales

Medidas del render: número del cartel **376 px** a 1440 (máx. `--step-6`)
y **211,4 px** a 390; `h-1` 64 px / 41,75 px; sin desbordamiento
horizontal (`overflowX: false`) en ambos anchos.

---

## 5. Autocrítica de las capturas

Lo que **era genérico y se corrigió** al verlo:

1. **La fecha aparecía dos veces** (banda + ficha). Se eliminó de la ficha:
   el dato vive en el marcador, que es su sitio. Menos ruido, más regla.
2. **La banda no sangraba**: acababa con margen y se leía como etiqueta.
   Ahora recorre toda la ventana y el dato se alinea con la rejilla; es el
   único elemento que sangra dentro del cartel.
3. **La banda y el botón se solapaban** al ocupar el CTA la fila 3 en
   escritorio. La columna derecha termina por encima de la banda.
4. **El estado *en curs* en amarillo** convertía el acento en fondo y el
   marcador desaparecía sobre él. Invertido a tinta con banda amarilla.
5. **El CTA desaparecía sobre tinta** (botón tinta sobre fondo tinta). Se
   resolvió con la utilidad `.on-ink` en la sección, que ya invierte
   botones, metadatos y foco: una regla, no casos especiales.
6. **La cifra «?» y el «—»** parecían datos. Regla nueva: solo hay cifra
   gigante si hay cuenta atrás; el resto de estados prescinden de ella.
7. **El marcador subrayaba fechas no vigentes** (finalizada, cancelada).
   Regla nueva: el amarillo solo marca datos vigentes y confirmados; lo
   cancelado va tachado y sin banda.
8. **La tabla de contraste era ilegible a 390 px** (5 columnas). Se apila
   en pares token/ratio/rol.

Lo que **sigue siendo deliberado y conviene vigilar**:

- El cartel es muy alto en móvil (~90 vh). Es intencionado (es el dato),
  pero si el contenido crece habrá que medir el LCP con datos reales.
- El estado *pendent* es el más sobrio de los seis y puede leerse como
  «poca cosa». Se compensa con el texto de contexto, no con color.
- La serif Newsreader a `--step-0` en párrafos largos aún no se ha probado
  con un comunicado real de 800 palabras: pendiente para la tanda 2.

---

## 6. Correcciones registradas (se trasladan a DESIGN.md §14)

1. Un dato se muestra **una vez** por vista; si aparece en el marcador, no
   se repite en la ficha.
2. El marcador del cartel **sangra** a todo el ancho; nada más sangra
   dentro del cartel.
3. Las superficies de sección usan `.on-ink`/`.on-alert`: invertir un fondo
   sin invertir los componentes produce botones invisibles.
4. El amarillo **nunca** es fondo de sección: si lo es, deja de ser acento.
5. La cifra gigante **solo** existe si hay cuenta atrás.
6. El marcador **solo** subraya datos vigentes y confirmados.
7. Tablas de más de 3 columnas: se apilan por debajo de 768 px.
