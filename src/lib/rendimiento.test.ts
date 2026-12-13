/**
 * rendimiento.test.ts — la primera pintura con mala cobertura.
 *
 * HALLAZGO MEDIDO
 *
 * El `<head>` precargaba los dos woff2. Con 3G emulado (400 kbps, 400 ms de
 * latencia), tres medidas por variante:
 *
 *   · con preload:  FCP 6.168 ms
 *   · sin preload:  FCP 4.474 ms
 *
 * El `preload` adelantaba la descarga pero el navegador RETENÍA la primera
 * pintura esperándola. Y sobraba: la hoja lleva `font-display: swap`, que ya
 * pinta con la reserva mientras llega la real.
 *
 * Antes de eso había un defecto relacionado: el `preload` apuntaba a
 * `/fonts/…` y el `@font-face` a `/_astro/…`, así que cada fuente se
 * descargaba DOS veces (4 peticiones, 84 KB de más).
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

const RAIZ = ['.vercel/output/static', 'dist'].find((d) => existsSync(`${d}/ca/index.html`));
const leer = (f: string): string => (RAIZ ? readFileSync(`${RAIZ}/${f}`, 'utf8') : '');

describe.skipIf(!RAIZ)('el HTML construido no se sabotea a sí mismo', () => {
  const html = leer('ca/index.html');

  it('no precarga fuentes', () => {
    /*
     * Si alguien vuelve a añadir un `<link rel="preload" as="font">`, que lo
     * haga con la medición delante: aquí está documentado por qué no está.
     */
    expect(html).not.toMatch(/<link[^>]+rel="preload"[^>]+as="font"/);
  });

  it('declara font-display: swap, que es lo que hace innecesario el preload', () => {
    expect(html).toContain('font-display:swap');
  });

  it('cada fuente se declara una sola vez en el CSS', () => {
    /*
     * El fallo de las dos rutas (`/fonts/…` y `/_astro/…`) hacía que el
     * navegador pidiera cuatro ficheros donde hay dos.
     */
    const urls = [...html.matchAll(/url\((\/[^)]+\.woff2)\)/g)].map((m) => m[1]);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('no queda ninguna referencia a la copia de public/fonts en el HTML', () => {
    /* Esa copia existe sólo para que render-og.mjs lea los ficheros de disco. */
    expect(html).not.toContain('href="/fonts/');
    expect(html).not.toContain('url(/fonts/');
  });
});

describe.skipIf(!RAIZ)('el CSS no se duplica dentro de la página', () => {
  /*
   * DEFECTO ENCONTRADO
   *
   * La combinación `inlineStylesheets: 'always'` + `cssCodeSplit: false`
   * emitía el CSS de todo el sitio DOS VECES dentro del `<style>` de cada
   * página: `@layer tokens`, `@layer base` y `@layer components` salían
   * duplicados con longitudes idénticas (2610, 4642, 10955) y los 6
   * `@font-face` salían 12. La portada pesaba 227 KB de HTML; ahora 74 KB.
   *
   * No rompía nada visible, por eso nadie lo vio: es peso muerto que se
   * descarga en cada visita.
   */
  for (const pagina of ['ca/index.html', 'es/index.html', 'ca/avis-legal/index.html']) {
    it(`${pagina} declara cada capa y cada fuente una sola vez`, () => {
      const html = leer(pagina);
      for (const capa of ['@layer tokens', '@layer base', '@layer components']) {
        expect(html.split(capa).length - 1).toBe(1);
      }
      const fuentes = (html.match(/@font-face/g) ?? []).length;
      expect(fuentes).toBeLessThanOrEqual(8);
    });
  }
});
