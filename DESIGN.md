# CCV — contracte del sistema visual

> Àmbit: direcció artística i fonaments del sistema. L’aprovació explícita de l’usuari autoritza ara la implementació de pàgines de servei i preval sobre l’anterior bloqueig d’implementació.

## Concepte: El comunicat subratllat

La protesta és escala i pes tipogràfic: Archivo condensada i molt negra, amb regles de tinta gruixudes. La confiança ve del rigor documental: retícula estable, comunicats numerats, cos de lectura serif, estats inequívocs i registre de canvis visible. El marcador groc assenyala el fet pràctic —data, hora o lloc—, mai una opinió ni una crida.

Es manté la hipòtesi original. La banda groga no és un apunt ni un adorn: és una forma rectangular, sòlida, geomètrica i limitada a una dada per vista. La numeració, les línies i el tractament tipogràfic documental contraresten el risc escolar. No s’utilitza vermell com a color identitari: `--alert` queda reservat a una urgència real de menys de 48 hores.

**Preset més proper:** editorial / Swiss grid, per l’ordre tipogràfic i la retícula. Ens n’allunyem perquè aquest sistema necessita un número de cartell molt més expressiu, una textura de comunicat oficial, estats operatius i un marcador de dada útil; no una revista editorial neutra ni una UI de producte. No és una còpia d’un preset de biblioteca.

## Veu i neutralitat

Català per defecte i castellà disponible; no traduïm de manera que s’alteri el sentit legal. Veu breu, factual, entenedora per alumnat i verificable per famílies i professorat. La comissió informa i fa de mediadora; no és sindicat ni organització política.

- No persuadir, captar, fer campanya ni donar ordres: evitar imperatius com «uneix-te» o «lluita».
- Explicar qui convoca, què se sap, què falta per confirmar i quin procediment ha comunicat el centre.
- Mantenir el propòsit i el procés institucionals amb el redactat aprovat. No atribuir fets a la comissió sense confirmació.
- Membres només com «Nom + inicial del cognom — curs»; mai cognom complet ni fotografia.
- Etiqueta de transparència persistent al xat d’IA, en compliment del requisit indicat de l’article 50.1 del Reglament (UE) 2024/1689.
- Comunicat: número correlatiu, versió i registre de canvis visible. Cap edició silenciosa.
- Urgència real (<48 h): avís global i `--alert`; no tenyir la resta del lloc de vermell.

## Fonts confirmades

Autoallotjament amb `@fontsource-variable`, sense peticions a Google Fonts:

- **Archivo Variable** per cartells, titulars, UI, segells i números. Els fitxers «standard» examinats tenen eixos OpenType `wght` 100–900 i `wdth` 62–125. Per cartell: `wdth` 62–75 i pes 800–900; UI: `wdth` 100 i pes 600–700. S’admeten pesos extrems disponibles.
- **Newsreader Variable** per propòsit, comunicats, xat i lectura llarga. La distribució ofereix `wght` 200–800 i `opsz` 6–72; ús principal 400–500.
- S’han verificat els glifs `à è é í ò ú ç ï ü ñ ·` a la subset llatina i `ŀ` a latin-ext d’ambdues famílies. «l·l» queda al subset llatí bàsic; «ŀl» carrega latin-ext.
- Les dues fonts exposen `tnum` a la taula OpenType GSUB; els dígits d’Archivo també tenen amplades iguals en el fitxer mostrat. Dates i compte enrere declaren `font-variant-numeric: tabular-nums`.
- `font-display: swap`; màxim dues precàrregues (Archivo llatí + Newsreader llatí). Latin-ext només es descarrega quan un glif ho demana. Fallback local mètricament ajustat declarat a `fonts.css`.
- No afegir font mono: no és necessària després de confirmar `tnum`.

## Color: tokens per rol

L’única font de veritat és `src/styles/tokens.css`. Valors sRGB exactes:

| Token | Valor | Funció i ús | Parells principals |
|---|---|---|---|
| `--paper` | `#F4F3EE` | Fons general càlid, no blanc clínic | `--ink` 17.02:1; `--ink-mute` 5.28:1 |
| `--paper-sunk` | `#E9E8E1` | Files alternes, camps i fons secundari | `--ink` 15.40:1; `--ink-mute` 4.77:1 |
| `--ink` | `#11110E` | Text principal, línies, botó i superfície invertida | `--paper` 17.02:1; `--mark` 13.40:1 |
| `--ink-soft` | `#3A3A34` | Text secundari amb contrast elevat | `--paper` 10.30:1 |
| `--ink-mute` | `#66655C` | Metadades només quan manté contrast AA | `--paper` 5.28:1; `--paper-sunk` 4.77:1 |
| `--mark` | `#FFD60A` | Dada clau subratllada / focus en superfície invertida | `--ink` 13.40:1; mai text groc sobre paper |
| `--alert` | `#D6281C` | Només urgència real inferior a 48 h | `--on-alert` 5.02:1; `--ink` 3.76:1 i no apte per a text corrent |
| `--on-alert` | `#FFFFFF` | Text i icones sobre urgència | `--alert` 5.02:1 |
| `--focus` | `var(--ink)` | Anell de focus sobre paper clar | `--paper` 17.02:1; en invertit usar `--mark` 13.40:1 |

