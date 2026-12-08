# Instrucciones para agentes y personas que editan este repositorio

1. **Lee `DESIGN.md` y `src/styles/tokens.css` antes de escribir cualquier
   componente con estilo.** No hay excepciones, ni para «un ajuste pequeño».
2. **Usa solo tokens.** Si falta un valor, añádelo primero a `tokens.css` y
   a `DESIGN.md` (con su motivo), y después úsalo.
3. **Nunca hex literales fuera de `tokens.css`.** El único espejo permitido
   es `src/design/tokens.ts` (para atributos HTML); `npm run check:tokens`
   comprueba que ambos coinciden.
4. **Tras corregir un fallo visual, añade la regla a `DESIGN.md`**
   (sección «Correcciones aprendidas»), para que no se repita.
5. Antes de dar nada por terminado: `npm run verify` (lint, check, tests,
   tokens, contenido y build). Con el build servido: `npm run a11y`
   (cero incidencias graves) y `npm run print` (el comunicado cabe en una
   A4 y el papel no arrastra navegación).

## Mapa rápido

```
src/styles/tokens.css       única fuente de verdad (color, tipo, espacio, rejilla)
src/styles/fonts.css        @font-face + fallbacks con métricas ajustadas
src/styles/base.css         capas reset/tokens/base/components/utilities
src/styles/components.css   componentes base (.btn, .stamp, .mark-band, .poster…)
src/components/             Container, Grid, Button, StatusStamp, MarkBand,
                            Rule, Field, Heading, Text, PosterHero
src/layouts/BaseLayout.astro  lang, hreflang recíproco, OG, skip link, precarga
src/i18n/index.ts           ca (por defecto) y es, tipado: si añades una
                            cadena, TypeScript obliga a traducirla
src/design/tokens.ts        espejo de colores para atributos HTML
scripts/check-tokens.mjs    guardián: hex + espejo + contraste WCAG
src/specimen/sistema.astro  página-espécimen en /ca/_sistema (noindex)
docs/DISENO.md              análisis, wireframes y registro de decisiones
```

## Convenciones de contenido

- Catalán por defecto; castellano completo (nunca traducciones parciales).
- Voz neutral: informar, no captar. Nada de imperativos tipo «uneix-te».
- Comunicados numerados correlativamente, nunca editados en silencio.
- Personas: «Nom + inicial del cognom — curs». Sin fotos de menores.
- Ver `DESIGN.md` §10 antes de escribir cualquier texto visible.
