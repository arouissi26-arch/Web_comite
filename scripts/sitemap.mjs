/**
 * scripts/sitemap.mjs — genera dist/sitemap.xml leyendo el HTML generado.
 *
 * POR QUÉ NO SE CONSTRUYE POR CONVENCIÓN (`/ca` + resto)
 * Las rutas ca/es NO son simétricas: /ca/calendari/ ↔ /es/calendario/,
 * /ca/quisom/ ↔ /es/quienes-somos/. La versión anterior fabricaba las
 * alternates concatenando la ruta catalana, así que el sitemap declaraba
 * <loc>https://…/es/calendari/</loc>, una URL que no existe: 404 para Google.
 *
 * Aquí cada <url> se toma del HTML REAL: el canonical y los <link rel=alternate>
 * que el layout ya emite por página. Si una página no los tiene, el script
 * falla; así el sitemap no puede desviarse del documento.
 *
 * Reglas del contrato:
 *   · /ca/_sistema/ y cualquier versión del espécimen quedan FUERA.
 *   · 404.html y la redirección de / no son páginas indexables.
 *   · Cada URL lógica entra una sola vez, con sus alternates recíprocas.
 */
import { readdirSync, statSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

/*
 * DIRECTORIO ESTÁTICO REAL.
 * `scripts/static-out.mjs` deja siempre el resultado en `dist/` desplegable,
 * con o sin adaptador. Aquí solo se comprueba que existe.
 */
const DIST = join(process.cwd(), 'dist');
if (!existsSync(join(DIST, 'ca'))) {
  console.error('[sitemap] dist/ no contiene el sitio: ejecuta el build primero.');
  process.exit(1);
}

/*
 * Origen del sitemap. Por defecto el dominio del contrato; `PUBLIC_SITE_URL`
 * permite generar el sitemap de una demo en otro dominio (GitHub Pages) sin
 * escribir a mano URLs que no existen. El <loc> sale de la canonical real del
 * HTML, así que si esa cambia, esta comprobación falla en vez de mentir.
 */
const ORIGIN = (process.env.PUBLIC_SITE_URL ?? 'https://cefa.cat').replace(/\/+$/, '');
const EXCLUDE = ['_sistema'];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.')) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name === 'index.html' || name === '404.html') out.push(full);
  }
  return out;
}

const urlPath = (file) => '/' + relative(DIST, file).replace(/index\.html$/, '');

const readMeta = (file) => {
  const html = readFileSync(file, 'utf8');
  const canonical =
    html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ??
    html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/)?.[1];
  const alternates = [
    ...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g),
  ].map((m) => ({ lang: m[1], href: m[2] }));
  const noindex = /<meta name="robots" content="noindex/.test(html);
  return { canonical, alternates, noindex };
};

const problems = [];
const entries = [];

for (const file of walk(DIST)) {
  const path = urlPath(file);
  if (EXCLUDE.some((x) => path.includes(x))) continue;
  /* Sólo páginas por idioma; / y /404.html no son destinos indexables. */
  if (!/^\/(ca|es)\//.test(path)) continue;

  const { canonical, alternates, noindex } = readMeta(file);
  if (noindex) continue;
  if (!canonical) {
    problems.push(`${path}: sin <link rel=canonical>`);
    continue;
  }
  if (alternates.length < 3) {
    problems.push(`${path}: faltan alternates ca/es/x-default`);
    continue;
  }
  entries.push({ path, canonical, alternates });
}

/* Un <loc> por página lógica: se agrupa por el par ca+es y se emite la URL
   catalana como principal (es el idioma por defecto). */
const seen = new Set();
const blocks = [];

for (const e of entries) {
  /* «Ya emitida» = esta MISMA canonical o cualquiera de sus dos idiomas.
     Si sólo se mira un lado se pierden páginas (la versión es de la otra
     entrada), y si no se mira ninguno se duplica cada par ca/es. */
  if (seen.has(e.canonical)) continue;
  if (e.alternates.some((a) => a.lang !== 'x-default' && seen.has(a.href))) continue;
  for (const a of e.alternates) if (a.lang !== 'x-default') seen.add(a.href);

  const alt = (lang) => e.alternates.find((a) => a.lang === lang)?.href ?? '';
  const lines = [
    `    <xhtml:link rel="alternate" hreflang="ca" href="${alt('ca')}"/>`,
    `    <xhtml:link rel="alternate" hreflang="es" href="${alt('es')}"/>`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${alt('x-default') || alt('ca')}"/>`,
  ];
  blocks.push(`  <url>\n    <loc>${e.canonical}</loc>\n${lines.join('\n')}\n  </url>`);
}

/*
 * Cada alternate debe existir como archivo real en dist/ (guarda contra
 * declarar URLs que no se han generado nunca).
 *
 * El prefijo de subdirectorio (`BASE_PATH`, GitHub Pages) NO está en el disco
 * —dist/ empieza en la raíz del sitio— pero sí en la URL absoluta, así que se
 * descuenta antes de comprobar. Sin esto, publicar en un subdirectorio hacía
 * fallar el sitemap con todas las URLs «inexistentes».
 */
const BASE = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');
const exists = (href) => {
  if (!href.startsWith(ORIGIN)) return false;
  let rel = href.slice(ORIGIN.length);
  if (BASE && rel.startsWith(BASE)) rel = rel.slice(BASE.length);
  rel = rel.replace(/\/$/, '/index.html');
  return existsSync(join(DIST, rel.replace(/^\//, '')));
};
for (const e of entries) {
  for (const a of e.alternates) {
    if (!exists(a.href))
      problems.push(`${e.path}: alternate ${a.lang} → ${a.href} no existe en dist/`);
  }
}

if (problems.length > 0) {
  console.error('[sitemap] Errores:');
  for (const p of problems.slice(0, 20)) console.error('  · ' + p);
  process.exit(1);
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${blocks.join('\n')}\n</urlset>\n`;

/*
 * SE ESCRIBE EN LOS DOS DESTINOS.
 *
 * El mismo build produce `.vercel/output/static/` (lo que sirve Vercel) y
 * `dist/` (lo que sirve GitHub Pages, copiado por `static-out.mjs`). Este
 * script trabaja sobre `dist/` porque es donde están las páginas ya copiadas.
 *
 * Antes escribía SOLO en `dist/sitemap.xml`, así que el sitemap de Vercel
 * seguía siendo el que genera `src/pages/sitemap.xml.ts` desde la lista de
 * claves de `routes.ts`: 22 URLs, incluidas la portada, el calendario y los
 * comunicados, que hoy llevan `noindex, nofollow` porque su contenido es de
 * ejemplo. Es decir: el fichero que se entregaba a Google en el dominio real
 * pedía indexar páginas que el propio HTML prohíbe indexar.
 *
 * Este script sí lo sabe porque ESCANEA el HTML y descarta los `noindex`; por
 * eso su versión (8 URLs hoy) es la buena y es la que debe llegar a los dos
 * destinos. Con contenido real, las noindex desaparecen solas y el recuento
 * sube sin tocar el código.
 */
const destinos = [join(process.cwd(), 'dist')];
const vercel = join(process.cwd(), '.vercel', 'output', 'static');
if (existsSync(vercel)) destinos.push(vercel);

for (const destino of destinos) {
  writeFileSync(join(destino, 'sitemap.xml'), xml);
}
console.log(`[sitemap] escrito en ${destinos.length} destino(s)`);
console.log(`[sitemap] ${blocks.length} URLs lógicas · alternates verificadas · _sistema excluido`);
