# WIREFRAMES — CEFA · v1

Anotaciones reales, no ideales: las alturas y los anchos salen de
`tokens.css` (`--hero-num`, `--grid-*`) y de las capturas a 390 / 1440.
Símbolos: `▓` tinta · `▒` marcador (amarillo) · `░` papel hundido · `─` regla
2 px · `═` regla 6 px · `┆` regla 1 px.

Rejilla: **4 col** <768 · **8 col** 768–1023 · **12 col** ≥1024.
Gutter 16/24/24 · margen 16/32/48 · máx 1360 · breakpoints 768/1024/1440.

---

## 1 · HOME — hero en estado PROGRAMADA (móvil 390)

```
┌───────────────────────────────────────────┐
│ CEFA  CEFA                       [ES] [≡]   │ ← barra fija (sticky, 60 px)
├───────────────────────────────────────────┤ ← regla 2 px
│                                           │
│ ▪ CONVOCADA                               │ ← sello 20 px, tinta llena
│                                           │
│ ██████  ██████                            │
│ ██  ██  ██  ██              ← 295 px ▲    │ ← NÚMERO tabular:
│ ██  ██  ██  ██                1 col      │   3 cifras × 0,44 em
│ ██████  ██████                4 col      │   = 52cqi/1,32 ≈ 295 px
│         DIES                              │   (--hero-num)
│                                           │
│ Falten                                    │ ← dato, no "eyebrow"
│ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒          │ ← PLACA marcador
│ ▒ dijous, 11 de març del 2027 ▒          │   (línea completa, sangra
│ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒          │    −0,28em a la izquierda)
│                                           │
│ ────────────────────────────────────────  │ ← regla 2 px, ancho completo
│ CONVOCA                                   │ ← etiqueta dato 12 px mute
│ Sindicat d'Estudiants dels Països…        │
│ DATES                                     │
│ 11 de març del 2027                       │
│ DARRERA VERIFICACIÓ                       │
│ 1 de desembre del 2026                    │
│                                           │
│ ┌───────────────────────────────────────┐ │
│ │     Veure el calendari complet        │ │ ← CTA sólido, 44 px,
│ └───────────────────────────────────────┘ │   ancho completo en móvil
│   Llegeix el comunicat                    │ ← CTA texto, regla inferior
│                                           │
├═══════════════════════════════════════════┤ ← cierre del hero: regla 6 px
│ 01  Propòsit                              │
│ ...texto serif 62ch, sangra a la izquierda│   (--section-l, 96→176 px)
├═══════════════════════════════════════════┤
│ 02  Accesos ràpids                        │
│ 01 ─ Quins dies hi ha vaga?               │ ← lista numerada, reglas 1 px
│ 02 ─ Comunicats oficials                  │
│ 03 ─ On hi ha concentracions?             │
│ 04 ─ Preguntes sobre el procediment       │
│                                           │   (--space-16, 64 px)
├───────────────────────────────────────────┤
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │ ← SECCIÓN INVERTIDA
│ ▓ 03  Qui forma la comissió             ▓ │    (--section-ink, 64→112)
│ ▓ Daniel M. — B1 · Aina P. — B2         ▓ │
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
├───────────────────────────────────────────┤
│ 04  Comunicats                            │
│ Comunicat CEFA-2027-003  ▪ CONVOCADA       │ ← no tarjetas: filas con
│ ────────────────────────────────────────  │   reglas y distinta forma
│ Comunicat CEFA-2027-002  ○ FINALITZADA     │   según estado
│ ────────────────────────────────────────  │
├───────────────────────────────────────────┤
│ Rep els comunicats                        │ ← SECCIÓN CORTA a propósito
│ [ correu electrònic            ]          │   (--space-12 = 48 px,
│ [ Vull rebre els avisos        ]          │    la mitad que las demás)
├───────────────────────────────────────────┤
│ footer: aviso legal + disclaimer          │
└───────────────────────────────────────────┘
```

Ritmo vertical móvil: hero **sin aire inferior** (cierra en regla 6 px) →
propósito 96 px → accesos 72 px → invertida 64 px → comunicados 112 px →
suscripción 48 px. Ninguna sección repite el aire de la anterior.

---

## 2 · HOME — hero en estado URGENT <48 h (móvil 390)

