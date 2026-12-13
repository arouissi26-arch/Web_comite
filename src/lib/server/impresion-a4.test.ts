/**
 * impresion-a4.test.ts — el documento impreso es un A4 de verdad.
 *
 * POR QUÉ EXISTE
 * El PDF y el PNG de los comunicados se generan desde el CSS de impresión. Ese
 * CSS tenía cuatro fallos que nadie veía porque nadie comparaba el archivo con
 * el diseño:
 *
 *   1. `@page` declaraba márgenes, pero el generador pasaba OTROS distintos a
 *      `page.pdf()`. Dos fuentes de verdad para la misma medida.
 *   2. El contenido se componía a 0 mm del borde (la caja de página solo la
 *      aplica el navegador al imprimir, no al ver la hoja).
 *   3. El pie con la URL no salía NUNCA: `.doc__foot` no tenía regla de
 *      impresión y una regla global (`footer { display: none !important }`)
 *      lo mataba.
 *   4. El cuerpo se imprimía a 9,6 pt en vez de a 11,5: `.long` (la clase de
 *      texto largo del sitio) ganaba en la cascada al `.doc__body` suelto.
 *
 * Este archivo fija las cuatro cosas por lo que se lee en el código, y las
 * medidas reales se comprueban con `scripts/generate-pdfs.mts` (que genera
 * 2480 × 3508 px a 300 ppp y 210 × 297 mm).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const HOJA = readFileSync('src/components/pages/comunicats/StatementPage.astro', 'utf8');
const BASE = readFileSync('src/styles/base.css', 'utf8');
const GENERADOR = readFileSync('scripts/generate-pdfs.mts', 'utf8');
/*
 * OJO: la hoja tiene DOS `.doc__browser-foot` (pantalla y papel) y dos `body`.
 * Las pruebas de impresión tienen que mirar el bloque de `@media print`, no la
 * primera coincidencia del archivo, o comprueban la regla equivocada.
 */
