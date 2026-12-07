/**
 * scripts/check-og.mjs — verifica que public/og/ccv-og.png está al día.
 *
 * El PNG es un asset versionado (no se genera en CI: necesita navegador). Este
 * script es la red de seguridad contra el fallo silencioso más probable: cambiar
 * la paleta, olvidar volver a rasterizar y publicar una tarjeta social con
 * colores viejos.
 *
 * Regla: `public/og/og-version.json` guarda el hash del bloque @palette con el
 * que se generó el PNG. Si no coincide con la paleta actual → error con el
 * comando exacto a ejecutar.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { paletteVersion } from './lib/og-svg.mjs';

const root = resolve(import.meta.dirname, '..');
const pngPath = resolve(root, 'public/og/ccv-og.png');
const metaPath = resolve(root, 'public/og/og-version.json');
const tokensPath = resolve(root, 'src/styles/tokens.css');

const fail = (msg) => {
  console.error(`\n  ✗ ${msg}\n`);
  process.exit(1);
};

if (!existsSync(pngPath)) {
  fail(
    'Falta public/og/ccv-og.png (BaseLayout lo declara en og:image).\n' +
      '    Ejecuta: npm run render:og',
  );
}
if (!existsSync(metaPath)) fail('Falta public/og/og-version.json. Ejecuta: npm run prebuild');

const pngBytes = readFileSync(pngPath);
/* PNG: 8 bytes de firma + IHDR. Ancho y alto en big-endian a partir del byte 16.
   Se comprueba sin dependencias para no meter un lector de imágenes en CI. */
const isPng = pngBytes
  .subarray(0, 8)
  .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
if (!isPng) fail('public/og/ccv-og.png no es un PNG válido.');
const width = pngBytes.readUInt32BE(16);
const height = pngBytes.readUInt32BE(20);
if (width !== 1200 || height !== 630) {
  fail(`La imagen OG mide ${width}×${height}; Open Graph espera 1200×630.`);
}

/* Misma función que usa el rasterizador: una sola definición de «versión».
   Tenerla duplicada fue justo el origen del guardia que nunca saltaba. */
const current = paletteVersion(readFileSync(tokensPath, 'utf8'));
const meta = JSON.parse(readFileSync(metaPath, 'utf8'));

if (meta.paletteHash !== current) {
  fail(
    `La imagen OG está desfasada: se generó con la paleta ${meta.paletteHash} ` +
      `y la actual es ${current}.\n    Ejecuta: npm run render:og (y commitea el PNG)`,
  );
}

const kb = (pngBytes.length / 1024).toFixed(1);
console.log(`[og] ✓ ccv-og.png ${width}×${height} · ${kb} KB · paleta ${current}`);