```
┌───────────────────────────────────────────┐
│ ███ AVISO: vaga el 9 de desembre ███████  │ ← BANNER GLOBAL de urgencia
│ ███ 08:00 · menys de 48 h ███████████████ │   (tinta `--alert` estática,
├───────────────────────────────────────────┤    primera, antes de la barra)
│ CEFA  CEFA                       [ES] [≡]   │
├═══════════════════════════════════════════┤
│ ███ SUPERFICIE --alert ██████████████████ │ ← el hero ENTERO se invierte:
│ █                                       █ │   fondo --alert, texto --on-alert
│ █ ▪ URGENT · MENYS DE 48 H              █ │   (sello con cuadrado blanco)
│ █                                       █ │
│ █ ██████                                █ │ ← "1" 384 px en blanco
│ █ ██  ██                     blanco     █ │
│ █ ██  ██                                █ │
│ █ ██████             DIES               █ │
│ █                                       █ │
│ █ Falten                                █ │
│ █ █████████████████████████████████████ █ │ ← PLACA INVERTIDA a blanco
│ █ █ dimecres, 9 de desembre del 2026  █ █ │   (tinta roja encima 5,02:1;
│ █ █████████████████████████████████████ █ │    blanco sobre amarillo = 1,4:1
│ █                                       █ │    → PROHIBIDO)
│ █ ───────────────────────────────────── █ │
│ █ CONVOCA / DATES / VERIFICACIÓ (blanco)█ │
│ █ ┌───────────────────────────────────┐ █ │ ← CTA blanco, texto rojo
│ █ │    Veure el calendari complet     │ █ │
│ █ └───────────────────────────────────┘ █ │
│ █   Llegeix el comunicat                █ │
├═══════════════════════════════════════════┤
```

Regla del sistema: **`--alert` no aparece en ningún otro sitio de la web.**
Cuando el estado deja de ser urgente, el rojo desaparece sin cambiar el CSS
(sólo cambia la clase de estado que calcula `strike.ts`).

---

