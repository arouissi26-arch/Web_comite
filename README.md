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

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | servidor de desarrollo |
| `npm run build` | build estático en `dist/` (sin backend) |
| `npm run check` | Astro + TypeScript estricto |
| `npm run lint` | ESLint |
| `npm run check:tokens` | falla si hay hex fuera de `tokens.css`, si el espejo TS diverge o si un contraste no cumple WCAG |
| `npm run shots` | capturas del espécimen a 390 y 1440 (`screenshots/`); requiere Chromium con `libnss3`/`libnspr4` |

El CI (`.github/workflows/ci.yml`) ejecuta en este orden:
`check:tokens → lint → check → build`.

## Estructura

```
src/styles/     tokens.css (única fuente de verdad), fonts.css, reset, base, components
src/components/ Container, Grid, Button, StatusStamp, MarkBand, Rule, Field, Heading, Text, PosterHero
src/layouts/    BaseLayout.astro (lang, hreflang, OG, skip link, precarga de fuentes)
src/i18n/       ca (por defecto) y es, tipado
src/design/     espejo de colores para atributos HTML + cálculo de contraste
src/specimen/   página-espécimen montada en /ca/_sistema
public/fonts/   Archivo y Newsreader (woff2, OFL, autoalojadas)
scripts/        check-tokens.mjs, shot.mjs
```

## Antes de tocar estilos

Lee `DESIGN.md` y `tokens.css`. Solo tokens; si falta un valor, se añade
primero ahí. Ver también [`CLAUDE.md`](CLAUDE.md).

## Idiomas

Catalán por defecto, castellano completo. Rutas `/ca/` y `/es/`, con
`hreflang` recíproco y `x-default` en catalán.
