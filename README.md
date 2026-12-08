# Web de la CCV — Comissió de Comunicació de Vagues

Web informativa de la comissió de comunicació de vagues d'un institut de
secundària de Barcelona. **No és un sindicat ni una organització política:**
la seva funció és fer d'enllaç informatiu entre les organitzacions que
convoquen vaga (normalment el Sindicat d'Estudiants) i l'alumnat.

> Estat: **tanda 1 completada** — direcció d'art i sistema de disseny.
> Encara no hi ha pàgines finals. Contracte visual: [`DESIGN.md`](DESIGN.md).
> Razonamiento y wireframes: [`docs/DISENO.md`](docs/DISENO.md).

## Arrancar

```bash
npm install
npm run dev        # http://localhost:4321
```

Espécimen del sistema (noindex, fuera del sitemap):
**http://localhost:4321/ca/_sistema/**

## Comandos

| Comando                | Qué hace                                                                                                         |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `npm run dev`          | servidor de desarrollo                                                                                           |
| `npm run build`        | build estático en `dist/` (sin backend)                                                                          |
| `npm run check`        | Astro + TypeScript estricto                                                                                      |
| `npm run lint`         | ESLint                                                                                                           |
| `npm run check:tokens` | falla si hay hex fuera de `tokens.css`, si el espejo TS diverge o si un contraste no cumple WCAG                 |
| `npm run shots`        | capturas a los anchos que se indiquen (`node scripts/_shoot.mjs /ca/ casa 390 1440`); requiere Chromium          |
| `npm run shots:flow`   | capturas de estados interactivos: menú abierto, xat con respuesta, errores del formulario, mapa, barra de estado |
| `npm run perf`         | mide JS por página (gzip), LCP, CLS e interacción sobre el build servido                                         |
| `npm run a11y`         | auditoría axe-core (WCAG 2.1 A/AA) sobre el build servido; falla si queda algún problema grave                   |
| `npm run print`        | genera el PDF A4 de un comunicado y comprueba que nav, footer y botones desaparecen en papel                     |
| `npm run og`           | regenera `public/og-ca.png` y `public/og-es.png` (1200×630, tipográficas, desde `tokens.css`)                    |
| `npm run test`         | tests puros (máquina de estados del cartel, lógica del xat)                                                      |
| `npm run verify`       | lint → check → test → check:tokens → check:content → build (lo que corre el CI)                                  |

El CI (`.github/workflows/ci.yml`) ejecuta `npm run verify`.

`shots`, `shots:flow`, `perf`, `a11y` y `print` miden el **build servido**, no el
código fuente: antes hay que compilar y servir (`npm run build` y luego
`npx serve dist -l 4321`, o cambiar `BASE_URL`). `a11y` y `print` necesitan
Chromium; si no está disponible fallan con un mensaje, no en silencio.

## Estructura

```
src/pages/      [lang]/index.astro (home), [lang]/[seccio].astro (despachador),
                [lang]/[seccio]/index.astro + [num].astro (comunicados), 404, / → /ca/
src/sections/   cuerpo de cada página como componente (Home, Calendari, ComunicatsIndex,
                ComunicatDetall, Mapa, Xat, Contacte, Subscripcio, QuiSom, Privacitat,
                AvisLegal, Canvis)
src/styles/     tokens.css (única fuente de verdad), fonts.css, reset, base, components
src/components/ Header, Menu, UrgencyBanner, StatusBar, Footer, HeroPoster, Summary,
                ReleaseSheet, PurposeSection, Button, MarkBand, StatusStamp, Rule…
src/islands/    SubscribeForm, MapIsland (Leaflet, client:visible), Chat
src/layouts/    BaseLayout.astro (lang, hreflang, canonical, OG, precarga de fuentes)
src/lib/        hero-state (+test), chat (+test), content, simulation
src/i18n/       ca (por defecto) y es, tipado
src/design/     routes.ts (única fuente de slugs), site-config, strike-state, tokens
src/content/    vagues y comunicats (zod), _plantillas/
src/specimen/   página-espécimen montada en /ca/_sistema
public/fonts/   Archivo y Newsreader (woff2, OFL, autoalojadas)
scripts/        check-tokens, content-check, _shoot, _flow, _perf, _a11y, _print, og
```

### Por qué las páginas viven en `src/sections/`

Cada sección tiene un slug distinto por idioma (`/ca/calendari` ↔
`/es/calendario`) y Astro deriva la URL del nombre del archivo. Con un
archivo por página, el castellano salía con slugs catalanes. Ahora hay un
despachador (`src/pages/[lang]/[seccio].astro`) que resuelve el slug desde
`src/design/routes.ts` y renderiza el componente de `src/sections/`. Un slug
inexistente en un idioma da 404, nunca una página catalana en URL castellana.

## Antes de tocar estilos

Lee `DESIGN.md` y `tokens.css`. Solo tokens; si falta un valor, se añade
primero ahí. Ver también [`CLAUDE.md`](CLAUDE.md).

## Idiomas

Catalán por defecto, castellano completo. Rutas `/ca/` y `/es/`, con
`hreflang` recíproco y `x-default` en catalán.
