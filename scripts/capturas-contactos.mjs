/**
 * Hoja de contactos en HTML: cada captura como miniatura clicable.
 * Se genera con las medidas reales de cada PNG (PNG: ancho/alto en cabecera IHDR),
 * sin dependencias. Los enlaces son relativos: abrir el HTML en el visor
 * y las rutas capturas/*.png resuelven solas.
 */
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'capturas';
const pngSize = (f) => {
  const b = readFileSync(f);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
};

const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.png'))
  .sort();

/* Agrupación para que el documento se lea por secciones, no como un volcado. */
const GROUPS = [
  [
    'Escritorio · 1440 px',
    (f) => f.endsWith('-1440.png') && !f.startsWith('inicio-es') && !f.startsWith('calendario-es'),
  ],
  [
    'Móvil · 390 px',
    (f) =>
      f.endsWith('-390.png') &&
      !f.startsWith('inicio-es') &&
      !f.startsWith('calendario-es') &&
      !['menu-abierto.png', 'filtro-passades-390.png'].includes(f),
  ],
  ['Castellano', (f) => /^(inicio|calendario)-es-/.test(f)],
  [
    'Estados y menú',
    (f) => ['menu-abierto.png', 'filtro-passades-390.png', 'impresion-a4.png'].includes(f),
  ],
];

const used = new Set();
const card = (f) => {
  used.add(f);
  const { w, h } = pngSize(join(DIR, f));
  const mobile = w < 500;
  return `<figure class="card${mobile ? ' card--mobile' : ''}">
  <a href="${DIR}/${f}" target="_blank" rel="noopener"><img src="${DIR}/${f}" alt="${f.replace(/[-_]/g, ' ').replace('.png', '')}" loading="lazy" width="${w}" height="${h}"></a>
  <figcaption><b>${f.replace('.png', '')}</b><span>${w}×${h}</span></figcaption>
</figure>`;
};

const sections = GROUPS.map(([title, test]) => {
  const list = files.filter((f) => !used.has(f) && test(f));
  return list.length
    ? `<section><h2>${title}<span>${list.length}</span></h2><div class="grid">${list.map(card).join('\n')}</div></section>`
    : '';
});

const rest = files.filter((f) => !used.has(f));
const tail = rest.length
  ? `<section><h2>Otros<span>${rest.length}</span></h2><div class="grid">${rest.map(card).join('\n')}</div></section>`
  : '';

const bytes = files.reduce((n, f) => n + statSync(join(DIR, f)).size, 0);

/*
 * La hoja de contactos es una HERRAMIENTA INTERNA, no parte del sitio, pero
 * check:tokens revisa todos los .mjs del repo. En vez de inventar hex aquí, los
 * colores se LEEN de tokens.css: si la paleta cambia, la hoja cambia con ella.
 */
const tokens = readFileSync('src/styles/tokens.css', 'utf8');
const token = (name) => {
  const m = tokens.match(new RegExp(`--${name}\\s*:\\s*(#[0-9a-fA-F]{3,8})`));
  if (!m) throw new Error(`check:token no encontrado: --${name}`);
  return m[1];
};
const C = {
  paper: token('paper'),
  ink: token('ink'),
  inkSoft: token('ink-soft'),
  line: token('paper-sunk'),
};

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CEFA · capturas de la web (${files.length})</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 32px 24px 64px;
    background: ${C.paper}; color: ${C.ink};
    font: 400 15px/1.45 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  }
  h1 { font-size: 26px; letter-spacing: -0.02em; margin: 0 0 4px; }
  .sub { color: ${C.inkSoft}; font-size: 13px; margin: 0 0 36px; }
  h2 {
    font-size: 12px; font-weight: 700; letter-spacing: 0.09em; text-transform: uppercase;
    color: ${C.inkSoft}; border-bottom: 2px solid ${C.ink}; padding-bottom: 8px;
    margin: 44px 0 20px; display: flex; gap: 10px; align-items: baseline;
  }
  h2 span { color: ${C.inkSoft}; font-weight: 400; letter-spacing: 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 22px; align-items: start; }
  .card { margin: 0; }
  .card a { display: block; border: 1px solid ${C.line}; background: ${C.paper}; }
  .card img { display: block; width: 100%; height: auto; }
  .card--mobile { max-width: 300px; }
  .card--mobile img { width: 100%; }
  figcaption { display: flex; justify-content: space-between; gap: 8px; padding-top: 7px; font-size: 12px; }
  figcaption b { font-weight: 600; }
  figcaption span { color: ${C.inkSoft}; font-variant-numeric: tabular-nums; flex: none; }
  .note { margin-top: 52px; padding-top: 18px; border-top: 1px solid ${C.line}; font-size: 12px; color: ${C.inkSoft}; max-width: 62ch; }
</style>
</head>
<body>
  <h1>Comissió d'Estudiants FEDAC Amílcar · capturas de la web</h1>
  <p class="sub">${files.length} imágenes · ${(bytes / 1024 / 1024).toFixed(1)} MB · build de producción · Chromium</p>
  ${sections.join('\n')}
  ${tail}
  <p class="note">Capturas del build de producción servido en local. El header sticky se fija arriba durante la captura de página completa para que no aparezca flotando a media página; es una decisión de la foto, no del producto.</p>
</body>
</html>`;

writeFileSync(join(DIR, 'index.html'), html);
console.log(`[contactos] ${files.length} capturas · ${(bytes / 1024 / 1024).toFixed(1)} MB`);