const IMPRESION = HOJA.slice(HOJA.search(/@media print\s*\{/));

/**
 * Cuerpo de una regla dentro de `@media print`.
 *
 * PROBLEMA REAL: hay reglas con el MISMO selector en pantalla (`.doc__browser-
 * foot { display: none }`) y en papel (`.doc__browser-foot { position: fixed…}`).
 * Un `match` ingenuo devuelve la de pantalla, y el test comprueba lo que no es.
 * Aquí se pide un `ancla` que solo está en la regla del papel.
 */
function reglaImpresion(selector: string, ancla: string): string {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const todas = [...IMPRESION.matchAll(new RegExp(`${esc} \\{([\\s\\S]*?)\\n    \\}`, 'g'))];
  const sinComentarios = (c: string) => c.replace(/\/\*[\s\S]*?\*\//g, '');
  /*
   * SIN COMENTARIOS: los comentarios del CSS explican los errores antiguos
   * («aquí había bottom: 20mm», «width: 174mm») y un `not.toMatch` los
   * encontraría dentro del propio aviso. Se compara solo el código.
   */
  const elegida = todas.map((m) => m[1] ?? '').find((c) => sinComentarios(c).includes(ancla));
  return sinComentarios(elegida ?? todas[0]?.[1] ?? '');
}

describe('el A4 está en un solo sitio', () => {
  it('la hoja declara su caja de página con los márgenes del documento', () => {
    expect(HOJA).toMatch(/@page\s*\{[^}]*size:\s*A4/);
    /* 16 arriba, 18 a los lados, 20 abajo (el inferior, para el pie). */
    expect(HOJA).toMatch(/margin:\s*16mm 18mm 20mm/);
  });

  it('el generador usa EXACTAMENTE los márgenes que declara el CSS', () => {
    /*
     * Chromium necesita que `page.pdf` reciba márgenes para poder pintar el pie
     * (`footerTemplate`), así que hay dos sitios donde consta la medida. El
     * riesgo no es que estén los dos: es que se separen. Si el CSS dice 16/18
     * y el generador 20/25, el PDF deja de parecerse a la vista previa y nadie
     * se entera hasta que alguien mide. Esta prueba los compara.
     */
    const css = HOJA.match(/margin:\s*(\d+)mm\s+(\d+)mm\s+(\d+)mm/)?.slice(1);
    const gen = GENERADOR.match(
      /margin:\s*\{\s*top:\s*'(\d+)mm',\s*right:\s*'(\d+)mm',\s*bottom:\s*'(\d+)mm',\s*left:\s*'(\d+)mm'\s*\}/,
    )?.slice(1, 4);
    expect(css, 'el @page no declara los márgenes').toHaveLength(3);
    expect(gen, 'page.pdf no declara los márgenes').toHaveLength(3);
    /* arriba y abajo iguales, e izquierda = derecha en la hoja. */
    expect(gen).toEqual(css);
    expect(GENERADOR).toMatch(/bottom:\s*'20mm'/);
  });

  it('el contenido se compone dentro de los márgenes también en pantalla', () => {
    /* 210 mm − 18 × 2 = 174 mm. */
    expect(HOJA).toMatch(/width:\s*174mm/);
  });
});

describe('el cuerpo se imprime a tamaño de lectura', () => {
  it('el cuerpo lleva dos clases a propósito', () => {
    /*
     * `.doc__body` a secas pierde contra `.long` (components.css). Con las dos
     * clases, la regla de impresión manda. Sin esto, 11,5 pt se convierten en
     * 9,6 pt sin que nadie lo note.
     */
    expect(HOJA).toMatch(/\.doc__body\.long\s*\{[^}]*font-size:\s*11\.5pt/);
  });

  it('el título no compite con la referencia', () => {
    expect(HOJA).toMatch(/h1\s*\{[^}]*font-size:\s*17pt/);
    expect(HOJA).toMatch(/\.doc__ref-num\s*\{[^}]*font-size:\s*24pt/);
  });
});

describe('el pie impreso no se pierde por el camino', () => {
  it('la regla global no mata el pie del documento', () => {
    /*
     * `footer { display: none !important }` escondía también el pie del
     * comunicado. Ahora apunta a `.site-footer` y al pie del documento se le
     * devuelve el `display` de forma explícita.
     */
    expect(BASE).not.toMatch(/\bnav,\s*footer\s*\{/);
    expect(BASE).toMatch(/\.site-footer/);
  });

  it('el generador pone el pie al borde de la página, no detrás del texto', () => {
    expect(GENERADOR).toMatch(/displayHeaderFooter:\s*true/);
    expect(GENERADOR).toMatch(/footerTemplate/);
    /* Y lee la URL del propio documento, no la reconstruye. */
    expect(GENERADOR).toMatch(/\[data-doc-url\]/);
  });
});

describe('imprimir con Ctrl+P también sale bien', () => {
  it('hay un pie para el navegador, aparte del del generador', () => {
    /*
     * El generador pinta su propio pie (`footerTemplate`). Pero quien pulsa
     * Ctrl+P no pasa por el generador, y Chrome NO añade encabezados ni pies
     * salvo que el usuario los marque en el diálogo: medido, el papel salía
     * sin URL. Este elemento cubre ese caso.
     */
    expect(HOJA).toMatch(/class="doc__browser-foot"/);
    expect(HOJA).toMatch(/doc__browser-foot-url/);
    expect(HOJA).toMatch(/doc__browser-foot-ref/);
    /* En pantalla, oculto: no es parte del documento en la web. */
    expect(HOJA).toMatch(/\.doc__print-url,\s*\n\s*\.doc__browser-foot\s*\{\s*\n\s*display: none;/);
  });

  it('el pie del navegador se ancla con bottom: 0, no con el margen en mm', () => {
    /*
     * En Chrome, un `position: fixed` con `bottom: 20mm` dentro de una página
     * con márgenes se queda a media hoja (reproducido en un documento mínimo:
     * 256 mm). `bottom: 0` es el borde del área de contenido, que ya está por
     * dentro de los 20 mm del margen.
     */
    const regla = reglaImpresion('.doc__browser-foot', 'position: fixed');
    expect(regla).toMatch(/bottom: 0;/);
    expect(regla).not.toMatch(/bottom: \d+mm/);
  });

  it('el generador marca el documento para que no salgan dos pies', () => {
    /*
     * Con márgenes de página, Chrome respeta el margen y el pie de CSS quedaba
     * dentro TAMBIÉN: la URL salía dos veces en el mismo PDF (medido).
     */
    expect(GENERADOR).toMatch(/data-pdf-generator/);
    expect(HOJA).toMatch(/html\[data-pdf-generator\][\s\S]{0,120}display: none/);
  });

  it('ningún ancestro del pie lo captura ni lo recorta', () => {
    /*
     * Dos trampas que costaron medidas:
     *  · `position: relative` en la hoja → el pie se ancla a ella.
     *  · `overflow: clip` en `html` → el `fixed` se ancla al contenedor de
     *    recorte (256 mm en todas las páginas).
     */
    expect(IMPRESION).toMatch(/:global\(html\) \{[\s\S]{0,600}overflow: visible !important;/);
    const hoja = reglaImpresion('.doc__sheet', 'background: none');
    expect(hoja).not.toMatch(/position: relative/);
  });

  it('el cuerpo no fija su ancho a mano', () => {
    /* `body { width: 174mm }` era otra ancla falsa para el pie. */
    const body = reglaImpresion(':global(body)', '--print-paper');
    expect(body).not.toMatch(/width: 174mm/);
  });

  it('la URL del pie es la del idioma, no siempre «comunicats»', () => {
    /* Antes se escribía a mano con /comunicats/ fijo. */
    expect(HOJA).toMatch(/locale === 'ca' \? 'comunicats' : 'comunicados'/);
    expect(HOJA).toMatch(/data-doc-url=\{docUrl\}/);
  });
});

describe('el PNG sirve para imprimir, no para una pantalla', () => {
  it('se rasteriza a 300 ppp con metadatos de densidad', () => {
    /* 300 ppp sobre A4 = 2480 × 3508 px. Un PNG de 1440 px son 174 ppp. */
    expect(GENERADOR).toMatch(/dpi\s*=\s*300/);
    expect(GENERADOR).toMatch(/dpi=\(300,\s*300\)/);
  });

  it('el botón descarga el archivo y no abre el diálogo de impresión', () => {
    /* Antes: <button data-print> decía «Descarga en PDF» y llamaba a print(). */
    expect(HOJA).toMatch(/href=\{pdfHref\}\s+download/);
    expect(HOJA).toMatch(/href=\{pngHref\}\s+download/);
  });
});

describe('las fuentes llegan al PDF y a GitHub Pages', () => {
  it('los @font-face no usan rutas absolutas', () => {
    /*
     * `url('/fonts/…')` funciona en la raíz del dominio (Vercel) y NO en una
     * subcarpeta (GitHub Pages, donde el sitio vive en /Web_comite/). Se
     * empaquetan con el build para que Vite resuelva la URL con el `base`.
     */
    const fuentes = readFileSync('src/styles/fonts.css', 'utf8');
    expect(fuentes).not.toMatch(/url\('\/fonts\//);
    expect(fuentes).toMatch(/url\('\.\.\/fonts\//);
  });

  it('el generador sirve por HTTP, no con file://', () => {
    /* Chrome bloquea las fuentes en file:// y el PDF sale con las de reserva. */
    expect(GENERADOR).not.toMatch(/page\.goto\(`file:\/\//);
    expect(GENERADOR).toMatch(/127\.0\.0\.1/);
  });
});