## 3 · HOME — hero PROGRAMADA (escritorio 1440)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ CEFA CEFA          01 Inici 02 Calendari 03 Comunicats 04 Mapa 05 Xat 06 Cont │ ← sticky 64 px
├══════════════════════════════════════════════════════════════════════════════┤
│  ← 48 px →              (12 col · gutter 24 · máx 1360)          ← 48 px →   │
│                                                                              │
│ ┌── cols 1-8 (cartel, 890 px) ────────┐  ┌─ cols 9-12 (392 px) ──────────┐  │
│ │ ▪ CONVOCADA                          │  │ ─────────────────────────────  │  │
│ │                                      │  │ CONVOCA                        │  │
│ │ ███████  ███████                     │  │ Sindicat d'Estudiants dels     │  │
│ │ ██   ██  ██   ██        ← 384 px ▼   │  │ Països Catalans                │  │
│ │ ██   ██  ██   ██          3 cifras   │  │ DATES                          │  │
│ │ ███████  ███████          = 55cqi /  │  │ 11 de març del 2027            │  │
│ │                                       │  │ DARRERA VERIFICACIÓ            │  │
│ │            DIES                      │  │ 1 de desembre del 2026         │  │
│ │                                      │  │                                │  │
│ │ Falten                               │  │ ┌────────────────────────────┐ │  │
│ │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │  │ │ Veure el calendari complet │ │  │
│ │ ▒ dijous, 11 de març del 2027     ▒  │  │ └────────────────────────────┘ │  │
│ │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │  │ Llegeix el comunicat           │  │
│ └──────────────────────────────────────┘  └────────────────────────────────┘  │
│                                                                              │
├══════════════════════════════════════════════════════════════════════════════┤ ← regla 6 px
```

- **Asimetría 8/4**: el cartel ocupa los 8 primeros tracks, los datos los 4
  últimos. NO hay hero centrado ni badge.
- El número se pega al borde izquierdo del contenedor; la etiqueta «Falten»
  y la placa comparten ese mismo borde (una sola línea vertical de lectura).
- La placa **sangra** 48 px a la izquierda, hacia el margen del viewport.
- Altura del hero: 616 px (medida) · el escenario móvil, 825 px.

---

## 4 · CALENDARI DE VAGUES (móvil 390)

```
┌───────────────────────────────────────────┐
│ CEFA  CEFA                       [ES] [≡]   │
├═══════════════════════════════════════════┤
│ 02                                        │ ← número de sección 01–06
│ Calendari de vagues                       │ ← ui-h1, wdth 70
│ ─────────────────────────────────────────  │
│ Introducció 2 líneas, cuerpo UI            │
│                                           │
│ [Totes] [Properes] [Passades]              │ ← filtros 44 px, radio 2
│                                           │
│ ──────────── DESEMBRE 2026 ──────────────  │ ← separador de mes: regla
│                                           │    gruesa + etiqueta dato
│ ┆ ▪ CONVOCADA          ▲ 93 dies          │
│ ┆ dijous, 11 de març del 2027             │ ← fecha en placa marcador
│ ┆ 08:00 · Sindicat d'Estudiants…           │ ← hora tabular
│ ┆ Verificat el 1 de desembre del 2026      │ ← SIEMPRE visible
│ ┆ [Comunicat 03 →]                          │
│ ┆                                          │
│ ┌┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┐ │
│ ┆ ∷ PENDENT DE CONFIRMAR   ▲ 51 dies      │ │ ← borde discontinuo =
│ ┆ dijous, 28 de gener del 2027             │ │   estado distinto SIN color
│ └┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┘ │
│ ┆ ○ FINALITZADA                             │
│ ┆ 12 de novembre del 2026                   │
│ ┆ [Comunicat 02 →]                          │
│                                           │
│ ──────────── OCTUBRE 2026 ───────────────  │
│ ┆ × CANCEL·LADA                            │
│ ┆ 22 d'octubre del 2026      ← TACHADO     │ ← tachado en --alert,
│ ┆ Anul·lada per l'organització [font →]     │   con enlace a la fuente
└───────────────────────────────────────────┘
```

Estados distinguibles **sin color**: relleno (convocada), discontinuo
(pendiente), contorno (finalizada), aspa + tachado (cancel·lada).

---

## 5 · DETALLE DE COMUNICADO (escritorio 1440)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ CEFA CEFA         01 Inici 02 Calendari 03 Comunicats 04 Mapa …   [ES]         │
├══════════════════════════════════════════════════════════════════════════════┤
│          ┌───────────── cols 3-9 (medida 62ch) ─────────────┐    ┌─ 10-12 ┐  │
│          │ COMUNICAT 03 · CEFA-2027-003                     │    │ FICHA   │  │
│          │ ──────────────────────────────────────────────  │    │ Publicat│  │
│          │ Sobre la convocatòria del 11 de març            │    │ 07/12/26│  │
│          │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │    │ ─────── │  │
│          │ ▒ 11 de març de 2027 · 08:00           ▒▒▒▒▒  │    │ ▪ CONV. │  │
│          │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │    │ ─────── │  │
│          │                                                 │    │ ▼ PDF   │  │
│          │ Texto largo en Newsreader 19 px,                │    │ (print) │  │
│          │ interlínea 1,62, medida 62ch.                   │    │         │  │
│          │ El párrafo 2 cita los objetivos y causas          │    │         │  │
│          │ publicados por la organización convocante.      │    │         │  │
│          │                                                 │    │         │  │
│          │ ── 6 px ──────────────────────────────────────  │    │         │  │
│          │ REGISTRE DE CANVIS                              │    │         │  │
│          │ ┆ v2 · 08/12/2026 · Se corrige la hora de la    │    │         │  │
│          │ ┆      concentración (08:00 → 08:30).            │    │         │  │
│          │ ┆ v1 · 07/12/2026 · Publicació inicial.          │    │         │  │
│          └─────────────────────────────────────────────────┘    └─────────┘  │
├──────────────────────────────────────────────────────────────────────────────┤
```

Reglas de documento: numeración oficial visible arriba, **nunca** edición
silenciosa (el registro de cambios es parte del bloque, no un extra del pie),
PDF por `@media print` (sin generador, sin dependencias).

---

## 6 · MAPA DE PUNTS DE CONCENTRACIÓ (móvil 390)

```
┌───────────────────────────────────────────┐
│ 04                                        │
│ Punts de concentració                     │
│ ─────────────────────────────────────────  │
│ Introducció + aviso de privacidad          │
│ ┌───────────────────────────────────────┐ │
│ │                                       │ │
│ │   (mapa NO cargado: fondo ░ y          │ │ ← el mapa NO se carga solo:
│ │    una regla diagonal tipográfica)     │ │   Leaflet+OSM sólo tras clic
│ │                                       │ │   (privacidad + LCP)
│ │   [ Carrega el mapa ]      44 px       │ │
│ │   Fem servir OpenStreetMap…            │ │
│ └───────────────────────────────────────┘ │
│                                           │
│ ▪ 08:00 · Plaça de la Universitat          │ ← lista equivalente al mapa:
│   Adreça · Accessible              [→]     │   funciona sin JS y sin mapa
│ ─────────────────────────────────────────  │
│ ▪ 08:30 · Portal de l'Àngel                │
│   Adreça · Accessible              [→]     │
└───────────────────────────────────────────┘
```

