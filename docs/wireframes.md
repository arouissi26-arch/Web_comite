# Wireframes — CEFA (mobile 390 · desktop 1440)

> Mapa de les pàgines FUTURES. Aquesta tanda només construeix el sistema +
> l'espècim; aquests wireframes elanticipen la composició. Qualsevol
> desviació es justifica a `DESIGN.md`.
>
> Llegenda: `▓▓` banda de marcador (a sangre) · `━` regla 6 px · `─` regla 2 px
> · `·` hairline 1 px · `[ ]` camp/botó · `01` numeració recurrent ·
> `╔` superfície invertida (tinta) · `██` superfície --alert.

---

## 1. INICI — estat PROGRAMADA

### 1a. Mòbil 390

```
┌──────────────────────────────────┐
│ ☰  CEFA                    01–06 │ header sticky, h≈56 · a la dreta, número
├──────────────────────────────────┤    de secció actual (motiu 01–06)
│ HERO-CARTEL (component Poster)   │ secció arriba a sangre (sense padding
│ [CONVOCADA]                      │  de pàgina); vora inferior 2 px
│ 03                               │ xifres --step-6 (~235 px a 390),
│ dies per a la vaga               │ alineades a l'ESQUERRA · --step-1
│ 12 h 44 min 09 s                 │ --step-2, tabular
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│ BANDA DOMINANT a sangre (l'única)
│ divendres 12 de desembre         │ --step-2, ink sobre marcador
│ ──────────────────────────────── │ 2 px
│ Hora      09:00 h                │ dl, --step-0 (dreta de l'ordi:
│ Lloc      Punt de concentració…  │  apila sota les xifres a <700 px)
│ Convoca   Sindicat d'Estudiants  │
│ [     Veure el calendari     ]   │ outline, h≥44
│         (padding bloc: s)        │ --section-s = 4.5rem
├──────────────────────────────────┤
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │ 6 px tall
│ 01  INICI                        │ sumari numerat (motiu 01–06),
│ 02  CALENDARI DE VAGUES          │ files separades per 1 px,
│ 03  COMUNICATS                   │ padding --section-s
│ 04  MAPA DE PUNTS                │
│ 05  XAT AMB IA                   │
│ 06  CONTACTE                    │
├──────────────────────────────────┤
│ ╔══════════════════════════════╗ │ SECCIÓ INVERTIDA A SANGRE (tinta),
│ ║ COMUNICATS OFICIALS       03 ║ │ padding --section-l (la gran)
│ ║ ──────────────────────────── ║ │
│ ║ Comunicat núm. 003 · 05/12   ║ │ numeració oficial correlativa,
│ ║ [FINALITZADA]                ║ │ sel·lo d'estat, data tabular
│ ║ Comunicat núm. 002 · 21/11   ║ │
│ ║ [CANCEL·LADA]                ║ │
│ ║ [ Veure tots els comunicats ]║ │ outline en paper
│ ╚══════════════════════════════╝ │
├──────────────────────────────────┤
│ SUBSCRIPCIÓ                      │ secció DELIBERADAMENT CURTA
│ [ nom@exemple.cat ] [ Subscriu- │ --section-xs = 3rem · fons paper,
│   te ]                           │ sense número (no és secció 01–06),
│ double opt-in: “Rebràs un correu │ nota d'estat visible
│  de confirmació” · 1 px          │
├──────────────────────────────────┤
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ Peu: CEFA · ca/es · correu genèric│
│ 04 Mapa · 05 Xat · 06 Contacte   │ numeració repetida al peu
└──────────────────────────────────┘
```

Anotacions: cap secció veïna repeteix padding (s → s? NO: sumari = s i hero = s?
→ en realitat hero acaba a s, sumari s'assigna **s** només si el veí canvia:
assignació definitiva a DESIGN.md §10: hero s · sumari s és PERMÈS perquè el
separen la regla de 6 px; calendari **m** · comunicats **l** · subscripció
**xs** · mapa/contacte **m**). Bandes: **1 dominant** (hero).

