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

describe.skipIf(!hay)('la imagen para redes (og:image) existe de verdad', () => {
  /*
   * DEFECTO ENCONTRADO EN LA REVISIÓN
   *
   * `BaseLayout` declaraba `/og/ccv-og-ca.png` y `/og/ccv-og-es.png`, pero el
   * generador (`scripts/render-og.mjs`) y el verificador
   * (`scripts/check-og.mjs`) sólo producían `ccv-og.png`. Las dos URLs daban
   * 404: al compartir cualquier página en WhatsApp, Telegram o X la vista
   * previa salía sin imagen. Nadie lo vio porque nadie comprobaba que el
   * fichero declarado existiera.
   *
   * Esta prueba lee el `og:image` REAL del HTML construido y exige que el
   * fichero esté en el build.
   */
  /* La ficha de un comunicado solo existe si hay comunicados publicados: sin
     contenido real no se generan (los ejemplos no se publican). */
  const paginas = ['ca/index.html', 'es/index.html', 'ca/comunicats/2027-001/index.html'].filter(
    (p) => !p.includes('comunicats/') || existsSync(`${RAIZ}/${p}`),
  );

  for (const pagina of paginas) {
    it(`${pagina} declara una og:image que existe`, () => {
      const html = leer(pagina);
      const m = /<meta property="og:image" content="([^"]+)"/.exec(html);
      expect(m).not.toBeNull();
      const url = new URL(m![1]!);
      const ruta = url.pathname.replace(/^\//, '');
      expect(existsSync(`${RAIZ}/${ruta}`)).toBe(true);
    });
  }
});

describe('la tarjeta de redes no puede quedarse desfasada', () => {
  /*
   * El PNG versionado (`public/og/ccv-og.png`) se generaba antes de que la
   * comisión cambiara de nombre y de dominio. El fichero que se compartía en
   * WhatsApp decía «Comissió de Comunicació de Vagues» y «ccv.example.org»
   * —un dominio de ejemplo— mientras el SVG de origen ya decía «Comissió
   * d'Estudiants FEDAC Amílcar» y «cefa.cat».
   *
   * `check-og.mjs` sólo comparaba el hash de la PALETA, que no había cambiado.
   * Ahora guarda también el hash del SVG completo (textos incluidos) y falla
   * en el prebuild si el PNG no se regeneró. Esta prueba comprueba que ese
   * mecanismo existe y que los metadatos están al día.
   */
  it('og-version.json guarda un hash del contenido, no sólo de la paleta', () => {
    const meta = JSON.parse(readFileSync('public/og/og-version.json', 'utf8'));
    expect(meta.svgHash).toMatch(/^[0-9a-f]{12}$/);
  });

  it('check-og.mjs compara el contenido del SVG', () => {
    const script = readFileSync('scripts/check-og.mjs', 'utf8');
    expect(script).toContain('svgHash');
    expect(script).toContain('buildOgSvg');
  });

  it('el generador de la tarjeta usa el dominio real, no uno de ejemplo', () => {
    const svg = readFileSync('scripts/lib/og-svg.mjs', 'utf8');
    expect(svg).toContain('cefa.cat');
    expect(svg).not.toContain('example.org');
  });
});

describe.skipIf(!hay)('la web se puede guardar en la pantalla de inicio', () => {
  /*
   * HUECO ENCONTRADO EN LA REVISIÓN
   *
   * Sólo existía `favicon.svg`. iOS no usa SVG como icono de pantalla de
   * inicio, así que al añadir la web a un iPhone no aparecía nada; y sin
   * `manifest` Android tampoco tenía de dónde sacar iconos ni nombre.
   */
  it('declara apple-touch-icon y manifest, y los dos ficheros existen', () => {
    const html = leer('ca/index.html');
    const apple = /<link rel="apple-touch-icon" href="([^"]+)"/.exec(html);
    const manifest = /<link rel="manifest" href="([^"]+)"/.exec(html);
    expect(apple).not.toBeNull();
    expect(manifest).not.toBeNull();
    expect(existsSync(`${RAIZ}${apple![1]!}`)).toBe(true);
    expect(existsSync(`${RAIZ}${manifest![1]!}`)).toBe(true);
  });

  it('el manifest declara los dos tamaños de icono y están en el build', () => {
    const m = JSON.parse(readFileSync(`${RAIZ}/manifest.webmanifest`, 'utf8'));
    const tam = m.icons.map((i: { sizes: string }) => i.sizes);
    expect(tam).toContain('192x192');
    expect(tam).toContain('512x512');
    for (const icono of m.icons) {
      expect(existsSync(`${RAIZ}${icono.src}`)).toBe(true);
    }
  });
});

describe.skipIf(!hay)('la política de privacidad no pide algo imposible', () => {
  /*
   * DEFECTO ENCONTRADO EN LA REVISIÓN
   *
   * La sección «Els teus drets» decía «escrivint al correu de la comissió»,
   * pero el correo no está configurado (`CONTACT_EMAIL` vacío, y la propia
   * página lo admite en otro párrafo) y no había ningún enlace. Un derecho que
   * la página no permite ejercer.
   *
   * Ahora, si no hay correo, el texto remite al formulario Y lo enlaza. Si
   * alguien configura el correo, vuelve la variante que lo menciona.
   */
  const html = leer('ca/privacitat/index.html');

  it('mientras no haya correo, remite al formulario y lo enlaza', () => {
    const texto = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const hayCorreo = /Correu de la comissió\s*<|mailto:/.test(html);
    if (!hayCorreo) {
      expect(texto).toMatch(/formulari de contacte/);
      expect(html).toContain('/ca/contacte/');
    }
  });

  it('«Pendent de revisió jurídica» no sale duplicado', () => {
    /* Salía en la línea de metadatos y otra vez como etiqueta del recuadro. */
    const veces = (html.match(/Pendent de revisió jurídica/g) || []).length;
    expect(veces).toBe(1);
  });
});
