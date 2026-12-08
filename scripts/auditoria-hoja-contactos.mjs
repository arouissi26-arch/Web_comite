/*
 * Hoja de contactos de la auditoría: agrupa capturas de /auditoria/capturas y
 * los antes/después. Lee los colores de tokens.css (check:tokens revisa .mjs).
 */
import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'auditoria/capturas';
const AD = 'auditoria/antes-despues';
const tokens = readFileSync('src/styles/tokens.css', 'utf8');
const token = (n) => {
  const m = tokens.match(new RegExp(`--${n}\\s*:\\s*(#[0-9a-fA-F]{3,8})`));
  if (!m) throw new Error(`token no encontrado: --${n}`);
  return m[1];
};
const C = {
  paper: token('paper'),
  ink: token('ink'),
  mute: token('ink-mute'),
  mark: token('mark'),
  alert: token('alert'),
  sunk: token('paper-sunk'),
  soft: token('ink-soft'),
};
const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.png'))
  .sort();
const ad = readdirSync(AD)
  .filter((f) => f.endsWith('.png'))
  .sort();
const group = (list, re) => list.filter((f) => re.test(f));
const sec = (title, list, dir = DIR) =>
  list.length
    ? `<section><h2>${title}<span>${list.length}</span></h2><div class="grid">${list.map((f) => `<figure><a href="${dir}/${f}"><img src="${dir}/${f}" loading="lazy" alt="${f}"></a><figcaption>${f.replace(/\.png$/, '')}</figcaption></figure>`).join('')}</div></section>`
    : '';
const bytes = [...files.map((f) => join(DIR, f)), ...ad.map((f) => join(AD, f))].reduce(
  (n, f) => n + statSync(f).size,
  0,
);
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Auditoría CCV · evidencias</title>
<style>
*{box-sizing:border-box}
body{margin:0;padding:32px 20px 64px;background:${C.paper};color:${C.ink};font:15px/1.5 ui-sans-serif,system-ui,sans-serif}
h1{font-size:32px;line-height:1.1;margin:0 0 8px}
.lead{max-width:70ch;color:${C.soft};margin:0 0 8px}
.meta{font:12px/1.4 ui-monospace,monospace;color:${C.mute};margin:0 0 40px}
section{margin:0 0 56px}
section>h2{display:flex;align-items:baseline;gap:12px;font-size:15px;text-transform:none;border-bottom:1px solid ${C.ink};padding-bottom:8px;margin:0 0 20px}
section>h2 span{background:${C.mark};padding:2px 8px;font:700 11px/1 ui-monospace,monospace}
.grid{display:grid;gap:20px;grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}
figure{margin:0;border:1px solid ${C.ink};background:${C.sunk}}
figure a{display:block;background:${C.sunk}}
figure img{display:block;width:100%;height:auto}
figcaption{padding:8px 10px;font:11px/1.3 ui-monospace,monospace;color:${C.soft};border-top:1px solid ${C.ink};background:${C.paper};overflow-wrap:anywhere}
.par{display:grid;gap:20px;grid-template-columns:1fr 1fr}
footer{border-top:1px solid ${C.ink};padding-top:16px;font:12px/1.5 ui-monospace,monospace;color:${C.mute}}
@media (max-width:900px){.par{grid-template-columns:1fr}}
</style></head><body>
<h1>Auditoría front-end · CCV</h1>
<p class="lead">Evidencias de la auditoría visual, de accesibilidad y de rendimiento. Cada imagen es una captura real tomada con Playwright contra el build de producción; el estado del hero se forzó en un servidor de desarrollo aparte (la simulación no existe en producción).</p>
<p class="meta">${files.length + ad.length} capturas · ${(bytes / 1024 / 1024).toFixed(1)} MB · 320/390/768/1024/1440 px</p>
${sec('Defectos principales · antes / después', ad, AD).replace('class="grid"', 'class="par"')}
${sec('Los seis estados del hero', group(files, /^estado-/))}
${sec('Formularios · error', group(files, /^form-error-/))}
${sec('Formularios · éxito', group(files, /^form-ok-/))}
${sec('Mapa, menú e impresión', group(files, /^(mapa|menu|impressio)/))}
<footer>Los PDF de impresión están en <code>auditoria/capturas/comunicat-ca.pdf</code> y <code>comunicat-es.pdf</code>. La medición de contraste está en <code>auditoria/contraste.json</code>.</footer>
</body></html>`;
writeFileSync('auditoria/index.html', html);
console.log(
  `${files.length + ad.length} capturas · ${(bytes / 1024 / 1024).toFixed(1)} MB → auditoria/index.html`,
);
