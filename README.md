# Web de la CCV · Comissió de Comunicació de Vagues

Web informativa de la comisión de comunicación de huelgas de un instituto de
secundaria de Barcelona. **No es un sindicato ni una organización política y no
convoca huelgas**: informa de las convocatorias de otras entidades y de los
procedimientos del centro.

- Stack: **Astro 7** + **TypeScript estricto**, CSS plano por capas, salida 100 % estática.
- Idiomas: català (por defecto) y castellano, en `/ca/` y `/es/` con hreflang recíproco.
- Presupuestos: LCP ≤ 2,5 s · INP ≤ 200 ms · CLS ≤ 0,1 · JS inicial ≤ 100 KB.

## Empezar

```bash
npm install
npm run dev        # http://localhost:4321/ca/_sistema/
```

La página-espécimen de diseño está en **`/ca/_sistema/`** (noindex, fuera del sitemap).

## Comandos

| Comando                | Qué hace                                                                   |
| ---------------------- | -------------------------------------------------------------------------- |
| `npm run dev`          | Servidor de desarrollo en `0.0.0.0:4321`                                   |
| `npm run build`        | Genera `dist/` (incluye sitemap, sin `_sistema`)                           |
| `npm run check:tokens` | **Guardian del diseño**: hex fuera de tokens, contraste AA, tokens muertos |
| `npm run check`        | Tipos y plantillas (`astro check`)                                         |
| `npm run lint`         | ESLint + Prettier                                                          |
| `npm run verify`       | Tokens + tipos + lint + build (lo que corre el CI)                         |

## Antes de cambiar nada visual

Lee **`DESIGN.md`**. Es un contrato: concepto, tokens por rol, reglas de uso del
marcador, estados, motion, anti-patrones y un registro de correcciones.
Y `AGENTS.md` si vas a tocar código con una IA.

## Estructura

```
src/
  styles/        tokens.css (única fuente de verdad), reset, base, fonts, components
  components/
    ui/          Container, Grid, Button, Rule, MarkBand, StatusStamp, Field…
    hero/        HeroCartell (el cartel de estado)
    site/        SiteHeader + menú móvil
  layouts/       BaseLayout (lang, hreflang, meta, skip link)
  lib/           strike.ts (máquina de estados), states.ts, site.ts (datos)
  i18n/          ca.ts, es.ts, index.ts (sin librería de i18n en cliente)
  pages/         rutas
public/fonts/    Archivo y Newsreader variable (OFL), subsets latin + latin-ext
scripts/         check-tokens.mjs, gen-og.mjs, sitemap.mjs
```

## Licencia de las fuentes

Archivo y Newsreader: SIL Open Font License 1.1 (ver `LICENSES.md`).
