# Wireframes — composición y ritmo (v0.1, tanda 1)

No son dibujos decorativos: fijan **columnas, alturas, qué sangra y qué se
repite**. Todas las medidas salen de `src/styles/tokens.css`.

## Rejilla de referencia

```
MÓVIL 390 (4 col · margen 16 · gutter 16)        ESCRITORIO 1440 (12 col · margen 48 · max 1360 · gutter 24)
┌─┬──┬──┬──┬─┐                                     ┌───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┬───┐
│ │  │  │  │ │   útil = 358 px                      │   │   │   │   │   │   │   │   │   │   │   │   │   útil = 1264 px
└─┴──┴──┴──┴─┘                                     └───┴───┴───┴───┴───┴───┴───┴───┴───┴───┴───┴───┘
 16  82 82 82 16                                      48                                      48
```

Ritmo vertical deliberado (no uniforme, a propósito):

| Bloque            | Padding superior/inferior | Motivo                                                     |
| ----------------- | ------------------------- | ---------------------------------------------------------- |
| Hero-cartel       | `--section-hero` (24–64)  | entra pegado a la cabecera: es una noticia, no una portada |
| Sección normal    | `--section-m` (112)       | respiración de documento                                   |
| Sección invertida | `--section-l` (96–176)    | el cambio de superficie ya separa; se le da más aire       |
| Subscripción      | `--section-tight` (40)    | bloque corto y seco: se hace o se pasa de largo            |
| Pie               | `--space-16` (64)         | cierre administrativo                                      |

---

## 1. Home · estado PROGRAMADA · móvil 390

```
┌────────────────────────────────────┐
│ ████████ 6px tinta (cierre cabecera)
│ CCV            [☰]  ← cabecera 56px, logo alineado a sangre izq.
│ ──────────────────────────────── 1px
│
│ 12                 ← --step-6 · 45cqi · Archivo 900 wdth68 · tabular
│ dies               ← unidad: Archivo 600, 13–14, --ink-mute
│
│ ▓▓▓ dv. 19 de desembre, 08:00 ▓▓  ← MarkBand (única de la vista)
│
│ [CONVOCADA]        ← sello: relleno tinta
│
│ Vaga estudiantil   ← h1 · --step-2 · wdth72 · w900
│ convocada per al
│ 19 de desembre
│
│ ──────────────────────────────── 1px
│ Lloc   Porta principal
│ Font   Sindicat d'Estudiants
│
│ [ Calendari de vagues ]  ← contorno tinta (navegación, no conversión)
│ [ Comunicats de premsa ] ← contorno tinta
│
│ ──────────────────────────────── 1px
│ Darrera verificació: 07/12/2026, 18:40
│ Font: organitzacions convocants
└────────────────────────────────────┘
   ↑ 1 columna, sin regla vertical, unidad debajo de la cifra

── al hacer scroll, el cartel sale y queda: ──
┌────────────────────────────────────┐
│ ████████ 6px                       │  barra de estado compacta (sticky, 44px)
│ 12 · dv. 19 des.   [Veure]         │
└────────────────────────────────────┘

── siguiente sección ──
│ 01  ┌────────────────────────────┐ │   numero de sección --step-3,
│     │ Calendari de vagues        │ │   título a la derecha, regla 2px debajo
│     └────────────────────────────┘ │
│ ──────────────────────────────── 1px
│  divendres 19 de desembre          │   filas de calendario: fecha + sello,
│  [CONVOCADA]  08:00 · Porta princ. │   separadas por hairlines (no tarjetas)
│ ──────────────────────────────── 1px
│  dimecres 9 de desembre            │
│  [URGENT]     08:00 · Porta princ. │
│ ──────────────────────────────── 1px
```

## 2. Home · estado URGENT · móvil 390

```
┌────────────────────────────────────┐
│ ████████ 6px tinta
│ CCV            [☰]
├────────────────────────────────────┤  ← TODO el bloque a sangre: --alert
│ ▓▓ AVÍS: HUELGA EN MENOS DE 48 H ▓  ← banda global de urgencia (fija arriba,
│                                      │     altura 44px, texto blanco 21:1)
│
│ 31                 ← misma maqueta, misma rejilla
│ h                  ← unidad en blanco
│
│ dc. 9 de desembre, 08:00   ← sin banda amarilla: el amarillo se apaga
│                              sobre rojo; el dato va en blanco
│ [URGENT]           ← sello blanco sobre rojo (relleno invertido)
│ Vaga estudiantil en menys de 48 hores
│ ──────────────────────────────── 1px blanca al 40%
│ Lloc / Font
│ [ Calendari ] [ Comunicats ]   ← contorno blanco: el relleno no distingue
│                                  dos acciones que son ambas navegación
└────────────────────────────────────┘
```