Els valors de contrast s’han calculat amb luminància relativa WCAG. Text corrent: mínim 4.5:1. Text gran, UI i focus: mínim 3:1. Per coherència i AA en text petit, el cartell urgent sempre usa blanc sobre vermell; encara que 3.76:1 superi 3:1 per a text gran, tinta sobre vermell no es fa servir.

### Escala de tipus

Els pesos, eixos `wdth`, line-height, tracking, amplades específiques del cartell, offsets del marcador i focus també són tokens semàntics a `tokens.css`; les pàgines i el specimen no inventen valors tipogràfics locals. El fallback separat dels dígits es redueix al 80% perquè els tres zeros mesurats a `wdth 62 / wght 900` mantinguin l’amplada de l’Archivo i càpiguen a 320 px durant `font-display: swap`.

Les escales fluïdes, famílies, variacions i mètriques viuen a tokens/CSS. Usar només les variables, mai mides ad hoc:

| Token | Funció |
|---|---|
| `--step--1` | Metadada, etiqueta llegible, segell |
| `--step-0` | Cos general |
| `--step-1` | Cos llarg ampliat, introducció |
| `--step-2` | Subtítol / bloc de lectura |
| `--step-3` | Títol de secció |
| `--step-4` | Títol gran |
| `--step-5` | Titular de portada / cartell |
| `--step-6` | Xifra del compte enrere; ajustada perquè tres dígits càpiguen a 320 px |

Archivo sempre lidera jerarquia; Newsreader només per lectura sostinguda, no per microetiquetes. Titulars amb `wdth` reduït, tracking ajustat i line-height compacte. En català, comprovar especialment «l·l» i no dividir-la en salts artificials.

## Espai, retícula i composició

Tokens espacials (pas base 4 px):

| Token | Valor | Rol |
|---|---:|---|
| `--space-1` / `--space-2` / `--space-3` / `--space-4` | 4 / 8 / 12 / 16 px | Microseparació, controls i padding base |
| `--space-6` / `--space-8` / `--space-12` | 24 / 32 / 48 px | Separació entre blocs, contingut i canvi de ritme |
| `--space-16` / `--space-24` / `--space-36` | 64 / 96 / 144 px | Espai editorial ampli |
| `--section-xs` / `--section-s` / `--section-m` / `--section-l` | 48 / 72 / 112 / fluid | Ritme vertical deliberat; no uniformitzar les seccions |

| Token | Rol |
|---|---|
| `--grid-gap` | Gutter adaptable entre columnes |
| `--page-gutter` | Marge interior de pàgina a cada breakpoint |
| `--columns` | Recompte de columnes adaptable 4 / 8 / 12 |
| `--content-max` | Topall d’amplada de contingut |
| `--measure` | Mida màxima de línia per a text llarg |
| `--rule-heavy` / `--rule` / `--hairline` | Jerarquia de regla: 6 / 2 / 1 px |
| `--radius-0` / `--radius-ui` | Racó recte; 2 px exclusivament a controls |
| `--dur-fast` / `--dur-base` / `--dur-slow` | Escala de durada per a transicions amb funció |
| `--ease-out` / `--ease-inout` | Easing aprovat |
| `--tap` | Mínim de 44 px per a objectius tàctils |
| `--print-margin-a4` | Marge físic del document A4 en impressió |
| `--map-main-column` / `--map-list-column` / `--map-list-min` | Retícula en paral·lel del mapa i el seu registre a escriptori |


- Espaiat base de 4 px (`--space-*`); seccions tenen quatre ritmes intencionadament diferents. La mostra alterna una secció curta, una inversa a sang i blocs amplis; no repetir un patró uniforme.
- 4 columnes per sota de 768 px, 8 des de 768 px, 12 des de 1024 px. Gutter 16 / 24 / 24 px; marge 16 / 32 / 48 px; ample màxim 1360 px. Valors a tokens; breakpoints literales: 768, 1024 i 1440 px. Menú mòbil fins a 1023 px.
- Mòbil primer: evitar scroll horitzontal i fer que el compte enrere de tres dígits càpiga a 320 px. Accions amb alçada mínima 44 px.
- Hero asimètric: xifra molt gran alineada a l’esquerra; segell, data/hora/lloc i enllaç informatiu en una columna secundària a la dreta a escriptori. En mòbil, el mateix ordre passa a una columna sense centrar el cartellet.
- Quan el cartell surt de pantalla, una barra compacta i no intrusiva pot conservar només l’estat i la dada temporal; no competir amb el contingut.
- Una secció de la pàgina pot anar a sang invertida en `--ink`. Subscripció és curta per decisió editorial i no una altra graella de targetes.

