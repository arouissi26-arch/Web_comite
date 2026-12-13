/**
 * mapa.test.ts — el botón «Carrega el mapa» tiene que funcionar en producción.
 *
 * QUÉ SE ROMPÍA (y ningún test lo veía, porque el mapa solo existe en el
 * navegador, tras un clic):
 *  1. El JS pedía `leaflet.*.css`, un archivo que el build nunca emitía
 *     (`inlineStylesheets: 'always'` + import dinámico) → «Unable to preload CSS».
 *  2. La CSP solo permitía imágenes `'self'`: las teselas de OSM quedaban
 *     bloqueadas.
 *  3. El clic era `{ once: true }`: tras un fallo, el botón no reintentaba.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/* Sin comentarios: los de la propia página citan el código viejo a propósito. */
const mapa = readFileSync('src/components/pages/MapPage.astro', 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');
const csp = (): string => {
  const v = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
    headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
  };
  return (
    v.headers
      .find((h) => h.source === '/(.*)')
      ?.headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? ''
  );
};

describe('mapa: código', () => {
  it('el CSS de Leaflet se importa de forma ESTÁTICA, no dentro del clic', () => {
    expect(mapa).toMatch(/^import 'leaflet\/dist\/leaflet\.css';$/m);
    expect(mapa).not.toMatch(/await import\(\s*'leaflet\/dist\/leaflet\.css'/);
  });
  it('el botón se puede reintentar tras un fallo', () => {
    expect(mapa).not.toMatch(/\{\s*once:\s*true\s*\}/);
    expect(mapa).toMatch(/cargando = false/);
  });
});

describe('mapa: CSP', () => {
  it('permite las teselas de OpenStreetMap SOLO en img-src, solo ese host', () => {
    const policy = csp();
    const img = policy.split(';').find((d) => d.trim().startsWith('img-src')) ?? '';
    expect(img).toContain('https://tile.openstreetmap.org');
    /* Ningún comodín ni otro tercero. */
    expect(img).not.toMatch(/\*|https:(?!\/\/tile)/);
    const resto = policy
      .split(';')
      .filter((d) => !d.trim().startsWith('img-src'))
      .join(';');
    expect(resto).not.toContain('openstreetmap');
  });
});

/* Con build: todo CSS que un JS pide, existe. Es lo que habría cazado el fallo 1. */
const salida = '.vercel/output/static/_astro';
describe.skipIf(!existsSync(salida))('build: los CSS que piden los scripts existen', () => {
  it('cada `_astro/*.css` referenciado desde un .js está en la salida', () => {
    const faltan: string[] = [];
    for (const f of readdirSync(salida).filter((n) => n.endsWith('.js'))) {
      const src = readFileSync(join(salida, f), 'utf8');
      for (const m of src.matchAll(/_astro\/([A-Za-z0-9._-]+\.css)/g)) {
        if (!existsSync(join(salida, m[1] as string))) faltan.push(`${f} → ${m[1]}`);
      }
    }
    expect(faltan).toEqual([]);
  });
});
