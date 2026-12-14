/**
 * seo.test.ts — lo que Google ve de la portada y del sitio.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { origenDelSitio } from '../../scripts/lib/origen.mjs';
import { ca } from '../i18n/ca';
import { es } from '../i18n/es';

describe('dominio público', () => {
  it('PUBLIC_SITE_URL manda', () => {
    expect(origenDelSitio({ PUBLIC_SITE_URL: 'https://midominio.cat/' })).toBe(
      'https://midominio.cat',
    );
  });
  it('sin protocolo, se completa con https', () => {
    expect(origenDelSitio({ PUBLIC_SITE_URL: 'midominio.cat' })).toBe('https://midominio.cat');
  });
  it('sin variable, usa el dominio de producción de Vercel antes que el de ejemplo', () => {
    expect(origenDelSitio({ VERCEL_PROJECT_PRODUCTION_URL: 'web-comite.vercel.app' })).toBe(
      'https://web-comite.vercel.app',
    );
  });
  it('sin nada, cae al marcador de ejemplo', () => {
    expect(origenDelSitio({})).toBe('https://cefa.cat');
  });
});

describe('títulos y descripciones de portada', () => {
  for (const [lang, dict] of [
    ['ca', ca],
    ['es', es],
  ] as const) {
    it(`${lang}: título ≤ 60, descripción ≤ 160, con el nombre y el tema`, () => {
      expect(dict.meta.homeTitle.length).toBeLessThanOrEqual(60);
      expect(dict.meta.description.length).toBeLessThanOrEqual(160);
      expect(dict.meta.homeTitle).toMatch(/FEDAC Amílcar/);
      expect(dict.meta.homeTitle).toMatch(/CEFA/);
      expect(dict.meta.description).toMatch(/FEDAC Amílcar/);
      expect(dict.meta.description).toMatch(/com(it|isi)[eè]|comit[eé]/i);
    });
  }
});

const RAIZ = ['.vercel/output/static', 'dist'].find((d) => existsSync(`${d}/ca/index.html`));

describe.skipIf(!RAIZ)('el sitio construido', () => {
  const leer = (f: string): string => readFileSync(`${RAIZ}/${f}`, 'utf8');

  it('robots.txt deja indexar (salvo BLOCK_INDEXING o demo)', () => {
    const r = leer('robots.txt');
    if (process.env['BLOCK_INDEXING'] === '1' || process.env['DEMO_CONTENT'] === '1') return;
    expect(r).toMatch(/User-agent: \*\nAllow: \//);
    expect(r).not.toMatch(/^Disallow: \/\s*$/m);
    expect(r).toMatch(/Sitemap: https?:\/\//);
  });

  it('la portada lleva JSON-LD válido con los nombres alternativos', () => {
    for (const lang of ['ca', 'es']) {
      const m = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(
        leer(`${lang}/index.html`),
      );
      expect(m).not.toBeNull();
      const data = JSON.parse(m![1]!);
      const org = data['@graph'].find((n: { '@type': string }) => n['@type'] === 'Organization');
      expect(org.alternateName).toContain('CEFA');
      expect(org.alternateName).toContain("Comitè d'Estudiants FEDAC Amílcar");
      expect(org.alternateName).toContain('Comité de Estudiantes FEDAC Amílcar');
    }
  });

  it('la portada es indexable y no lleva noindex', () => {
    const h = leer('ca/index.html');
    if (process.env['DEMO_CONTENT'] === '1') return;
    expect(h).not.toMatch(/name="robots" content="noindex/);
  });
});
