# DESIGN.md — Contracte visual de la web de la CCV

> **Document viu.** És el contracte permanent del disseny. Llegeix-lo juntament
> amb `src/styles/tokens.css` (font única de veritat dels valors) **abans
> d'escriure qualsevol component amb estil**. Si corregireu un error visual,
> afegiu la regla a «Correcciones aprendides» (al final) perquè no es repeteixi.
> Auditor automàtic: `npm run check:tokens` (hex fora de tokens + contrastos).

---

## 1. Concepte: «El comunicat subratllat»

La protesta apareix a l'**escala i el pes**: tipografia condensada ultra-negra a
mida de cartell, regles gruixudes d'tinta. La serietat apareix al
**rigor**: rejilla estricta, numeració oficial, text llarg en serif, registre
de canvis, sellos d'estat. L'únic accent és el **marcador amarillo** que
subratlla **sempre** el dada clau (data, hora, lloc) i **mai decora**:
subratllar el dada és informar, no persuadir — encaixa amb la neutralitat.

**Per què aquest concepte i no un altre**

- Roja + negre «cartell de protesta»: cliché i pot llegir-se com a partidista.
  A més, el vermell queda **reservat a l'urgència real** (`--alert`).
- Neo-brutalista (ombres dures, colors chillons): estètica de startup/Gen-Z i
  de «treball de classe».
- Terminal, luxe editorial, Apple: no corresponen a aquesta audiència ni a
  aquest registre.

**Risc propi del concepte**: el marcador amarill pot semblar «apunts de
classe». **Mitigació (controlada)**: bandes rectangulars planes a sangre,
rejilla rígida, numeració oficial, **cap traç a mà**, cap radi > 2 px, cap
ombra. El marcador només existeix com a farcit darrere d'un dada amb data /
hora / lloc; mai com a traç, icona ni text.

**Element memorable (un de sol): el HERO-CARTEL DE ESTADO.** Veure §9.

---

## 2. Voz (to) — regles d'escriptura

La web **informa, no capta ni persuadeix**. Els textos són d'un enllaç
informatiu entre les organitzacions convocants i l'alumnat.

- **Prohibit** imperatius de captació i crides a l'acció política:
  «uneix-te», «lluita», «defensa», «resisteix», «mobilitza't», «no et
  quedis quiet», emojis de puny, exclamacions polititzades.
- **Permetut** (i preferit): frases declaratives informatives — «La vaga és el
  divendres 12», «Podeu consultar el procediment del centre», «La comissió
  informa que…».
- Les CTA només poden ser **accions informatives** («Veure el calendari»,
  «Llegir el comunicat», «Descarregar el PDF»). Mai «Fes-te soci» ni
  variants.
- Persones: **sempre «Nom + inicial del cognom — curs»** (p. ex.
  «Daniel M. — B1»). **Mai fotos de menors** ni noms complets.
- Català per defecte; castellano natural, no traducció literal de mots.
- Majúscules: **només en sellos d'estat** (§6). Ni eyebrows, ni títols, ni
  botons en majúscules.

---

## 3. Tokens — rols i per a què serveixen

Font única: `src/styles/tokens.css`. **Cap hex fora d'aquest fitxer.** Si falta
un valor: primer `tokens.css`, després aquest document.

### Color (rol → hex → parell de contrast verificat)

