# Web de la Comissió de Comunicació de Vagues (CCV)

Web informativa de la comissió de comunicació de vagues d'un institut de
Barcelona. **No** és un sindicat ni una organització política: fa d'enllaç
entre les organitzacions convocants (normalment el Sindicat d'Estudiants) i la
resta de l'alumnat, i mitjança amb la direcció del centre.

- Astro 7 + TypeScript estricte, sortida **estàtica** (hosting gratuït).
- Català (per defecte) i castellà: `/ca/` i `/es/`, `hreflang` recíproc.
- Mobile-first. Sin frameworks de UI, sin Tailwind: CSS pla amb capes i tokens.

## Web publicada

**https://arouissi26-arch.github.io/Web_comite/ca/** (castellano:
`/Web_comite/es/`). Se publica desde `main` con
`.github/workflows/pages.yml`: build con `BASE_PATH=/Web_comite`, `.nojekyll`
y despliegue a GitHub Pages.

El sitio vive en un subdirectorio, no en la raíz del dominio. El prefijo se
aplica en un solo sitio (`pathFor()` lee `import.meta.env.BASE_URL`), así que
un enlace nuevo no puede olvidarse de él; `astro.config.mjs` prefija además
los activos `/_astro/` y el redirect de la raíz. `robots.txt` y el sitemap se
generan en el build con el origen real.

Para reproducir el build de Pages en local:

```bash
PUBLIC_SITE_URL=https://arouissi26-arch.github.io BASE_PATH=/Web_comite \
  npx astro build
# y servir dist/ dentro de una carpeta llamada Web_comite/
```

## Estat: tanda 2 (web construïda, pendent d'aprovació)

Hecho: las siete secciones en catalán **y** castellano, las páginas legales, la
404, el sitemap con alternados y una imagen OG por idioma. Los datos de ejemplo
están marcados como tales y el build avisa (o falla, con `CCV_STRICT=1`).

Rutas: `/ca/` · `/ca/calendari/` · `/ca/comunicats/` (+ ficha por número) ·
`/ca/mapa/` · `/ca/xat/` · `/ca/contacte/` · `/ca/subscripcio/` · `/ca/qui-som/`
· `/ca/privacitat/` · `/ca/avis-legal/` · `/ca/registre-de-canvis/` · `/404.html`.
El castellano replica con sus nombres de ruta (`/es/calendario/`, …).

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
| `npm run test`            | tests del estado del cartel y del formato de fecha (27)     |
| `npm run check:content`   | numeración correlativa + registro de cambios + traducciones |
| `npm run build:sim`       | build con las rutas de simulación de estado (revisión)      |
| `npm run og`              | regenera `og-ca.png` y `og-es.png`                          |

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

## Revisar los estados del cartel

El cartel de portada tiene seis estados y solo uno ocurre «hoy». Para verlos sin
tocar datos ni la fecha del sistema:

```bash
npm run build:sim && npm run preview
# /ca/simulacio/programada/  /ca/simulacio/urgent/  /ca/simulacio/en-curs/
# /ca/simulacio/finalitzada/ /ca/simulacio/cancellada/ /ca/simulacio/sense/
```

Con `npm run build` normal **estas rutas no existen**: producción no puede
servir una simulación por accidente. Las capturas del bucle de corrección están
en `capturas/final/`.

## Lo que se ha comprobado (no estimado)

Chromium 158 headless sobre el build real: cero desbordes a 320/390/768/1024/1440
en 22 páginas (ca y es), cero fallos de contraste contando superficies
invertidas, cero objetivos táctiles por debajo de 44 px (con las excepciones «en
línea» que marca WCAG 2.2 · 2.5.8, declaradas en el marcado) y un solo `h1` por
página. El PDF del comunicado 3 sale en **una** página A4 sin cabecera ni pie.
Los detalles, en `DESIGN.md` §14.

Para ejecutar la verificación de accesibilidad en un entorno sin navegador de
Playwright: `CCV_CHROME=/ruta/a/chromium CCV_BASE=http://localhost:4321 npm run a11y`.

## Pendiente de decisión

Dominio real, correo genérico, si el chat IA arranca simulado o con API, y si
los comunicados se editan como `.md` en el repo. Ver `DESIGN.md` §13.