### 1b. Escriptori 1440

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ☰  CEFA          01 Inici  02 Calendari … 06 Contacte   ca | es          │
│ (menú inline a ≥1024; numeració 01–06 en línia, pes 600)                │
├──────────────────────────────────────────────────────────────────────────┤
│ HERO · rejilla 12 col · marges 48 · max 1360                            │
│ ┌───────────────────────────────┬──────────────────────────┐            │
│ │ 03            ← col 1–7       │        [CONVOCADA]       │ col 8–12,  │
│ │ dies per a la vaga            │ Hora      09:00 h        │ alineat a  │
│ │ 12 h 44 min 09 s              │ Lloc      Punt de conc.  │ la DRETA   │
│ │                               │ Convoca   Sindicat d'…   │            │
│ │                               │ [ Veure el calendari ]   │            │
│ └───────────────────────────────┴──────────────────────────┘            │
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
│ divendres 12 de desembre  (alineada al marge esquerre del container)     │
├──────────────────────────────────────────────────────────────────────────┤
│ ━━ sumari 01–06 en 3 col (12-col: 4+4+4) · --section-s                  │
├──────────────────────────────────────────────────────────────────────────┤
│ CALENDARI (trunc) · --section-m                                          │
├────────────────════════════════════════════════════════════════════════┤
│ ╔══ INVERTIDA tinta · --section-l · a sangre ═══════════════════════════╗│
│ ║ Comunicats · 2 col (registre esquerra / entrada dreta) ║│
│ ╚═════════════════════════════════════════════════════════════════════╝│
├──────────────────────────────────────────────────────────────────────────┤
│ SUBSCRIPCIÓ · --section-xs (curta, centrada al container)                │
├──────────────────────────────────────────────────────────────────────────┤
│ MAPA + CONTACTE · --section-m                                            │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 2. INICI — estat URGENT (<48 h)

### 2a. Mòbil 390

```
┌──────────────────────────────────┐
│██ BANNER D'URGÈNCIA GLOBAL ██████│ STICKY sota l'header, fons --alert,
│██ Vaga demà · 12/12, 09:00 h ███│ text --on-alert, 1–2 línies, --step--1
├──────────────────────────────────┤ (mode urgència: visible a TOTES les
│ ☰  CEFA                           │ pàgines mentre sigui <48 h)
├──────────────────────────────────┤
│ ██HERO INVERTIT A --alert████████│ tot el cartell: fons --alert,
│ ██[URGENT] (contorn blanc) ██████│ text --on-alert (tinta NO passa),
│ ██01 ████████████████████████████│ CTA outline blanc,
│ ██dies per a la vaga ████████████│
│ ██06 h 12 min 40 s ██████████████│
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│ banda de marcador ES MANTÉ
│ ██divendres 12 de desembre ██████│ (ink sobre marcador = 13.4:1,
│ ██──────────────────────────── ██│  la banda no canvia de color)
│ ██ Hora 09:00 h · Lloc … ████████│
│ ██[   Veure el calendari    ] ███│
├──────────────────────────────────┤
│ … resta de l'home normal …       │ sumari, comunicats, subscripció…
└──────────────────────────────────┘
```

### 2b. Escriptori 1440

```
│███ BANNER URGÈNCIA · sticky · amplada total · text --on-alert ███████████│
│ HEADER normal                                                             │
│ HERO: mateixa rejilla 12 col; superfície --alert a sangre; xifres 01 a    │
│ l'esquerra (col 1–7), [URGENT]+dades+CTA blanc a la dreta (col 8–12);     │
│ ▓ banda de marcador a sangre travessant la data ▓                          │
│ … resta normal …                                                           │
```

---

## 3. CALENDARI DE VAGUES

### 3a. Mòbil 390

```
┌──────────────────────────────────┐
│ ☰  CEFA                           │
├──────────────────────────────────┤
│ CALENDARI DE VAGUES              │ h1 --step-4, esquerra
│ ──────────────────────────────── │ 2 px
│ Desembre 2025                    │ capçalera de mes sticky (paper,
│ ┌──────────────────────────────┐ │  hairline inferior)
│ │ 12        [CONVOCADA]        │ │ fila: data gran esquerra
│ │ div.      Vaga d'estudiants  │ │ (--step-2 tabular) + sel·lo
│ │           09:00 · pati       │ │ + meta (hora, lloc) --step--1
│ ├──────────────────────────────┤ │ 1 px entre files;
│ │ 12        [URGENT]           │ │ fila altern paper-sunk? NO:
│ │ …                            │ │ files sobre paper, separació
│ ├──────────────────────────────┤ │ 1 px + regla 2 px per mes
│ │ 03        [PENDENT DE …]     │ │ (borde discontinu al sel·lo)
│ │ …                            │ │
│ └──────────────────────────────┘ │
│ Novembre 2025 …                  │
│   21        [FINALITZADA] · data │
│   07        [CANCEL·LADA] data ──│ tachada
├──────────────────────────────────┤
│ Peu 01–06                        │
└──────────────────────────────────┘
```