| Token | Hex | Rol — per a què serveix | Parell verificat |
|---|---|---|---|
| `--paper` | `#f4f3ee` | Superfície base de pàgina | amb ink: **17.02:1** |
| `--paper-sunk` | `#e9e8e1` | Panells enfonsats: files alternatives, inputs, blocs tranquils. Mai pàgina completa | ink: **15.40:1** · ink-mute: **4.77:1** |
| `--ink` | `#11110e` | Text principal, regles gruixudes, superfície invertida (secció a sangre) | sobre paper: **17.02:1** |
| `--ink-soft` | `#3a3a34` | Text secundari (baixades, llegendes) | sobre paper: **10.30:1** |
| `--ink-mute` | `#66655c` | Metadades sobre paper/paper-sunk (hores, curs, numeració) | paper **5.28:1** · sunk **4.77:1** |
| `--paper-mute` | `#8b897f` | Metadades sobre superfícies ink (invers d'ink-mute). Mai sobre paper | sobre ink: **5.39:1** |
| `--mark` | `#ffd60a` | **RELLINEU** rere el dada clau. Mai com a color de text. ink dins la banda: **13.40:1** | vs paper: 1.27:1 → n/a (veure nota) |
| `--alert` | `#d6281c` | **SOLO** urgència real <48 h | on-alert: **5.02:1** · sobre paper: **4.52:1** |
| `--on-alert` | `#ffffff` | Text/icones sobre `--alert` | sobre alert: **5.02:1** |
| `--focus` | `= --ink` | Anell de focus en superfícies paper. En superfícies invertides s'usa `--mark` | paper **17.02:1** · ink (mark): **13.40:1** |

**Nota del marcador (1.27:1):** la banda no és text: el contingut que cal
llegir és el text `--ink` de dins (13.40:1). La banda afegeix que el dada és
*el que cal recordar*; el contrast el sosté el text. `--ink-mute` **mai** sobre
`--mark` (4.15:1, no passa).

**Tinta sobre `--alert` = 3.76:1** → només gran text/UI (≥3:1). En text petit,
prohibit: sempre `--on-alert` blanc. (El cartell urgent és blanc sobre vermell.)

### Tipografia — dues famílies, autoalojades

| Rostre | Família | Fitxer fontsource | Uso |
|---|---|---|---|
| DISPLAY / UI | **Archivo Variable** (eix `wdth`) | `@fontsource-variable/archivo/wdth.css` → un sol woff2 amb `wght 100–900` + `wdth 62–125` | Titulars, xifres, etiquetes, botons, sellos |
| TEXT LLARG | **Newsreader Variable** | `@fontsource-variable/newsreader/wght.css` (+ `wght-italic.css`) | Comunicats, propòsit, cos, chat IA |

**Verificació prèvia feta amb fontTools (no cal repetir-la, però sí si es canvia
de font):**

- (a) Archivo: l'arxiu «wdth» conté **ambdós eixos** (pes 100–900 i amplada
  62–125) → un sol `@font-face` permet titulares condensats 800–900 **i** UI a
  100%. Feature **`tnum` present** → **no cal tercera família mono**.
- (b) Cobertura ca/es: `à è é í ò ó ú ç ï ü ñ` i `·` (U+00B7) al subset *latin*;
  `ŀ` (U+0140) al subset *latin-ext* → **«paral·lel» i «paralŀlel» OK** en
  ambdues famílies. (`— – … « » “ ” ¿ ¡` també presents.)
- (c) `tabular-nums` suportat (`tnum`) en ambdues famílies.

**Stacks** (tokens `--font-display` / `--font-serif`):

```
'Archivo Variable', 'Archivo Fallback', sans-serif
'Newsreader Variable', 'Newsreader Fallback', serif
```

**Fallbacks amb mètriques ajustades** (`fonts.css`, calculats amb fontTools +
fórmula de fontaine; CLS ≤ 0,1):

| Fallback local | size-adjust | ascent-override | descent-override | line-gap-override |
|---|---|---|---|---|
| `local('Arial'…)` per Archivo | 98.30% | 89.32% | 21.36% | 0% |
| `local('Times New Roman'…)` per Newsreader | 105.58% | 69.62% | 25.10% | 0% |

**Preload:** com a **màxim 2 woff2** (BaseLayout): `archivo-latin-wdth-normal`
i `newsreader-latin-wght-normal`. `font-display: swap` ve del CSS de
fontsource. Els subsets *vietnamita* mai es descarreguen (unicode-range).

**Escala fluida** (`--step--1` … `--step-6`, 320 → 1440) i usos:

| Token | Rang | Ús |
|---|---|---|
| `--step--1` | 13–14 px | meta, hints, captions, sellos |
| `--step-0` | 17–19 px | cos d'UI, botons, dl del cartell |
| `--step-1` | 20–24 px | entradeta (lede), h4, unitat del cartell |
| `--step-2` | 28–40 px | h3, títols de bloc, data del cartell |
| `--step-3` | 40–64 px | h2 |
| `--step-4` | 56–112 px | h1, titulars de secció |
| `--step-5` | 72–176 px | paraules display grans |
| `--step-6` | 144–384 px | xifres display a sangre (vista completa) |

`--step-6` verificat: 3 dígitos a 320 px = **275 px** ≤ 288 px disponibles.