Regla: **el cartel urgente no introduce ningún elemento nuevo**. Cambian
relleno, color del sello y el texto de la unidad. La retícula es idéntica.

## 3. Home · PROGRAMADA · escritorio 1440

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ██████████████████████ 6px tinta a sangre ───────────────────────────────────│
│ CCV   01 Inici  02 Calendari  03 Comunicats  04 Mapa  05 Xat   CA|ES   [☎]  │  cabecera 72px
│ ──────────────────────────────────────────────────────────────────────── 1px │
│                                                                              │
│  ┌── cols 1–5 ─────────────────┐   │  ┌── cols 7–12 ───────────────────────┐ │
│  │                             │   │  │ [CONVOCADA]                        │ │
│  │  12                         │ r │  │                                    │ │
│  │  dies                       │ e │  │ Vaga estudiantil convocada         │ │
│  │                             │ g │  │ per al 19 de desembre              │ │
│  │  ▓ dv. 19 de desembre ▓     │ l │  │                                    │ │
│  │     a les 08:00             │ a │  │ ────────────────────────────── 1px │ │
│  │                             │ 2 │  │ Lloc   Porta principal del centre  │ │
│  │                             │ p │  │ Font   Sindicat d'Estudiants       │ │
│  │                             │ x │  │                                    │ │
│  │                             │   │  │ [ Calendari ]  [ Comunicats ]      │ │
│  └─────────────────────────────┘   │  └────────────────────────────────────┘ │
│                                                                              │
│  ───────────────────────────────────────────────────────────────────── 1px  │
│  Darrera verificació: 07/12/2026, 18:40      Font: organitzacions convocants │
└──────────────────────────────────────────────────────────────────────────────┘
   columnas 5/7 (no 6/6): la cifra manda, el texto acompaña
   la regla vertical de 2px es la rejilla visible, no un adorno