### 3b. Escriptori 1440

```
│ CALENDARI DE VAGUES (h1) · ━ 6px                                            │
│ ┌── mes (col 1–2, sticky) ──┬── llista (col 3–12) ──────────────────────┐   │
│ │ Desembre 2025             │ 12 div.  [CONVOCADA]  Vaga · 09:00 · pati │   │
│ │ Novembre 2025             │ 03 div.  [URGENT]      …                  │   │
│ │                           │ 21 nov.  [FINALITZADA] …                  │   │
│ └───────────────────────────┴──────────────────────────────────────────┘   │
```

---

## 4. DETALL DE COMUNICAT

### 4a. Mòbil 390

```
┌──────────────────────────────────┐
│ ☰  CEFA                           │
├──────────────────────────────────┤
│ ← Comunicats (fletxa SVG)        │ tornada --step--1
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ Comunicat núm. 003               │ número oficial correlatiu,
│ [FINALITZADA] 05/12/2025         │ sel·lo + data tabular
│ ──────────────────────────────── │
│ Titular del comunicat            │ h1 --step-4 display
│ ═══════════════════════════════  │
│ Paràgraf inicial en Newsreader   │ cos --step-0, 62ch,
│ …                                │ --section-s entre blocs
│ La comissió informa que…         │
│ ──────────────────────────────── │
│ [ ↓ Descarregar PDF ]            │ outline; el PDF surt del
│                                  │ PRINT CSS del document
│ REGISTRE DE CANVIS               │ bloc paper-sunk:
│ · 06/12 — Afegit paràgraf final  │ numerat, visible, MAI
│ · 05/12 — Publicació inicial     │ editable en silenci
│ ──────────────────────────────── │
│ Font: Sindicat d'Estudiants ·    │ metadada --step--1
│ traducció de la CEFA              │
├──────────────────────────────────┤
```

### 4b. Escriptori 1440

```
│ ← Comunicats · ━                                                            │
│ Comunicat núm. 003 · [FINALITZADA] · 05/12/2025 · [ ↓ PDF]  (fila meta)     │
│ Titular ── h1, col 1–9                                                       │
│ ┌─ cos (col 1–8, 62ch) ─┬─ col 9–12: REGISTRE DE CANVIS (paper-sunk) ┐      │
│ │ Paràgraf Newsreader…  │ · 06/12 — …                                │      │
│ │ Paràgraf…             │ · 05/12 — Publicació inicial               │      │
│ └───────────────────────┴────────────────────────────────────────────┘      │
```

---

## 5. MAPA DE PUNTS DE CONCENTRACIÓ

### 5a. Mòbil 390

```
┌──────────────────────────────────┐
│ ☰  CEFA                           │
├──────────────────────────────────┤
│ MAPA DE PUNTS                    │ h1 --step-4
│ ──────────────────────────────── │
│ ┌──────────────────────────────┐ │ Leaflet + OSM, sense clau de
│ │          · (punt)            │ │ pagament; mida FIXA h≈45dvh
│ │    ·            ·            │ │ (reserva d'alçada → CLS 0);
│ │         ·                   │ │ controls Leaflet heretant
│ │  (capa OSM, sense estil      │ │ tokens (radi 2 px, tinta)
│ │   personalitzat encara)      │ │
│ └──────────────────────────────┘ │
│ Llista de punts (sota el mapa):  │ fulla paper; cada punt:
│ · Plaça de la Vila — 09:00 h     │ nom + hora (tabular) + link
│ · Estació Sants — 09:00 h        │ “Com arribar-hi” (extern ↗)
│ ──────────────────────────────── │
│ El mapa és informatiu: la CEFA    │ nota de neutralitat
│ no organitza la concentració.    │
├──────────────────────────────────┤
```

### 5b. Escriptori 1440

