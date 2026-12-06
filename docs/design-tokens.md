# Tabla de tokens de diseño (sección 6.1) — Fase 0

Fuente única de verdad: `src/design/tokens.css`. Cambiar un color o la
tipografía = editar solo ese archivo.

Decisiones:

- **Primario combativo** `#B42318` (rojo boletín): único acento fuerte.
  Nada de gradientes lila-azul.
- **Institucional serio** `#1B2A4A` (azul marino): cabeceras, footer,
  botones secundarios.
- **Neutros**: papel cálido `#FAF6EF` + tinta `#1A1714` (editorial).
- **Estados de vaga**: color + icono + texto siempre (WCAG 1.4.1).
  Nunca solo color.
- **Modo oscuro**: SÍ, porque los ratios cumplen AA en ambos temas
  (respuesta del cliente a P14: «si queda bien, claro y oscuro»).
  Si una futura comprobación fallara, se retira el tema oscuro
  tocando solo `tokens.css` (ver SUPUESTOS.md).

Ratios calculados con la fórmula WCAG 2.x de luminancia relativa
(script de cálculo ejecutado en la Fase 0; resultados reproducibles
con cualquier calculadora de contraste introduciendo estos hex).

## Tema claro

| Token | Valor hex | Uso | Fondos donde se usa | Ratio de contraste calculado | ¿Cumple AA (≥4,5:1 texto)? |
|---|---|---|---|---|---|
| `--color-primary` | `#B42318` | Acento, enlaces, CTA principal (texto) | Blanco / papel | 6,57:1 sobre blanco | Sí |
| `--color-on-primary` sobre `--color-primary` | `#FFFFFF` sobre `#B42318` | Texto de botón primario | `#B42318` | 6,57:1 | Sí |
| `--color-primary-hover` | `#912018` | Hover CTA (blanco encima) | `#912018` | 8,66:1 | Sí |
| `--color-institutional` | `#1B2A4A` | Cabecera, footer, botón secundario | Blanco / papel | 14,22:1 sobre blanco | Sí |
| `--color-on-institutional` | `#FFFFFF` sobre `#1B2A4A` | Texto sobre institucional | `#1B2A4A` | 14,22:1 | Sí |
| `--color-ink` | `#1A1714` | Texto principal | Papel `#FAF6EF` | 16,57:1 | Sí |
| `--color-ink` | `#1A1714` | Texto principal | Blanco | 17,85:1 | Sí |
| `--color-ink-muted` | `#57534E` | Texto secundario, metadatos | Papel `#FAF6EF` | 7,08:1 | Sí |
| `--color-state-convocada-text` | `#7A3E00` sobre `#FDEBD0` | Etiqueta «Convocada» (+ icono) | `#FDEBD0` | 7,14:1 | Sí |
| `--color-state-confirmada-text` | `#14532D` sobre `#DCF2E3` | Etiqueta «Confirmada» (+ icono) | `#DCF2E3` | 7,75:1 | Sí |
| `--color-state-cancelada-text` | `#8B1E1E` sobre `#FBE3E3` | Etiqueta «Cancel·lada» (+ icono) | `#FBE3E3` | 7,47:1 | Sí |
| `--color-state-finalitzada-text` | `#3F3F46` sobre `#E9E7E2` | Etiqueta «Finalitzada» (+ icono) | `#E9E7E2` | 8,45:1 | Sí |

## Tema oscuro

| Token | Valor hex | Uso | Fondos donde se usa | Ratio de contraste calculado | ¿Cumple AA (≥4,5:1 texto)? |
|---|---|---|---|---|---|
| `--color-ink` (dark) | `#F5F0E8` | Texto principal | `#161310` | 16,31:1 | Sí |
| `--color-ink-muted` (dark) | `#C9C2B4` | Texto secundario | `#161310` | 10,45:1 | Sí |
| `--color-primary` (dark) | `#FF7A6B` | Acento, enlaces | `#161310` | 7,27:1 | Sí |
| `--color-institutional` (dark) | `#A9BEE8` | Enlaces institucionales | `#161310` | 9,89:1 | Sí |
| `--color-state-convocada-text` (dark) | `#FFC46B` sobre `#3A2A12` | Etiqueta «Convocada» (+ icono) | `#3A2A12` | 8,79:1 | Sí |
| `--color-state-confirmada-text` (dark) | `#7EE2A8` sobre `#123524` | Etiqueta «Confirmada» (+ icono) | `#123524` | 8,54:1 | Sí |
| `--color-state-cancelada-text` (dark) | `#FF9A94` sobre `#3D1717` | Etiqueta «Cancel·lada» (+ icono) | `#3D1717` | 7,73:1 | Sí |
| `--color-state-finalitzada-text` (dark) | `#C9C2B4` sobre `#2A2723` | Etiqueta «Finalitzada» (+ icono) | `#2A2723` | 8,39:1 | Sí |

## Tipografía y parrilla (secciones 6.2 y 6.3)

| Elemento | Valor | Nota |
|---|---|---|
| Display (H1-H3) | Fraunces 600/700, self-hosted woff2, subset `latin-ext` | Editorial de boletín; soporte ç, ŀl, acentos |
| Texto/UI | Archivo 400/500/600/700, self-hosted woff2, subset `latin-ext` | Grotesca seria y legible en móvil |
| `font-display` | `swap` (por defecto en los CSS de Fontsource) | Sin FOIT bloqueante |
| H1 / H2 / H3 / cuerpo / pequeño | `clamp()` en `tokens.css` (`--text-h1` … `--text-small`) | Fluida 320px → desktop |
| Medida de línea | `68ch` máx. (`--measure`) | 45-75 caracteres |
| Interlineado cuerpo | `1.6` (`--leading-body`) | ≥ 1,5 exigido |
| Espaciado | Múltiplos de 4/8px (`--space-1` … `--space-24`) | — |
| Parrilla | 4 columnas móvil / 12 desktop, contenedor 1200px | Breakpoints: 40rem, 64rem (uso en componentes) |

Breakpoints documentados: móvil-first desde 320px; `≥40rem` (640px)
ajustes intermedios; `≥64rem` (1024px) parrilla desktop y padding mayor.