## Marcador, regles i geometria

- Màxim **una banda dominant** de `--mark` per vista; petites repeticions en una llista només si cadascuna marca una dada factual diferent.
- Marcador pla, rectangular, sense textura, ombra, angle ni traç manual. Subratlla una dada concreta (data, hora o lloc), no un títol promocional, marca o CTA.
- Regles: 6 px per divisió principal/cartell, 2 px per agrupació o contorn, 1 px per separador. Evitar afegir línies sense funció.
- Radios: 0 general; 2 px només a camp/botó. Cap pastilla.
- Sense ombres ni degradats; separació per tipografia, bandes planes, regles i espai.

## Segells d’estat

Forma i text identifiquen l’estat sense dependre només del color; etiquetes curtes en majúscules són l’excepció tipogràfica explícita.

| Estat | Tractament |
|---|---|
| Convocada | Segell de tinta plena, text de paper |
| Urgent (<48 h) | Vermell ple, text blanc i context temporal visible |
| En curs | Marcador ple, tinta |
| Pendent de confirmar | Contorn discontinu, fons transparent |
| Finalitzada | Només contorn; text `--ink-mute` |
| Cancel·lada | Tractament neutre; data ratllada i cancel·lació escrita |

## Motion

- Animar només transicions petites d’estat de control, hover/focus, entrada i actualització del compte enrere si el moviment aporta informació. Dura `--dur-fast`, `--dur-base` o `--dur-slow`, amb easing tokenitzat.
- No animar el mapa perquè sigui decoratiu, no fer parallax, no fer números que saltin, no fer auto-scroll ni revelar alertes mitjançant moviment només.
- Respectar `prefers-reduced-motion` amb `--dur-reduced` i scroll sense animació; el contingut i els estats s’han d’entendre sense moviment.
- La barra compacta pot aparèixer en creuar el llindar del hero, sense desplaçar contingut ni causar CLS.

## Iconografia i imatges

- Sense llibreria d’icones. Si cal, SVG de traç quadrat 2 px, coherent amb les regles; formes simples per menú, descàrrega, enllaç extern, punt i fletxa. Etiquetar amb text accessible o `aria-label`.
- Sense imatges d’estoc ni de persones/menors. Sistema visual basat en tipografia, regles, mapa i previsualització OG tipogràfica.
- Mapa amb Leaflet + OpenStreetMap quan es construeixi la secció; no utilitzar tiles comercials amb clau de pagament.

## Accessibilitat i rendiment

Focus de teclat visible i d’alt contrast; skip link, etiqueta associada a cada camp, llengua de document i alternatives recíproques `/ca/` i `/es/`. Cap estat depèn només del color. El xat sempre manté l’avís d’IA.

Objectius: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, JS inicial ≤ 100 KB. HTML estàtic per defecte i només isles puntuals quan calgui. Autoallotjament de fonts; no afegir runtime a contingut estàtic.

## Anti-patrons

- No degradats, ombres, glassmorphism ni radios >2 px.
- No hero centrat amb badge flotant: el cartell és asimètric, alineat a l’esquerra i amb dades ordenades.
- No grids de targetes idèntiques, ni tres iguals per defecte; fer jerarquia amb composició, regla i espai.
- No eyebrows en majúscules damunt dels títols. Les majúscules només en segells i identificadors necessaris.
- No icones genèriques de biblioteca, ni stock, ni fotos de persones.
- No vermell decoratiu, cap text corrent tinta-sobre-alerta, ni groc com a ornament.
- No CTA imperatives de mobilització, falsa urgència o dades inventades.
- No tipografia per defecte ni valors de disseny literals fora dels tokens.

## Correccions apreses

- Quan un `Container.astro` rep una classe visual via `class` del pare, l’element wrapper conserva l’abast d’estils del component Container i no el del pare; les regles visuals d’aquestes classes s’han de declarar amb `:global(.nom-classe)` o dins del propi Container. Validar amb `getComputedStyle` els wrappers crítics (`hero-poster__inner`, `site-header__inner`) abans de donar per bona una captura.
- A 1024–1439 px, mantenir el wordmark i segell a la primera fila i tota la navegació numerada en una segona fila; a partir de 1440 px el conjunt torna a una única fila. Això evita comprimir sis etiquetes llargues dins l’espai restant.
- En el diàleg de pantalla completa, deixar que la llista de sis enllaços ocupi i distribueixi l’altura disponible (`flex` + `space-evenly`) en lloc d’acumular els sis apartats a dalt i deixar mig panell buit.