```
│ MAPA DE PUNTS (h1) · ━                                                       │
│ ┌── mapa col 1–8 (h≈70vh, reserva d'alçada) ──┬── llista col 9–12 ──────┐   │
│ │ ·        ·              ·                   │ · Plaça de la Vila      │   │
│ │      ·         ·                            │   09:00 h · Com ↗       │   │
│ └─────────────────────────────────────────────┴─────────────────────────┘   │
```

---

## 6. XAT AMB IA

### 6a. Mòbil 390

```
┌──────────────────────────────────┐
│ ☰  CEFA                           │
├──────────────────────────────────┤
│ ▓ ETIQUETA DE TRANSPARÈNCIA ▓▓▓▓▓│ Banda de marcador (dominant d'aquesta
│ ▓ Això és un xat automàtic.  ▓▓▓▓│ vista): “Això és un assistent automàtic
│ ▓ No és una persona.          ▓▓▓▓│ (Reglament UE 2024/1689, art. 50.1)”.
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│ PERMANENT, no es pot tancar.
│ ──────────────────────────────── │
│  Tú: Què he de fer si vull       │ bombolla esquerra, paper-sunk,
│  participar en la vaga?          │ serif
│                                  │
│        La comissió informa que…  │ dreta? NO: tots els missatges de
│        [resposta de la IA,       │ l'IA a l'esquerra en bloc amb
│         serif, 62ch]             │ vora 2 px tinta (document),
│                                  │ etiqueta “IA” --step--1 ink-mute
│ ──────────────────────────────── │
│ [ Escriu…              ] [ → ]   │ input fix a baix, h≥44,
│                                  │ sense envoltant: regla 2 px
└──────────────────────────────────┘    superior
```

### 6b. Escriptori 1440

```
│ ▓ ETIQUETA DE TRANSPARÈNCIA (banda dominant, a l'ample del container) ▓▓▓▓│
│ ┌── conversa col 1–8 (62ch) ──────┬── col 9–12: avís lateral ──────────┐   │
│ │ Tú: …                           │ “Dades de demostració; quan hi      │   │
│ │ IA:  La comissió informa que…    │  hagi API real, s'indicarà aquí.”   │   │
│ └──────────────────────────────────┴────────────────────────────────────┘   │
│ [ Escriu…                                             ] [ → ]               │
```

---

## 7. MENÚ MÒBIL OBERT (fins a 1023 px)

### 7a. Mòbil 390

```
┌──────────────────────────────────┐
│ ☰→ ✕  CEFA                        │ mateixa barra; l'☰ es converteix en ✕
├──────────────────────────────────┤ (SVG ×, traç 2 px) · focus tancat a ✕
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │ 6 px
│ 01  INICI                        │ panell a SANGRE (ocupa tot),
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │ fons paper; cada entrada:
│ 02  CALENDARI DE VAGUES          │ número 01–06 --step-3 (wdth 75)
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │ + nom --step-3 · hairline entre
│ 03  COMUNICATS                   │ files · alçada fila ≥64 px
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ 04  MAPA DE PUNTS                │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ 05  XAT AMB IA                   │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ 06  CONTACTE                     │
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ │
│ ca | es                          │ commutador d'idioma al peu del panell
│ Subscripció ↓ (ancora)           │
└──────────────────────────────────┘
scroll bloquejat al body mentre obert
```

### 7b. Escriptori 1440 (perimetria del menú)

```
│ ☰  CEFA   01 Inici  02 Calendari  03 Comunicats  04 Mapa  05 Xat  06 Contacte │
│ └─ a ≥1024 el menú és INLINE a l'header (mateixa numeració, pes 600,        │
│    separadors hairline entre items; cap overlay). El panell de 7a només      │
│    existeix <1024 px.                                                        │
```

---

## Regles transversals als wireframes

- **Sangre (bleed):** hero, secció invertida de comunicats, banda de
  marcador, panell del menú. El text dins la sangre sempre viu en un
  `Container` (marges 16/32/48 segons breakpoint).
- **Ritme:** cap dues seccions veïnes amb el mateix `--section-*`
  (assignació a DESIGN.md §10).
- **Alçades reserves:** hero (digits), mapa i barra d'estat reserveixen
  alçada → CLS 0 quan carreguen fonts/dades.
- **Mòbil primer:** tot el que es veu a 390 és el disseny real; 1440 només
  afegeix columns i alineació a la dreta.
