# Web de la Comissió de Comunicació de Vagues (CCV)

Web informativa de la comissió de comunicació de vagues d'un institut de
Barcelona. **No** és un sindicat ni una organització política: fa d'enllaç
entre les organitzacions convocants (normalment el Sindicat d'Estudiants) i la
resta de l'alumnat, i mitjança amb la direcció del centre.

- Astro 7 + TypeScript estricte, sortida **estàtica** (hosting gratuït).
- Català (per defecte) i castellà: `/ca/` i `/es/`, `hreflang` recíproc.
- Mobile-first. Sin frameworks de UI, sin Tailwind: CSS pla amb capes i tokens.

## Estat: tanda 1 (direcció d'art + sistema de disseny)

Hecho: tokens, tipografía autoalojada, componentes base, layout, i18n mínimo y
la página espécimen `/ca/_sistema/`. **No hay páginas finales todavía**: se
construyen en la tanda 2, después de la aprobación del sistema.

## Puesta en marcha

```bash
npm install
npm run dev        # http://localhost:4321/ca/_sistema/
npm run ci         # tokens + formato + tipos + build + presupuesto
```

Requiere Node ≥ 22.23.4 (lo exige Astro 7).

## Comandos

| Comando                   | Qué hace                                                    |
| ------------------------- | ----------------------------------------------------------- |
| `npm run dev`             | servidor de desarrollo                                      |
| `npm run build`           | build estático en `dist/`                                   |
| `npm run preview`         | sirve `dist/`                                               |
| `npm run check:tokens`    | falla si hay hex fuera de `tokens.css`; verifica contrastes |
| `npm run typecheck`       | TypeScript estricto + Astro check                           |
| `npm run lint` / `format` | Prettier                                                    |
| `npm run budget`          | presupuesto de peso (JS ≤ 100 KB, CSS ≤ 40 KB)              |
| `npm run a11y`            | contraste real, foco, objetivos táctiles y desbordes        |
| `npm run shots`           | capturas del espécimen a 390 y 1440 (necesita `preview`)    |
| `npm run og`              | regenera `public/og/og-default.png`                         |

## Dónde está cada cosa

```
DESIGN.md                  ← contrato visual. Se lee antes de tocar nada.
CLAUDE.md / AGENTS.md      ← reglas para quien mantenga el código con IA.
src/styles/tokens.css      ← única fuente de verdad de color, tipo, espacio.
src/styles/{reset,base,fonts,poster}.css
src/components/ui/         ← Container, Button, StatusStamp, MarkBand, Rule, Field…
src/components/poster/      ← StatusPoster (el cartell d'estat)
src/layouts/BaseLayout     ← documento, hreflang, OG, skip link
src/i18n/ui.ts             ← textos ca/es (el tipo falla si falta una clave)
src/pages/ca/[sistema]/    ← página espécimen (noindex, fuera del sitemap)
docs/analisis.md           ← por qué esta dirección de arte y no otra
docs/wireframes.md         ← wireframes ASCII con medidas
docs/fuentes.md            ← por qué estas fuentes y cómo se generaron
docs/sistema-contraste.md  ← tabla de contrastes (generada)
scripts/check-tokens.mjs   ← el guardián del sistema
scripts/check-a11y.mjs     ← contraste medido sobre el render real
.github/workflows/ci.yml   ← CI: tokens + tipos + build + peso + a11y
```

## Lo que se ha comprobado (no estimado)

Chromium 158 headless sobre el build real: cero desbordes a 320/390/768/1024/1440,
cero fallos de contraste contando superficies invertidas, cero objetivos táctiles
por debajo de 44 px y un solo `h1` por página. Los detalles, en `DESIGN.md` §14.

## Pendiente de decisión

Dominio real, correo genérico, si el chat IA arranca simulado o con API, y si
los comunicados se editan como `.md` en el repo. Ver `DESIGN.md` §13.
