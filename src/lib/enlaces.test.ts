/**
 * enlaces.test.ts — GUARDIA DE ENLACES INTERNOS DEL BUILD.
 *
 * POR QUÉ EXISTE
 * Un enlace roto no lo detecta ni TypeScript ni ESLint: `localePath(locale,
 * '/calendari/')` compila, pasa el lint y en catalán funciona. En castellano
 * apunta a `/es/calendari/`, que no existe (la ruta es `/es/calendario/`). El
 * fallo sólo se veía abriendo la página publicada y pulsando el botón.
 *
 * QUÉ COMPRUEBA
 * Recorre `dist/` —lo que de verdad se despliega— y, para cada `href` interno:
 *   1. que el destino exista como página o fichero (sin 404);
 *   2. que un enlace a otra página NO se quede en el idioma equivocado:
 *      si vas de `/ca/` a una ruta que empieza por `/es/` o al revés, es casi
 *      siempre un slug copiado del otro idioma.
 *
 * Se salta si `dist/` no existe (test unitario sin build previo); el CI y
 * `npm run verify` construyen antes, así que allí sí se ejecuta.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/*
 * DOS BUILDS POSIBLES, Y NO SON LO MISMO.
 *
 * `astro build` a secas escribe en `dist/`. Con el adaptador de Vercel, en
 * cambio, `dist/` acaba conteniendo una carpeta `client/` con una COPIA del
 * sitio y `.vercel/output/` con el resultado real. Si el test recorre `dist/`,
 * revisa la salida dos veces y las rutas que ve (`/client/...`) no son las que
 * se publican: da enlaces «rotos» que en la web no existen.
 *
 * Se elige la raíz que de verdad se sirve, y solo una.
 */
const DIST = existsSync(join(process.cwd(), '.vercel/output/static'))
  ? join(process.cwd(), '.vercel/output/static')
  : join(process.cwd(), 'dist');

/** Todos los .html del build. */
function paginas(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) paginas(full, out);
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

/** ¿Existe el destino de una ruta interna? (fichero o index.html de carpeta) */
function existe(ruta: string): boolean {
  const limpia = (ruta.split('#')[0] ?? '').split('?')[0] ?? '';
  if (!limpia.startsWith('/')) return true; // externo o relativo: fuera de alcance
  const rel = decodeURIComponent(limpia.replace(/^\//, ''));
  if (rel === '') return true;
  const base = join(DIST, rel);
  return existsSync(base) || existsSync(`${base}.html`) || existsSync(join(base, 'index.html'));
}

/*
 * OJO: `describe.skipIf` evalúa igualmente el cuerpo; sólo marca los tests como
 * saltados. Por eso `paginas(DIST)` NO va aquí arriba: sin build (el CI ejecuta
 * `npm test` antes de `npm run build`) lanzaría ENOENT. Se calcula dentro de
 * cada test, que sí se salta.
 */
describe.skipIf(!existsSync(DIST))('enlaces internos del build', () => {
  it('hay páginas que revisar', () => {
    expect(paginas(DIST).length).toBeGreaterThan(10);
  });

  it('ningún href interno apunta a una ruta inexistente', () => {
    const rotos: string[] = [];
    for (const fichero of paginas(DIST)) {
      const html = readFileSync(fichero, 'utf8');
      for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
        if (!href?.startsWith('/') || href.startsWith('//')) continue;
        if (!existe(href)) rotos.push(`${fichero.replace(DIST, '')} → ${href}`);
      }
    }
    expect(rotos, `enlaces a rutas que no existen:\n${rotos.join('\n')}`).toEqual([]);
  });

  it('un enlace a otra página no cambia de idioma', () => {
    const cruces: string[] = [];
    for (const fichero of paginas(DIST)) {
      const desde = fichero.replace(DIST, '').replace(/index\.html$/, '');
      const idioma = desde.match(/^\/(ca|es)\//)?.[1];
      if (!idioma) continue; // 404.html y la redirección de / no cuentan
      const html = readFileSync(fichero, 'utf8');
      /* El conmutador de idioma y los hreflang SÍ cruzan a propósito: se
         excluyen por su atributo, no por la URL. */
      const cuerpo = html.replace(/<link[^>]*hreflang[^>]*>/g, '');
      for (const [, href, attrs = ''] of cuerpo.matchAll(/<a\b[^>]*href="([^"]+)"([^>]*)>/g)) {
        if (!href?.startsWith('/')) continue;
        const otro = idioma === 'ca' ? 'es' : 'ca';
        const llevaSwitch = /hreflang|lang-switch|data-lang/.test(attrs);
        if (href.startsWith(`/${otro}/`) && !llevaSwitch) {
          cruces.push(`${desde} (${idioma}) → ${href}`);
        }
      }
    }
    expect(
      cruces,
      `enlaces que saltan de idioma sin ser el conmutador:\n${cruces.join('\n')}`,
    ).toEqual([]);
  });
});
