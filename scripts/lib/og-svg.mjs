/**
 * scripts/lib/og-svg.mjs — fuente única de la tarjeta social (SVG).
 *
 * Se usa desde dos sitios:
 *  · scripts/gen-og.mjs     → calcula la versión de paleta y la publica.
 *  · scripts/render-og.mjs  → lo rasteriza a PNG con un navegador (tarea manual).
 *
 * No se escribe ningún .svg en `public/`: la tarjeta se sirve como PNG y el SVG
 * intermedio no tiene por qué viajar al hosting. Antes sí se publicaba, y el
 * sitio acababa con un archivo que ningún metadato referenciaba.
 */
import { createHash } from 'node:crypto';

/** Extrae los hex del bloque @palette de tokens.css. Cero hex a mano. */
export function paletteFrom(tokensCss, required = ['--paper', '--ink', '--mark', '--ink-mute']) {
  const block = tokensCss.split('BLOQUE @palette')[1].split('FIN BLOQUE')[0];
  const palette = {};
  for (const line of block.split('\n')) {
    const m = line.match(/^\s*(--[\w-]+)\s+(#[0-9A-Fa-f]{3,8})\s*$/);
    if (m) palette[m[1]] = m[2];
  }
  for (const t of required) {
    if (!palette[t]) throw new Error(`[og] Falta ${t} al bloque @palette de tokens.css`);
  }
  return palette;
}

/**
 * Hash de la paleta RESUELTA (todos los hex declarados en :root), no del bloque
 * de documentación. El bloque @palette es una copia legible para humanos; si
 * alguien cambia `--mark` en :root sin tocar la copia, la imagen OG seguiría
 * usando el color viejo. Hashear el comentario daba falsos "al día".
 */
export function paletteVersion(tokensCss) {
  const pairs = [...tokensCss.matchAll(/(--[\w-]+)\s*:\s*(#[0-9A-Fa-f]{3,8})\s*;/g)]
    .map((m) => `${m[1]}=${m[2].toUpperCase()}`)
    .sort();
  return createHash('sha256').update(pairs.join('\n')).digest('hex').slice(0, 12);
}

/* La tarjeta usa sólo la tipografía del proyecto y la paleta. El texto va en
   caja natural: el contrato (DESIGN.md §4) reserva las MAYÚSCULAS a los sellos
   de estado, y una tarjeta social con versalitas de titular lo incumplía. */
export function buildOgSvg(p) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="CCV · Comissió de Comunicació de Vagues">
  <rect width="1200" height="630" fill="${p['--paper']}"/>
  <rect x="0" y="0" width="1200" height="18" fill="${p['--ink']}"/>
  <text x="72" y="104" font-family="Archivo" font-size="26" font-weight="700" fill="${p['--ink-mute']}">Comissió de Comunicació de Vagues</text>
  <rect x="72" y="132" width="1056" height="6" fill="${p['--ink']}"/>
  <text x="72" y="336" font-family="Archivo" font-size="168" font-weight="900" font-stretch="62%" letter-spacing="-6" fill="${p['--ink']}">Vaga</text>
  <rect x="72" y="356" width="700" height="150" fill="${p['--mark']}"/>
  <text x="72" y="474" font-family="Archivo" font-size="150" font-weight="900" font-stretch="62%" letter-spacing="-5" fill="${p['--ink']}">estudiantil</text>
  <text x="72" y="576" font-family="Archivo" font-size="23" font-weight="700" fill="${p['--ink']}">Informació clara, veraç i actualitzada</text>
  <text x="1128" y="576" text-anchor="end" font-family="Archivo" font-size="23" font-weight="700" fill="${p['--ink-mute']}">ccv.example.org</text>
</svg>
`;
}
