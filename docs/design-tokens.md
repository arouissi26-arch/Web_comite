# Tokens de disseny — Fase 0

La paleta és pròpia de la comissió; no imita ni atribueix cap logotip o color al centre. El tema clar és el valor inicial. El tema fosc usa els mateixos rols semàntics; de moment segueix la preferència del sistema i es podrà fixar via `data-theme` quan es construeixi el selector. Estats de vaga sempre porten icona i etiqueta textual: el color mai no n'és l'únic senyal.

## Colors i contrast WCAG

Ratios calculats amb la fórmula de luminància relativa WCAG 2.x. Les combinacions de text normal compleixen AA (mínim 4,5:1); els colors d'estat també superen el llindar sobre el seu fons assignat. Les proves finals de contrast s'han de repetir després de canvis de tokens i amb components reals.

| Token                   | Valor hex (clar / fosc) | Ús                                  | Fons de comprovació   |         Ratio | Compleix AA (≥4,5:1)? |
| ----------------------- | ----------------------- | ----------------------------------- | --------------------- | ------------: | --------------------- |
| `--color-brand`         | `#B42318` / `#FF8A80`   | Acció principal, enllaços i accent  | `#FFFFFF` / `#18232D` |   6,57 / 6,98 | Sí                    |
| `--color-institutional` | `#142B3A` / `#D7E3EC`   | Capçaleres, elements institucionals | `#FFFFFF` / `#18232D` | 14,62 / 12,21 | Sí                    |
| `--color-ink`           | `#17212B` / `#F3F5F7`   | Text principal                      | `#F7F5F2` / `#18232D` | 14,97 / 14,59 | Sí                    |
| `--color-ink-muted`     | `#52606D` / `#B7C4CF`   | Text secundari                      | `#F7F5F2` / `#18232D` |   5,93 / 8,97 | Sí                    |
| `--color-canvas`        | `#F7F5F2` / `#101820`   | Fons de pàgina                      | —                     |     No aplica | No és text            |
| `--color-surface`       | `#FFFFFF` / `#18232D`   | Targetes i camps                    | —                     |     No aplica | No és text            |
| `--color-line`          | `#D6DDE3` / `#3D4C59`   | Separadors i vores                  | —                     |     No aplica | No és text            |
| Estat `convocada`       | `#9A3412` / `#F0A378`   | Etiqueta + icona                    | `#FFF7ED` / `#33271F` |   6,88 / 7,04 | Sí                    |
| Estat `confirmada`      | `#166534` / `#8BD4A6`   | Etiqueta + icona                    | `#ECFDF3` / `#1C3026` |   6,76 / 8,04 | Sí                    |
| Estat `cancel·lada`     | `#991B1B` / `#FF9B9B`   | Etiqueta + icona                    | `#FEF2F2` / `#382326` |   7,60 / 7,25 | Sí                    |
| Estat `finalitzada`     | `#334155` / `#AFC6FF`   | Etiqueta + icona                    | `#F1F5F9` / `#222C3B` |   9,45 / 8,28 | Sí                    |

Els ratios dels estats foscos s'han calculat amb els fons de token corresponents, i s'han de tornar a verificar si canvien els tokens o els components.

## Tipografia

- `Source Sans 3` variable (arxius fontsource `@fontsource-variable/source-sans-3` 5.3.2), servida localment com WOFF2 (`latin` + `latin-ext`), `font-display: swap`; cobreix caràcters del català com ç i ŀl. Els fitxers i la llicència SIL OFL s'inclouen a `public/fonts/`.
- Fallback: Segoe UI, Arial, sans-serif. No es contacta cap CDN de fonts.
- H1/H2/H3, cos i text petit usen `clamp()`; el text corrent té interlineat 1,6 i una amplada màxima de 68ch.

## Espaiat, graella i breakpoints

- Escala d'espai en salts de 4/8 px: 4, 8, 12, 16, 24, 32, 48, 64 i 96 px.
- Mòbil primer des de 320 px; marge lateral fluida; disseny previst de 4 columnes en mòbil i 12 en escriptori.
- Breakpoint de referència per a l'escriptori: 768 px; les pàgines concretes ajustaran el patró segons contingut.
- Mesura màxima de contingut: 72rem.

## Interacció

- Accent vermell intens, estructura editorial i sense gradients decoratius.
- Focus visible de 3 px, objectiu mínim tàctil de 44 px als controls.
- Transicions de 220 ms amb easing estàndard; `prefers-reduced-motion` elimina animacions/transicions no essencials.
- Mode fosc: tokens separats, seleccionables via `data-theme="dark"`; preferència de sistema si no hi ha selecció. El commutador accessible s'incorporarà amb la navegació.