**Excepció del cartell:** el hero-cartel es compon amb mides **relatives al
seu contenidor** (`--poster-*`, en `cqw`, a tokens.css): `--poster-digit`
(equiv. a step-6), `--poster-word` / `--poster-avui` (step-5), `--poster-unit`,
`--poster-countdown`, `--poster-date` (step-1/2) i `--poster-pad` (equiv.
a `--margin`). Motiu: el cartell ha de muntar igual dins un marc de 390 px en
una pàgina de 1440, o en qualsevol àrea de graella futura; les mides en `vw`
són de viewport i es trenquen quan el component s'encasta. Les mides del
cartell verificades: 3 dígitos a 320 px ≤ 288 px disponibles.

**Pesos i amplada** (Archivo): `--w-poster: 900` + `--wdth-poster: 65%` (xifres
de cartell) · `--w-heading: 800` + `--wdth-heading: 75%` (titulars) ·
`--w-ui: 600` / `--w-ui-strong: 700` + `--wdth-ui: 100%` (UI). Newsreader:
400 cos, 600 strong, itàlica per a citacions.

**Números tabulars** (`font-variant-numeric: tabular-nums`) sempre en: dates,
hores, compte enrere, numeració de comunicats, metadades `--text--meta`.
Mai en prosa (les xifres del cos són proporcionals).

**Mesura del text llarg:** `--measure: 62ch`.

### Espaiat

Base 4: `--space-1…36`. Ritual vertical de secció — **cada secció s'assigna a
un valor i cap veí repeteix el seu** (assignació a §10):

- `--section-xs: 3rem` — secció deliberadament **curta** (subscripció).
- `--section-s: 4.5rem` — seccions còmodes curtes.
- `--section-m: 7rem` — secció estàndard.
- `--section-l: clamp(6rem, 12vw, 11rem)` — secció gran / **invertida a sangre**.

### Rejilla i breakpoints

- 4 col (< 768) · 8 col (≥ 768) · 12 col (≥ 1024). `--gutter` 16/24/24 px,
  `--margin` 16/32/48 px, `--max-w: 1360px` (tokens; les media queries només
  reassignen aquests tokens — les media queries **no** poden llegir variables).
- Breakpoints literals: **768 px · 1024 px · 1440 px**. El menú mòbil segueix
  actiu **fins a 1023 px** (el tall real del menú és 1024, no 768).

### Regles, radis, moviment, toc

- `--rule-heavy: 6px` (tall d'estructura) · `--rule: 2px` (contorns, inputs,
  focus) · `--hairline: 1px` (separacions internes).
- `--radius-ui: 2px` **únic radi permès** (camps i botons) · `--radius-0: 0`
  a tota la resta. **Res de píldores.**