El mapa nunca es decoración ni hero: es contenido externo bajo demanda.

---

## 7 · CHAT (móvil 390)

```
┌───────────────────────────────────────────┐
│ CEFA  CEFA                       [ES] [≡]   │
├═══════════════════════════════════════════┤
│ 05 · Xat informatiu                       │
│ ┌───────────────────────────────────────┐ │
│ │ ▪ RESPON UNA IA · Pot contenir errors │ │ ← ETIQUETA DE TRANSPARENCIA
│ │   Contrasta amb el comunicat oficial  │ │   PERMANENTE (UE 2024/1689
│ │   [Per què t'ho diem →]               │ │   art. 50.1). Nunca cerrable.
│ └───────────────────────────────────────┘ │   Fondo ░, borde 2 px.
│                                           │
│  ┌─────────────────────────────────────┐  │
│  │ Hola. Puc ajudar-te a entendre el   │  │ ← respuesta: serif (documento),
│  │ procediment de vaga, els requisits  │  │   no sans de app
│  │ del centre i els comunicats.        │  │
│  └─────────────────────────────────────┘  │
│                                           │
│   ┌─────────────────────────────────────┐ │
│   │ Què passa si no vaig a classe?      │ │ ← pregunta: sans, borde
│   └─────────────────────────────────────┘ │
│                                           │
│ Preguntes habituals:                       │
│ [Procediment] [Justificació] [48 h]        │ ← chips 44 px, radio 2
│                                           │
├───────────────────────────────────────────┤
│ [ Escriu la teva pregunta…      ] [→]      │ ← barra fija inferior,
│ No recollim el contingut d'aquest xat.     │   44 px, teclado encima
└───────────────────────────────────────────┘
```

Transparencia obligatoria: la etiqueta IA va **arriba del hilo** y se repite
en cada respuesta marcada como generada (punto ▪ + texto), nunca escondida
en el pie.

---

## 8 · MENÚ MÓVIL ABIERTO (390)

```
┌═══════════════════════════════════════════┐ ← regla 6 px superior
│ MENÚ                                  [×] │ ← 44×44, cierra
├───────────────────────────────────────────┤
│                                           │
│ 01  Inici                                 │ ← número 32–40 px
│ ─────────────────────────────────────────  │   (wdth 62, 900)
│ 02  Calendari                             │   etiqueta 28 px wdth 70
│ ─────────────────────────────────────────  │
│ 03  Comunicats                            │
│ ┌───────────────────────────────────────┐ │ ← página actual: se subraya
│ │04 Punts de concentració ▒▒▒▒▒▒▒▒▒▒▒▒ │ │   con la banda de marcador
│ └───────────────────────────────────────┘ │   (una sola en todo el panel)
│ ─────────────────────────────────────────  │
│ 05  Xat                                   │
│ ─────────────────────────────────────────  │
│ 06  Contacte                              │
│ ─────────────────────────────────────────  │
│                                           │
│ (empuja al fondo)                         │
│ [ CA · ES ]                               │ ← conmutador 44 px
│ La CEFA és una comissió informativa…       │ ← disclaimer legal, 12 px
└═══════════════════════════════════════════┘
```

`<dialog>` nativo: foco atrapado, `Esc` cierra, fondo inerte. El menú
**enseña el sistema** (numeración 01–06 en cartel) en vez de esconderlo tras
un icono genérico.

---

## 9 · Resumen de medidas (para que nadie las reinvente)

| Elemento          | Móvil 390      | Escritorio 1440  | Token           |
| ----------------- | -------------- | ---------------- | --------------- |
| Hero, altura      | 679–825 px     | 616–718 px       | —               |
| Número del hero   | hasta 295 px   | 384 px (tope)    | `--hero-num`    |
| Placa de fecha    | ancho completo | ancho del cartel | `.mark-plate`   |
| Sello de estado   | 20 px alto     | 20 px alto       | `.stamp`        |
| Botón             | 44 px alto     | 44 px alto       | `--tap`         |
| Regla pesada      | 6 px           | 6 px             | `--rule-heavy`  |
| Margen lateral    | 16 px          | 48 px            | `--grid-margin` |
| Medida de lectura | 62ch           | 62ch             | `--measure`     |
