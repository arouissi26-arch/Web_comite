/**
 * texto-renderizado.test.ts — lo que LEE la gente, en el HTML ya generado.
 *
 * Tres fallos reales que ningún tipo atrapó (registro § 16, n.º 29–30):
 *   · «Versió 2 · … — [object Object]»: la nota bilingüe se pintaba entera.
 *   · «Actualitzat el2026-12-07»: JSX se come el salto de línea entre texto y
 *     expresión; además la fecha iba en ISO.
 *   · «2convocatòries»: el mismo salto comido.
 * Y uno más (n.º 41): un comentario JS fuera del frontmatter se pintaba como
 * texto ANTES de <html>, y todo el <head> acababa dentro de <body>.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = ['.vercel/output/static', 'dist'].find((d) => existsSync(`${d}/ca/index.html`));

function paginas(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return n === 'admin' ? [] : paginas(p);
    return n.endsWith('.html') ? [p] : [];
  });
}

/** Texto visible aproximado: sin scripts, estilos ni etiquetas. */
function texto(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ');
}

describe.skipIf(!RAIZ)('texto renderizado (necesita build)', () => {
  const todas = RAIZ ? [...paginas(`${RAIZ}/ca`), ...paginas(`${RAIZ}/es`)] : [];

  it('ninguna página pinta [object Object] ni undefined', () => {
    const malas = todas.filter((p) =>
      /\[object Object\]|\bundefined\b/.test(texto(readFileSync(p, 'utf8'))),
    );
    expect(malas).toEqual([]);
  });

  it('ninguna palabra queda pegada a una cifra («el2026», «2convocatòries»)', () => {
    const malas = todas.flatMap((p) => {
      const t = texto(readFileSync(p, 'utf8'));
      const m = t.match(
        /\b(el|de|del|Actualitzat|Actualizado)\d|\d(convocatòries|convocatorias|punts|puntos)\b/g,
      );
      return m ? [`${p}: ${m.join(', ')}`] : [];
    });
    expect(malas).toEqual([]);
  });

  it('el pie da la fecha en texto, no en ISO', () => {
    const t = texto(readFileSync(`${RAIZ}/ca/index.html`, 'utf8'));
    expect(t).toMatch(/Actualitzat el \d{1,2} de \S+ del \d{4}/);
  });

  it('ningún comentario de código se pinta como texto y nada precede a <!DOCTYPE>', () => {
    const malas = todas.filter((p) => {
      const html = readFileSync(p, 'utf8');
      return !/^<!DOCTYPE html>/i.test(html.trimStart()) || /\/\*|\*\//.test(texto(html));
    });
    expect(malas).toEqual([]);
  });
});