- `--dur-fast: 120ms` (hover/focus) · `--dur-base: 200ms` (canvi d'estat) ·
  `--dur-slow: 640ms` (entrades, si n'hi ha) · `--ease-out` / `--ease-inout`.
- `--tap: 44px` alçada mínima de qualsevol control (WCAG 2.5.8).
- `--focus-offset: 2px`. Reduced-motion: els `--dur-*` passen a `0ms`
  (no cal `!important` enlloc).

---

## 4. Regles del marcador (`--mark`)

1. La banda **subratlla el dada clau**: data, hora, lloc. Res més.
2. **Una sola banda DOMINANT per vista** (la de l'estat actual del cartell /
   de la secció principal). Dins d'una mateixa secció, bandes inline menors
   només si repeteixen *el mateix* dada. **Mai dues bandes competint** entre
   seccions d'una vista.
3. Sempre **farcipla rectangular pla**, mai traç ni ombra. A sangre quan és la
   dominant.
4. Text dins la banda: **sempre `--ink`**. Mai `--ink-mute` dins la banda.
5. `--mark` **mai** com a color de text, ni com a fons de secció sencera.
6. En superfícies invertides (ink), `--mark` també és l'anell de focus.

## 5. Iconografia

- SVG de **traç quadrat, `stroke-width: 2`, `stroke-linecap/linejoin: square`**,
  mida `1em`–`1.5em`. **Cap llibreria d'icones** (ni Heroicons, ni Lucide…).
- Conjunt tancat: menú (3 barres), tancar (×), baixar (↓), extern (↗), punt de
  mapa, fletxa (→), calendari, paper (PDF). Dibuixa-les al fitxer on
  s'usin, com `<svg>` inline.
- **Prohibit** emojis com a icones d'UI.

## 6. Sellos d'estat (els 6 oficials)

| Estat | Tractament (distingeix sense color) | Etiqueta ca / es |
|---|---|---|
| Convocada | Relleno `--ink`, text `--paper` | CONVOCADA / CONVOCADA |
| Urgent (<48 h) | Relleno `--alert`, text `--on-alert` | URGENT / URGENTE |
| En curs | Relleno `--mark`, text `--ink` | EN CURS / EN CURSO |
| Pendent de confirmar | **Borde discontinu** `--ink`, transparent | PENDENT DE CONFIRMAR / PENDIENTE DE CONFIRMAR |
| Finalitzada | **Solo contorno** `--ink-mute`, text `--ink-mute` | FINALITZADA / FINALIZADA |
| Cancel·lada | Contorn `--ink` + **text tachado** | CANCEL·LADA / CANCELADA |

- Les **majúscules estan permeses NOMÉS aquí** (i en cap lloc més: ni eyebrows,
  ni títols, ni botons, ni taules).
- Les dates associades a un estat cancel·lat també van **tachades**.
- En superfície invertida: convocada/pendent/finalitzada/cancel·lada inverteixen
  contorn i text (veure `base.css`); urgent i en curs conserven el seu farcit.

## 7. Motion — què es mou i què no

**Es mou:** hover/focus de controls (`--dur-fast`), canvi d'estat de camps i
botons (`--dur-base`), entrada d'una secció només si aporta (max `--dur-slow`,
opció futura). Sempre `--ease-out` per a aparicions, `--ease-inout` per a
canvis d'estat.

**No es mou mai:** el compte enrere **es substitueix instantàniament** (sense
flip ni animació de dígits: el dada crític no s'amaga), cap parallax, cap
scroll-reveal massiu, cap animació que mou l'objectiu de toc, cap efecte en
bandes de marcador ni sellos. `prefers-reduced-motion` treu tota durada.

## 8. Imatges

- **Sense stock, sense fotos de persones** (i mai de menores). El material
  visual = tipografia, regles, el propi mapa (Leaflet + OSM) i una **imatge OG
  tipogràfica** (text sobre `--paper`, tipus Archivo 900, sense figures).
- Cap decoració que no informi. El mapa i els PDFs són «imatges» del sistema.

## 9. El hero-cartel de estado (element memorable)

Composició **asimètrica** (component `HeroPoster.astro`):

- **Esquerra:** xifres gegants (`--step-6`, wdth 65, pes 900, tabulars) amb
  unitat i compte enrere secundari. Alçada de línia **reservada** (el swap de
  font no mou res).
- **Dreta** (contenidor ≥ 700 px, *container query* — no media query, perquè el
  cartell es compon segons la seva pròpia amplada): sel·lo, dades (dl) i CTA.
- **Peu a sangre:** banda de marcador que **travessa la data**.
- **Màquina d'estats** (`data-state`): `programada` (paper) · `urgent`
  (<48 h, **invertit a `--alert`**, text blanc) · `encurs` (invertit a tinta) ·
  `finalitzada` (ink-mute, solo contorn) · `cancelada` (data tachada) ·
  `sense` (sense xifres, sense sel·lo, sense banda).
- Quan el hero surt de pantalla, una **barra d'estat compacta** el manté
  visible (tanda futura; reservar `--statusbar-h` a tokens quan es construeixi).

## 10. Numeració 01–06 i ritme vertical

- **01–06** és el motiu recurrent: menú, sumari de l'inici, peu. Connecta la
  numeració oficial dels comunicats amb tota la web. Assignació fixa:
  **01 Inici · 02 Calendari de vagues · 03 Comunicats · 04 Mapa de punts ·
  05 Xat amb IA · 06 Contacte.** (Subscripció = banda curta dins l'inici/peu,
  sense número.)
- Ritme vertical de l'inici (exemple d'assignació — cap veí repeteix):
  hero (`--section-s` sota el cartell) → sumari (`--section-s`) → calendari
  (`--section-m`) → **comunicats invertits a tinta (`--section-l`, a sangre)**
  → **subscripció (`--section-xs`, deliberadament curta)** → mapa/contacte
  (`--section-m`).

## 11. Presupostos de rendiment

LCP ≤ 2,5 s · INP ≤ 200 ms · CLS ≤ 0,1 · **JS inicial ≤ 100 KB** (el compte
rere serà un island lleuger; el mapa, lazy). Hosting estàtic gratuït. Dos
woff2 preloadats com a màxim. Cap analytics de tercers.

## 12. Manteniment

Ho edita un estudiant amb ajuda d'un model d'AI: codi llegible, comentat en
català, **sense valors solts**, `CLAUDE.md` explica les regles d'or. CI:
`check:tokens` → `lint` → `typecheck` → `build`.

---

## 13. ANTI-PATRONS (prohibits)

1. Degradats de cap tipus.
2. Ombres (`box-shadow`) de cap tipus.
3. Glassmorphism / backdrop-filter.
4. Radii > 2 px (i res de píldores).
5. Hero centrat amb badge flotant.
6. Grids de tarjetas idèntiques com a únic recurs de composició.
7. Eyebrows en majúscules sobre els títols (majúscules: **només sellos**).
8. Icones genèriques de llibreria o emojis com a icones d'UI.
9. Fotos d'stock, fotos de persones (i mai de menors), il·lustracions decoratives.
10. Colors literals fora de `tokens.css` (el CI ho reprova).
11. Text petit en tinta sobre `--alert` (3.76:1).
12. Dues bandes de marcador competint en una mateixa vista.
13. Animar el compte enrere o qualsevol dada crítica.
14. CTA de captació («uneix-te», «lluita»…) o to partidista.
15. Noms complets de persones o «foto de l'equip».

## 14. Correcciones aprendides

> Cada error visual corregit es anota aquí amb **data, símptoma, causa i regla
> nova**, perquè no es repeteixi. Format:
>
> `YYYY-MM-DD — Símptoma → Causa → Regla.`

- `2026-12-07` — Filet groc de 6 px sota la capçalera → **`--mark` s'havia
  usat com a vora decorativa**, fora de la seva funció (rellineu darrere dada)
  → **Regla: `--mark` només com a farcit darrere un dada clau o com a anell de
  focus en superfícies invertides. Mai com a vora, filet, icona ni text.**
- `2026-12-07` — Les xifres del cartell es trencaven en dues línies dins el
  marc de 390 px de l'espècim (vista a 1440) → les mides fluides
  (`--step-*`) es resolen en **vw de viewport**, però el cartell s'encasta en
  un contenidor més estret → **Regla: els components incrustables (cartell,
  futures peces reutilitzables) es dimensionen amb `cqw` sobre el seu propi
  contenidor, via tokens `--poster-*`. `--step-*` (vw) només per a elements a
  sangre de pàgina.**
- `2026-12-08` — La secció invertida «Propòsit» sortia TOTALMENT NEGRA (text
  invisible) i el banner d'urgència no es veia → s'havia escrit
  `var(--white)`, **que no existeix** (el blanc del sistema és `--on-alert`;
  el text sobre tinta és `--paper`); el focus de camps usava `var(--focus-w)`
  (tampoc existeix) i els radios `var(--radius-1)` (el token és
  `--radius-ui`) → CSS invàlid silenciós → **Regla: `npm run check:tokens`
  valida ara TOTS els `var(--…)` contra tokens.css (més els hex). Cap
  color/valor fora de tokens; i sobre tinta s'escriu `--paper`, sobre alerta
  `--on-alert`.**
- `2026-12-08` — En el calendari, les xifres del dia (`--step-5`) desbordaven
  la columna i tapaven el sel·lo i els camps; a més una fila PASSADA mostrava
  el sel·lo CONVOCADA → **Regla: la columna de data del calendari usa
  `--step-4` (columna 8,5 rem en escriptori) i les dates passades porten
  sel·lo `finalitzada`, mai `convocada`.**
- `2026-12-08` — `?sim=` no arribava mai a les pàgines: Astro 7.4.1 en
  output `static` **no passa query, headers ni cookies** a les pàgines
  prerenderades (verificat: `Astro.url` buit + avís *«not available on
  prerendered pages»*) → **Regla: l'estat del cartell es simula amb
  `CCV_SIM=<estat>` en dev/build (mai a CI/prod); l'etiqueta «SIMULAT» es
  mostra a la barra d'estat quan l'estat ve forçat.**
- `2026-12-08` — L'escala d'espaiat tenia forats (s'usaven `--space-5/7/9/10`
  inexistentes i tot el ritme vertical queia a 0) → **Regla: l'escala és
  completa de `--space-1` a `--space-36` en passes de base 4 px
  (1·0,25rem): s'han afegit 5/7/9/10 = 20/28/36/40 px.**
- `2026-12-08` — Auditoria: `color: var(--mark)` en5 llocs (sumari, índex de
  comunicats, registre, mapa, 404) → text groc sobre paper = **1,27:1** i
  incompliment de §4 (mark = farcit, mai text) → **Regla: el mark només
  pot aparèixer com a `background`/`border`/`outline` darrere una dada;
  `check:tokens` ara FALLA si troba `color|fill: var(--mark)` al codi.**
- `2026-12-08` — Auditoria: la barra d'estat usava `--paper-mute` de fons amb
  text `--ink-soft` = **3,26:1** (paper-mute és el rol «metadades sobre
  superfícies ink», no una superfície) → **Regla: les superfícies clares
  són `--paper`/`--paper-sunk`; barra d'estat → `--paper-sunk`.**
- `2026-12-08` — Auditoria: els ancoratges del calendari quedaven darrere la
  capçalera sticky (destí a 54 px amb capçalera de 58 px) → **Regla: tot
  `[id]` té `scroll-margin-top` ≥ capçalera + aire (80 px); als files del
  calendari, `calc(var(--space-16) + var(--space-4))`.**
- `2026-12-08` — Auditoria: la home no tenia cap `<h1>` (el cartell és
  gràfic) → **Regla: cada pàgina té exactament un h1; si el protagonistes
  visual és gràfic, h1 `u-sr-only` amb el nom de la secció.**

---

## Taula de contrastos (WCAG 2.2) — generada per `npm run check:tokens`

| Parell | RATIO | Mínim | OK | Ús |
|---|---:|---:|:---:|---|
| --ink on --paper | 17.02:1 | 4.5:1 | ✓ | cos i titulars sobre paper |
| --ink on --paper-sunk | 15.40:1 | 4.5:1 | ✓ | text sobre panells |
| --ink-soft on --paper | 10.30:1 | 4.5:1 | ✓ | text secundari |
| --ink-soft on --paper-sunk | 9.32:1 | 4.5:1 | ✓ | text secundari sobre panells |
| --ink-mute on --paper | 5.28:1 | 4.5:1 | ✓ | metadades sobre paper |
| --ink-mute on --paper-sunk | 4.77:1 | 4.5:1 | ✓ | metadades sobre panells |
| --paper on --ink | 17.02:1 | 4.5:1 | ✓ | cos en secció invertida (tinta) |
| --paper-mute on --ink | 5.39:1 | 4.5:1 | ✓ | metadades en secció invertida |
| --ink on --mark | 13.40:1 | 4.5:1 | ✓ | text DINS la banda marcador |
| --on-alert on --alert | 5.02:1 | 4.5:1 | ✓ | text en mode urgència (<48 h) |
| --alert on --paper | 4.52:1 | 4.5:1 | ✓ | alerta COM a text sobre paper |
| --focus on --paper | 17.02:1 | 3:1 | ✓ | anell de focus sobre paper |
| --focus on --paper-sunk | 15.40:1 | 3:1 | ✓ | anell de focus sobre panell |
| --mark on --ink | 13.40:1 | 3:1 | ✓ | focus en superfície invertida (focus→mark) |
| --on-alert on --alert | 5.02:1 | 3:1 | ✓ | contorn/icona sobre alerta |
| --alert on --paper | 4.52:1 | 3:1 | ✓ | vora de banner d'urgència |
| --ink-mute on --paper-sunk | 4.77:1 | 3:1 | ✓ | vora d'input |
| --ink on --alert | 3.76:1 | 3:1 | ✓ | TINTA sobre alerta: gran text/UI **només** |
| --mark on --paper | 1.27:1 | — | n/a | banda vs paper: no és text; el text ink de dins la banda el sosté |

> Aquesta taula s'ha de regenerar (i enganxar aquí) si canvien els tokens:
> `npm run check:tokens`.

## Wireframes

Els wireframes ASCII amb anotacions (mòbil 390 i escriptori 1440) viuen a
[`docs/wireframes.md`](docs/wireframes.md). Són el mapa de les pàgines futures;
qualsevol desviació ha de justificar-se aquí.
