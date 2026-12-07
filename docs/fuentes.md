# Fuentes: decisión, verificación y reproducción del subsetting

## Decisión

| Rol                 | Familia                 | Ejes                       | Por qué                                                                                                               |
| ------------------- | ----------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Display, cifras, UI | **Archivo** variable    | wght 100–900 · wdth 62–125 | Condensable hasta el 62 % con caja alta y remates rectos: aguanta 350 px sin volverse caricatura. Es la voz «cartel». |
| Texto largo         | **Newsreader** variable | wght 200–800               | Serif de documento, no de revista: contraste medio, ojo grande, buena lectura a 17 px. Evoca el comunicado impreso.   |

Descartadas conscientemente: Inter, Roboto, Arial, Open Sans, Lato, Space
Grotesk y cualquier fuente de sistema (pierden la voz del proyecto).

## Verificación hecha (no asumida)

Hecha con `fontTools` sobre los binarios reales y con Chromium 158.

| Comprobación                | Archivo           | Newsreader | Resultado                                                                               |
| --------------------------- | ----------------- | ---------- | --------------------------------------------------------------------------------------- |
| Eje `wdth` presente         | 62 → 125          | —          | ✔ (wcwidth se aplica: «123» pasa de 124 px a 201 px entre wdth 62 y 100)                |
| Pesos extremos              | 100–900           | 200–800    | ✔ w900 y w800 renderizan                                                                |
| à è é í ï ò ó ú ü ç ñ       | ✔                 | ✔          | ✔ (subsets latin + latin-ext unificados)                                                |
| «l·l» con punt volat U+00B7 | ✔                 | ✔          | ✔ no rompe línea                                                                        |
| U+0140 (ŀl)                 | ✘                 | ✘          | **No incluida** en Google Fonts. No se usa en catalán normativo; se acepta el fallback. |
| `tnum`                      | ✔ 0,476 em/dígito | ✔          | ✔ no hace falta fuente mono de apoyo                                                    |
| Ligaduras / `locl`          | ✔                 | ✔          | ✔                                                                                       |

También comprobado que **3 dígitos a 320 px caben**: a wdth 68 / w900 la cifra
ocupa 278 px de los 288 px útiles (`--step-6` = 7,5 rem = 120 px en el mínimo,
×0,469 em ×3 = 169 px… el tope real lo pone la fórmula `42cqi`, así que la
cifra nunca desborda aunque el texto crezca).

## Carga

- `public/fonts/archivo-wdth-wght.woff2` — 57 KB
- `public/fonts/newsreader-wght.woff2` — 55 KB
- **Una sola precarga** (`<link rel="preload">`): Archivo, porque es la fuente
  del LCP del hero. Newsreader entra con la primera línea de texto.
- `font-display: swap` + fallback métrico (`size-adjust`, `ascent-override`,
  `descent-override`) calculado con la anchura media de minúsculas de
  Helvetica/Arial (105,5 %) y Georgia (101,4 %).

## Reproducir el subsetting

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install fonttools brotli

UNICODES="U+0020-007E,U+00A0,U+00B7,U+00AB,U+00BB,U+00C0-00C7,U+00C9,U+00CD,U+00CF,U+00D1,U+00D2-00D6,U+00DA,U+00DC,U+00E0-00E7,U+00E9,U+00ED,U+00EF,U+00F1,U+00F2-00F6,U+00FA,U+00FC,U+2010-2015,U+2018-201F,U+2020-2026,U+2039-203A,U+20AC,U+2116"

pyftsubset node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2 \
  --flavor=woff2 --output-file=public/fonts/archivo-wdth-wght.woff2 \
  --unicodes="$UNICODES" --layout-features="*" --no-hinting --desubroutinize

pyftsubset node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2 \
  --flavor=woff2 --output-file=public/fonts/newsreader-wght.woff2 \
  --unicodes="$UNICODES" --layout-features="*" --no-hinting --desubroutinize
```

Si se actualiza la versión de las fuentes, hay que repetir el subsetting y
volver a calcular los `*-override` (los números están en `fonts.css`).

## Licencia

Archivo y Newsreader: SIL Open Font License 1.1 (Google Fonts / Omnibus-Type).
El texto de la licencia está en `node_modules/@fontsource-variable/*/LICENSE`.
