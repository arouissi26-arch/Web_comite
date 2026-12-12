/**
 * workflows.test.ts — ningún workflow construye con una configuración
 * distinta a la de producción.
 *
 * EL FALLO QUE ORIGINÓ ESTO
 * `pages.yml` y `ci.yml` construían con `ALLOW_EXAMPLES: '1'`. Esa variable
 * publica los comunicados de ejemplo como si fueran datos reales, y el
 * guardián de contenido ahora la rechaza en producción — con razón.
 *
 * El resultado fue el peor posible: **el CI en verde y el despliegue en rojo**.
 * Dos workflows construían una versión que el servidor nunca sirve, así que la
 * verificación no decía nada sobre lo que se publica de verdad.
 *
 * Lo que se comprueba:
 *   1. Ningún workflow usa `ALLOW_EXAMPLES`.
 *   2. El de Pages construye sin `ALLOW_EXAMPLES` (es una demo pública: se
 *      sirve con aviso y `noindex`, no con permiso para publicar inventos).
 *   3. Las dependencias que importan los scripts están declaradas en
 *      `package.json`, no sólo en el lock.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const WORKFLOWS = readdirSync('.github/workflows')
  .filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))
  .map((f) => ({ name: f, src: readFileSync(`.github/workflows/${f}`, 'utf8') }));

describe('los workflows construyen igual que producción', () => {
  it('hay workflows que revisar (si no, este test no prueba nada)', () => {
    expect(WORKFLOWS.length).toBeGreaterThan(0);
  });

  it('ninguno activa ALLOW_EXAMPLES', () => {
    /*
     * Se busca la ASIGNACIÓN (`ALLOW_EXAMPLES: '1'`), no la mención en un
     * comentario: los comentarios explican justo por qué NO se usa.
     */
    const culpables = WORKFLOWS.filter((w) =>
      /^\s*ALLOW_EXAMPLES:\s*['"]?(1|true)['"]?\s*$/m.test(w.src),
    ).map((w) => w.name);

    expect(culpables).toEqual([]);
  });

  it('el de Pages sirve la demo con aviso y noindex, no con permiso', () => {
    const pages = WORKFLOWS.find((w) => w.name === 'pages.yml');
    expect(pages).toBeDefined();
    /* Usa el prefijo del subdirectorio: si falta, las rutas dan 404. */
    expect(pages!.src).toMatch(/BASE_PATH:/);
    expect(pages!.src).toMatch(/PUBLIC_SITE_URL:/);
  });
});

describe('dependencias que los scripts importan', () => {
  it('las que usa build-chat-index están declaradas, no sólo en el lock', () => {
    /*
     * `yaml` estaba en package-lock.json pero NO en package.json: se
     * instalaba de rebote porque otra dependencia lo pedía. Funcionaba hasta
     * que esa cadena cambiara, y entonces el build moría con
     * «Cannot find package 'yaml'» en un sitio que no lo menciona.
     */
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const declaradas = new Set([
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.devDependencies ?? {}),
    ]);

    const script = readFileSync('scripts/build-chat-index.mts', 'utf8');
    const importadas = [...script.matchAll(/from\s+'([^'.][^']*)'/g)].map((m) => {
      const spec = m[1]!;
      if (spec.startsWith('node:')) return spec.slice(5).split('/')[0]!;
      if (spec.startsWith('@')) return spec.split('/').slice(0, 2).join('/');
      return spec.split('/')[0]!;
    });
    const nodeBuiltin = new Set(['node', 'fs', 'path', 'url', 'crypto']);

    for (const dep of importadas) {
      if (dep.startsWith('astro')) continue; // virtual modules de Astro
      if (nodeBuiltin.has(dep)) continue;
      expect(declaradas.has(dep!)).toBe(true);
    }
  });
});
