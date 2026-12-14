/**
 * scripts/robots.mjs — genera dist/robots.txt con el origen REAL del build.
 *
 * POR QUÉ NO ESTÁ EN public/
 * En `public/` sería un archivo estático con el dominio de ejemplo clavado:
 * una demo publicada en GitHub Pages anunciaría un sitemap de
 * `cefa.cat`, que no existe para Google. Aquí se deriva del mismo
 * `PUBLIC_SITE_URL` que usa el sitio, y si no hay variable se comporta como
 * antes (contrato).
 */
import { origenDelSitio } from './lib/origen.mjs';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const site = origenDelSitio();
const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '');

/*
 * MIENTRAS EL CONTENIDO SEA DE EJEMPLO, EL SITIO NO SE INDEXA.
 *
 * La web se despliega con comunicados y convocatorias INVENTADOS (fechas de
 * huelga que no existen) y con canonical apuntando a un dominio de ejemplo.
 * Si Google entra ahora, puede indexar «11 de març del 2027» como una
 * convocatoria real. Un noindex se quita solo en cuanto haya contenido real:
 * basta con que `src/content/` tenga un documento con `example: false`.
 *
 * El interruptor es `ALLOW_DEMO_INDEX=1`, sólo para demos públicas
 * deliberadas.
 */
import { readdirSync, readFileSync } from 'node:fs';

function hayContenidoReal() {
  for (const dir of ['vagues', 'comunicats']) {
    const files = (() => {
      try {
        return readdirSync(`src/content/${dir}`).filter((f) => f.endsWith('.md'));
      } catch {
        /* La carpeta no existe: no hay nada que mirar. */
        return [];
      }
    })();
    for (const f of files) {
      const src = readFileSync(`src/content/${dir}/${f}`, 'utf8');
      /* `example: true` es ejemplo; ausente o false, contenido real. */
      if (!/^example:\s*true\s*$/m.test(src)) return true;
    }
  }
  return false;
}

/*
 * CUÁNDO SE BLOQUEA LA INDEXACIÓN.
 *
 * Antes: siempre que no hubiera un comunicado o una vaga REALES. Con la web ya
 * pública y sin ninguna convocatoria, eso ocultaba TODO el sitio a Google
 * (nadie encontraba «comité FEDAC Amílcar»), cuando «ahora mismo no hay vaga»
 * es información real y válida.
 *
 * Ahora se bloquea solo en dos casos deliberados:
 *   · demo con ejemplos (`DEMO_CONTENT=1`) y sin contenido real: serían datos
 *     inventados en Google. `ALLOW_DEMO_INDEX=1` lo permite si se quiere.
 *   · `BLOCK_INDEXING=1`: interruptor para cerrar la web a buscadores.
 */
const demo =
  process.env.BLOCK_INDEXING === '1' ||
  (process.env.DEMO_CONTENT === '1' && !hayContenidoReal() && process.env.ALLOW_DEMO_INDEX !== '1');

const body = demo
  ? `# CEFA · Comissió d'Estudiants FEDAC Amílcar
#
# CONTINGUT D'EXEMPLE (o indexació bloquejada): el lloc no s'indexa.
# Aquest fitxer canvia sol quan hi hagi contingut real (un document sense \`example: true\`).
User-agent: *
Disallow: /

Sitemap: ${site}${base}/sitemap.xml
`
  : `# CEFA · Comissió d'Estudiants FEDAC Amílcar
User-agent: *
Allow: /
# El espécimen de diseño no se indexa (además lleva noindex en el HTML)
Disallow: ${base === '' ? '' : base}/ca/_sistema/
Disallow: ${base === '' ? '' : base}/es/_sistema/

Sitemap: ${site}${base}/sitemap.xml
`;
/*
 * DOS DESTINOS, NO UNO.
 *
 * `dist/` lo publica GitHub Pages. Vercel NO: sirve `.vercel/output/static/`.
 * Este script escribía solo en `dist/`, así que en Vercel `robots.txt` no
 * existía —ni siquiera el `Disallow: /` del modo demostración. Se escribe en
 * los dos; si una carpeta no existe (build sin adaptador), se salta.
 */
let escritos = 0;
for (const raiz of ['dist', join('.vercel', 'output', 'static')]) {
  if (!existsSync(raiz)) continue;
  writeFileSync(join(raiz, 'robots.txt'), body);
  escritos += 1;
}
if (escritos === 0) {
  mkdirSync('dist', { recursive: true });
  writeFileSync(join('dist', 'robots.txt'), body);
}
console.log(`robots.txt (${escritos || 1} destino/s) → ${site}${base}/sitemap.xml`);