```

## 4. Calendari de vagues · escritorio

```
│ 01  Calendari de vagues                                    ← section-head
│ ──────────────────────────────────────────────────────── 2px
│
│ desembre 2026                              ← mes: --step-2, wdth72
│ ┌──── fecha ────┬── estado ──┬── hora ──┬── lugar ─────────┬─ acción ─┐
│ │ dv. 19        │ [CONVOCADA]│ 08:00    │ Porta principal  │ Detall → │  ← fila 64px
│ │ desembre      │            │          │                  │          │     hairline
│ ├───────────────┼────────────┼──────────┼──────────────────┼──────────┤
│ │ dc. 9         │ [URGENT]   │ 08:00    │ Porta principal  │ Detall → │
│ │ desembre      │            │          │                  │          │
│ ├───────────────┼────────────┼──────────┼──────────────────┼──────────┤
│ │ dt. 24        │ [FINALITZ.]│ 08:00    │ Porta principal  │ Detall → │
│ │ novembre      │            │          │                  │          │
│ └───────────────┴────────────┴──────────┴──────────────────┴──────────┘
│  filas = tabla, NO tarjetas. Sin sombras, sin radios, sin iconos.
│  Móvil: la tabla colapsa a 3 líneas de texto por fila (fecha / sello / lugar).
```

## 5. Detall de comunicat · escritorio

```
│ 03 / COMUNICAT 04                                    ← número oficial a sangre
│ ──────────────────────────────────────────────────── 6px tinta
│
│      ┌── cols 3–8 (measure 62ch) ──────────────┐
│      │ COMUNICAT DE PREMSA NÚM. 04            │ ← Archivo, no mayúsculas de cartel
│      │ 19 de desembre de 2026 · 2 pàgines      │
│      │                                         │
│      │ Text llarg en Newsreader 400, 19px,     │
│      │ interlineat 1.55. Primera línia amb     │
│      │ capçalera ampliada (no versaletes).     │
│      │                                         │
│      │ ▓ El dato clave va subratllat ▓         │ ← única MarkBand
│      │                                         │
│      │ Paràgraf 2…                             │
│      └─────────────────────────────────────────┘
│
│  ── Registre de canvis ─────────────────────── 2px
│  07/12 18:40  v1.0  Publicació inicial
│  08/12 09:15  v1.1  Correcció d'una hora. No s'esborra res.
│
│  [ Descarrega el PDF ]   ← print CSS, A4, márgenes 18mm
```

## 6. Mapa de punts de concentració

```
│ 04  Punts de concentració
│ ──────────────────────────────────────────────────────── 2px
│ ┌── mapa (Leaflet + OSM, sin clave) ────────────┬─ lista ─────┐
│ │                                               │ ● Porta      │
│ │        [ ■ ]  ← marcador cuadrado, no pin     │   principal  │
│ │                                               │   08:00      │
│ │                                               │ ● Metro      │
│ │                                               │   Universitat│
│ └───────────────────────────────────────────────┴─────────────┘
│  altura: 60vh móvil · 70vh escritorio. El mapa NO se redondea (radio 0).
│  Controles de Leaflet reestilizados con tokens; sin atribución oculta.
```

## 7. Xat amb IA

```
│ 05  Xat amb IA
│ ──────────────────────────────────────────────────────── 2px
│ ┌─ avís de transparència (permanent, no descartable) ─────────┐
│ │ AQUESTA RESPOSTA LA GENERA UN SISTEMA D'IA. Pot contenir     │ ← 13px, borde 2px
│ │ errors. La informació oficial és als comunicats.            │
│ └──────────────────────────────────────────────────────────────┘
│
│  ┌──────────────────────────────┐
│  │ Quan és la propera vaga?     │  ← usuario: fondo --paper-sunk, radio 2
│  └──────────────────────────────┘
│
│  ┌────────────────────────────────────────────┐
│  │ Divendres 19 de desembre a les 08:00.      │  ← IA: fondo papel, borde 2px
│  │ Font: comunicat 04.                        │
│  └────────────────────────────────────────────┘
│
│ ┌──────────────────────────────┬──────────┐
│ │ Escriu una pregunta…          │ [ Envia ]│  ← input 44px + botón
│ └──────────────────────────────┴──────────┘
```

## 8. Menú móvil obert (< 1024)

```
┌────────────────────────────────────┐
│ ████████ 6px
│ CCV                        [✕]     │
│ ──────────────────────────────── 1px
│                                    │
│ 01  Inici                    →     │  filas de 64px, hairline entre ellas
│ ────────────────────────────────   │
│ 02  Calendari de vagues      →     │
│ ────────────────────────────────   │
│ 03  Comunicats de premsa     →     │
│ ────────────────────────────────   │
│ 04  Punts de concentració    →     │
│ ────────────────────────────────   │
│ 05  Xat amb IA               →     │
│ ────────────────────────────────   │
│ 06  Contacte                 →     │
│ ────────────────────────────────   │
│                                    │
│ CA · ES                            │  cambio de idioma al pie del panel
└────────────────────────────────────┘
  pantalla completa, fondo --paper, números en --step-3 a la izquierda.
  Sin animación de entrada; solo un fade de opacidad de 120 ms.
```

---

## 9. Barra de estado compacta (post-cartel)

```
MÓVIL 390                                      ESCRITORIO 1440
┌──────────────────────────────────┐          ┌───────────────────────────────────────────────┐
│████████ 6px tinta                │          │████████ 6px tinta                             │
│ 12  dv. 19 des. 08:00    [Veure] │ 44px     │ 31 · h  dc. 9 de desembre, 08:00   [Veure]    │
│──────────────────────────── 1px  │          │───────────────────────────────────────── 1px  │
└──────────────────────────────────┘          └───────────────────────────────────────────────┘
  el número hereda el tamaño del cartel (--step-1, wdth 68)
  en estado urgente la barra invierte a --alert, como el cartel
```

Se activa solo cuando el cartel sale de pantalla (`IntersectionObserver`, isla
de ~400 B). En esta tanda está maquetada, sin JS.

## 10. Comportamiento por ancho (lo que se ha verificado)

| Ancho | Rejilla            | Cartel                              | Menú                | Comprobado            |
| ----- | ------------------ | ----------------------------------- | ------------------- | --------------------- |
| 320   | 4 col · margen 16  | 1 columna, cifra 158 px             | hamburguesa         | sin scroll horizontal |
| 390   | 4 col · margen 16  | 1 columna, cifra 189 px             | hamburguesa         | sin scroll horizontal |
| 768   | 8 col · margen 32  | 1 columna, cifra 315 px (tope)      | hamburguesa         | sin scroll horizontal |
| 1024  | 12 col · margen 48 | **2 columnas** 5/7 + regla vertical | hamburguesa         | sin scroll horizontal |
| 1440  | 12 col · máx 1360  | 2 columnas 5/7                      | navegación completa | sin scroll horizontal |
