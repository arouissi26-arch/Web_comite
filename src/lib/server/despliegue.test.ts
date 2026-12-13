/**
 * despliegue.test.ts — regresión de la revisión del despliegue.
 *
 * El proyecto se sirve desde DOS raíces distintas: `.vercel/output/static/` en
 * Vercel y `dist/` en GitHub Pages (`static-out.mjs` copia la primera a la
 * segunda). Cualquier script que escriba un fichero suelto —robots.txt,
 * sitemap.xml— tiene que escribir en LAS DOS, o una de las dos webs se queda
 * con la versión de antes.
 *
 * Pasó dos veces:
 *   · `robots.mjs` escribía sólo en `dist/`, así que en el dominio principal
 *     —el de Vercel— no existía `robots.txt`, ni el `Disallow: /` del modo
 *     demostración.
 *   · `sitemap.mjs` escribía sólo en `dist/`, así que Vercel seguía sirviendo
 *     el sitemap de `src/pages/sitemap.xml.ts`: 22 URLs con la portada, el
 *     calendario y los comunicados, que llevan `noindex, nofollow` por ser
 *     contenido de ejemplo. El mapa pedía indexar lo que el HTML prohíbe.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const robots = readFileSync('scripts/robots.mjs', 'utf8');
const sitemap = readFileSync('scripts/sitemap.mjs', 'utf8');
const checkDemo = readFileSync('scripts/check-demo.mjs', 'utf8');

describe('los ficheros sueltos llegan a los dos destinos', () => {
  it('robots.mjs conoce .vercel/output/static y dist', () => {
    expect(robots).toContain('.vercel');
    expect(robots).toContain('dist');
  });

  it('sitemap.mjs escribe en .vercel/output/static y en dist', () => {
    expect(sitemap).toContain('.vercel');
    expect(sitemap).toContain("join(process.cwd(), 'dist')");
    expect(sitemap).toMatch(/destinos/);
  });

  it('sitemap.mjs descarta las páginas con noindex', () => {
    expect(sitemap).toMatch(/noindex/);
  });
});

describe('el guardián de contenido de ejemplo mira el build real', () => {
  it('no se rinde cuando falta dist/ca/index.html', () => {
    /*
     * Con el adaptador de Vercel `dist/` sólo contiene `client/`, así que
     * buscar `dist/ca/index.html` hacía que el guardián saliera con «no hay
     * build todavía · se omite» SIEMPRE, también en CI.
     *
     * Se mira el CÓDIGO, no los comentarios: los comentarios explican el
     * defecto y citan el texto viejo a propósito.
     */
    const codigo = checkDemo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    expect(codigo).toContain('.vercel/output/static');
    expect(codigo).not.toContain('no hay build todavía');
    expect(codigo).toContain('process.exit(1)');
  });

  it('falla si no encuentra ninguna raíz de build', () => {
    expect(checkDemo).toMatch(/process\.exit\(1\)/);
  });
});

describe('el CI no puede saltarse las pruebas que necesitan build', () => {
  /*
   * AGUJERO ENCONTRADO EN LA REVISIÓN
   *
   * `enlaces.test.ts` y `metadatos.test.ts` llevan `describe.skipIf` porque
   * leen el HTML generado. El paso `test` del CI corre ANTES del `build`, así
   * que allí se saltaban en silencio; después del build sólo se re-ejecutaba
   * `csp.test.ts`. Resultado: los enlaces internos y los metadatos no se
   * comprobaban NUNCA en el CI, sólo a mano en esta sesión.
   *
   * Esta prueba lee el workflow y exige que todo fichero de test que use
   * `skipIf` sobre el build aparezca en un paso POSTERIOR al build.
   */
  const workflow = readFileSync('.github/workflows/ci.yml', 'utf8');

  /* Ficheros de test que se saltan cuando no hay build. */
  const dependenDelBuild = [
    'src/lib/server/csp.test.ts',
    'src/lib/enlaces.test.ts',
    'src/lib/metadatos.test.ts',
  ];

  for (const fichero of dependenDelBuild) {
    it(`${fichero} se ejecuta después del build`, () => {
      expect(workflow).toContain(fichero);
    });
  }

  it('el paso que los ejecuta va detrás del paso de build', () => {
    const posBuild = workflow.indexOf('run: npm run build');
    const posPruebas = workflow.indexOf('Pruebas sobre el HTML construido');
    expect(posBuild).toBeGreaterThan(-1);
    expect(posPruebas).toBeGreaterThan(-1);
    expect(posPruebas).toBeGreaterThan(posBuild);
  });
});
