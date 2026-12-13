/**
 * registro-cambios.test.ts — el registro de cambios no puede mentir.
 *
 * DEFECTO ENCONTRADO REVISANDO EL CONTENIDO
 *
 * El comunicado 003 tenía la versión 2 fechada el 8 de diciembre a las 10:00 y
 * `publishedAt` el 7 a las 18:00. Dos problemas:
 *
 *   1. El cambio era POSTERIOR a la publicación... por la mañana siguiente, y
 *      mientras tanto en el futuro: el build corría antes de esa hora y el
 *      documento ya anunciaba un cambio que aún no había ocurrido.
 *   2. La nota decía «10:00 → 10:00, sense canvi de fons»: un cambio que no
 *      cambia nada, y que sin embargo afirmaba añadir una dirección. Relleno.
 *
 * El esquema de `content.config.ts` exigía que hubiera `changes`, pero no que
 * las fechas tuvieran sentido, así que el error llegó al lector. El
 * `superRefine` no sirve aquí: el *loader* `glob` de Astro no lo ejecuta al
 * cargar (se comprobó: el build pasaba con datos imposibles). Por eso la regla
 * vive en un test, que corre en `npm test` y en el CI.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'src/content/comunicats';
const ficheros = readdirSync(DIR).filter((f) => f.endsWith('.md'));

interface Cambio {
  readonly version: number;
  readonly at: string;
}

/** Lee `publishedAt` y el registro `changes` del frontmatter, sin dependencias. */
function frontmatter(texto: string): { publishedAt: string; changes: Cambio[] } {
  const fin = texto.indexOf('\n---', 4);
  const fm = texto.slice(0, fin);
  const pub = /publishedAt:\s*'([^']+)'/.exec(fm)?.[1];
  const changes: Cambio[] = [];
  const bloque = fm.slice(fm.indexOf('changes:'));
  const re = /-\s*version:\s*(\d+)\s*\n\s*at:\s*'([^']+)'/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(bloque)) !== null) {
    changes.push({ version: Number(m[1]), at: m[2]! });
  }
  return { publishedAt: pub ?? '', changes };
}

describe('el registro de cambios de cada comunicado es coherente', () => {
  it('hay comunicados que revisar', () => {
    expect(ficheros.length).toBeGreaterThan(0);
  });

  for (const f of ficheros) {
    describe(f, () => {
      const { publishedAt, changes } = frontmatter(readFileSync(join(DIR, f), 'utf8'));

      it('tiene publishedAt y al menos un cambio', () => {
        expect(publishedAt).not.toBe('');
        expect(changes.length).toBeGreaterThan(0);
      });

      it('empieza en la versión 1, fechada como la publicación', () => {
        const ordenados = [...changes].sort((a, b) => a.version - b.version);
        expect(ordenados[0]!.version).toBe(1);
        expect(Date.parse(ordenados[0]!.at)).toBe(Date.parse(publishedAt));
      });

      it('cada versión es posterior a la anterior', () => {
        const ordenados = [...changes].sort((a, b) => a.version - b.version);
        for (let i = 1; i < ordenados.length; i++) {
          expect(Date.parse(ordenados[i]!.at)).toBeGreaterThan(Date.parse(ordenados[i - 1]!.at));
        }
      });

      it('ninguna versión está fechada en el futuro', () => {
        for (const c of changes) {
          expect(Date.parse(c.at)).toBeLessThanOrEqual(Date.now());
        }
      });

      it('no declara como cambio un valor que no cambia', () => {
        /*
         * El comunicado 003 decía «10:00 → 10:00, sense canvi de fons». Un
         * registro de cambios que anota un cambio inexistente es peor que no
         * anotarlo: afirma que algo cambió y el lector no puede comprobarlo.
         * Se cazan las flechas `X → X` con el mismo valor a los dos lados.
         */
        const texto = readFileSync(join(DIR, f), 'utf8');
        const noCambios = [...texto.matchAll(/([^\s→]+)\s*→\s*\1(?!\w)/g)].map((m) => m[0]);
        expect(noCambios).toEqual([]);
      });
    });
  }
});
