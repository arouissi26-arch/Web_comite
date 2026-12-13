/**
 * metadatos.test.ts — la pestaña del navegador y el resultado de Google.
 *
 * DEFECTOS ENCONTRADOS EN LA REVISIÓN
 *
 *  · El <title> de la portada medía 102 caracteres en catalán y 107 en
 *    español. Google corta alrededor de 60 y la pestaña todavía antes, así que
 *    lo único que se leía era «CEFA · Comissió d'Estudiants FEDAC Amílcar —»:
 *    el nombre, que ya está en el logotipo, y ninguna pista del contenido.
 *
 *  · Las páginas legales rellenaban `description` con `pendingBody`, el aviso
 *    de que el texto está pendiente de revisión. Google resumía la página de
 *    privacidad con «aquest text és un esborrany i no pot considerar-se
 *    definitiu». Eso describe un problema interno, no el contenido.
 *
 * Este test fija las dos cosas sobre el HTML YA CONSTRUIDO, que es lo que ve
 * el buscador. Necesita `npm run build` antes (el CI lo hace en ese orden).
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

const RAIZ = ['.vercel/output/static', 'dist'].find((d) => existsSync(`${d}/ca/index.html`));
const hay = Boolean(RAIZ);
const leer = (f: string): string => (RAIZ ? readFileSync(`${RAIZ}/${f}`, 'utf8') : '');

/** Texto del <title>, ya desescapado de entidades. */
function titulo(html: string): string {
  const m = /<title>([^<]*)<\/title>/.exec(html);
  return (m?.[1] ?? '')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function descripcion(html: string): string {
  const m = /<meta name="description" content="([^"]*)"/.exec(html);
  return (m?.[1] ?? '').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}

const PAGINAS = [
  'ca/index.html',
  'es/index.html',
  'ca/privacitat/index.html',
  'ca/avis-legal/index.html',
  'es/privacidad/index.html',
  'es/aviso-legal/index.html',
];

describe.skipIf(!hay)('metadatos del build', () => {
  for (const pagina of PAGINAS) {
    describe(pagina, () => {
      it('el título cabe en una pestaña', () => {
        const t = titulo(leer(pagina));
        expect(t.length).toBeGreaterThan(10);
        expect(t.length).toBeLessThanOrEqual(65);
      });

      it('tiene una descripción con longitud útil', () => {
        const d = descripcion(leer(pagina));
        expect(d.length).toBeGreaterThanOrEqual(50);
        expect(d.length).toBeLessThanOrEqual(165);
      });

      it('la descripción no es el aviso de borrador', () => {
        /* El texto de `pendingBody`: si vuelve, el buscador lo publica. */
        expect(descripcion(leer(pagina))).not.toMatch(/esborrany|borrador/i);
      });
    });
  }
});
