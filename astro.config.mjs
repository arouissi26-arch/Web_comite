// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import { satteri } from '@astrojs/markdown-satteri';

/**
 * Configuració d'Astro — CEFA.
 * Sortida 100% estàtica (allotjament gratuït: Cloudflare Pages / Netlify).
 * CSS en un sol fitxer: menys peticions i menys bytes crítics en 3G mòbil.
 *
 * NOTA (tokens): l'ordre de @layer viu al primer fitxer que s'importa
 * (src/styles/tokens.css declara `@layer tokens, reset, base, components, utilities;`).
 * Aquí no es toca el CSS: lightningcss no ha de reescriure res del disseny.
 */
/**
 * Guardia de contenido: NO vive aquí.
 *
 * Se probó a engancharlo con una integración en `astro:build:start`, pero una
 * integración corre fuera del bundle de Astro y no puede importar el módulo
 * virtual `astro:content` (Node falla con «Received protocol 'astro:'»). El
 * guardia vive en `src/lib/server/build-guard.ts` y se ejecuta desde
 * `PageLayout`, que sí está dentro del bundle y sí ve las colecciones.
 * Resultado equivalente: si el contenido no cumple, el build no genera HTML.
 */
/**
 * Destino del build.
 *
 * `PUBLIC_SITE_URL` permite construir para un dominio real (o para una demo en
 * GitHub Pages) sin editar el archivo. Sin variable, todo queda en el
 * dominio del proyecto: cefa.cat y raíz `/`.
 *
 * `BASE_PATH` existe por un motivo concreto: GitHub Pages sirve un repositorio
 * en `https://usuario.github.io/<repo>/`, no en la raíz. Sin esta base, todas
 * las rutas absolutas (/fonts, /ca/…) darían 404. En producción real se deja
 * vacía y no cambia nada.
 */
/**
 * URL DEL SITIO, A PRUEBA DE VALORES MALOS.
 *
 * Antes: `process.env.PUBLIC_SITE_URL ?? 'https://cefa.cat'`.
 * Eso parecía razonable y rompía el build en Vercel con «! Invalid URL»,
 * porque `??` sólo cae al valor por defecto si la variable NO EXISTE. En
 * Vercel se crea la variable y se deja vacía (o se escribe sin `https://`):
 * `''` y `'miweb.vercel.app'` llegan tal cual a Astro, que no puede parsearlas.
 *
 * Ahora se valida: si no es una URL completa, se usa el marcador de siempre y
 * se avisa en el log. El build sigue adelante — una web con canonical de
 * ejemplo es un problema, pero un despliegue que no existe es peor y tapa
 * todos los demás.
 */
function urlDelSitio() {
  const crudo = (process.env.PUBLIC_SITE_URL ?? '').trim();
  if (crudo === '') {
    console.warn(
      '[config] PUBLIC_SITE_URL está vacía o no existe: el sitio se construye con ' +
        'https://cefa.cat. Los enlaces del correo NO funcionarán hasta que la pongas.',
    );
    return 'https://cefa.cat';
  }
  try {
    const u = new URL(crudo);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('protocolo');
    return u.origin;
  } catch {
    const conHttps = `https://${crudo.replace(/\/+$/, '')}`;
    try {
      new URL(conHttps);
      console.warn(
        `[config] PUBLIC_SITE_URL no tiene protocolo («${crudo}»): se usa ${conHttps}. ` +
          'Corrígela en Vercel para no depender de esto.',
      );
      return conHttps;
    } catch {
      console.warn(
        `[config] PUBLIC_SITE_URL no es una URL («${crudo}»): se construye con ` +
          'https://cefa.cat. Revísala en Vercel.',
      );
      return 'https://cefa.cat';
    }
  }
}

const SITE_URL = urlDelSitio();
/* Astro espera `base` con barra final («/» o «/Web_comite/»). */
const BASE_PATH = `${(process.env.BASE_PATH ?? '').replace(/\/+$/, '')}/`;

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  /*
   * Astro 7: `output: 'hybrid'` FUE ELIMINADO (el esquema lo rechaza con un
   * mensaje explícito). El modo mixto se consigue con `output: 'static'` —el
   * valor por defecto— y `export const prerender = false` SOLO en las rutas
   * que necesitan servidor (/api/*, /admin).
   *
   * Efecto: todas las páginas públicas siguen generándose como HTML estático
   * en el build, igual que antes. Solo esas rutas se convierten en funciones.
   */
  output: 'static',
  adapter: vercel({ maxDuration: 45 }),
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
  /*
   * ═══════════════════════════════════════════════════════════════════════════
   * EL 403 QUE DEJABA EL PANEL SIN PODER ENTRAR
   * ═══════════════════════════════════════════════════════════════════════════
   *
   * Astro comprueba por su cuenta que un POST de formulario venga del mismo
   * sitio, y lo hace comparando el `Origin` con `url.origin` EN TEXTO EXACTO.
   * Esa comprobación se rompe en cuanto la URL de la petición no coincide
   * carácter a carácter con el `Origin` del navegador, que es justo lo que pasa
   * detrás de un proxy como el de Vercel o cuando el `Host` trae el puerto:
   *
   *     Origin: https://cefa.cat
   *     Host:   cefa.cat:443      → url.origin = https://cefa.cat:443  ≠  ✗
   *
   * Resultado: TODOS los formularios del panel respondían
   * «Cross-site POST form submissions are forbidden» —un 403 en texto plano,
   * sin página, sin explicación— y el formulario se repintaba. Desde fuera se
   * ve exactamente como «el admin no funciona»: escribes la contraseña, pulsas,
   * y vuelves a la misma pantalla. Medido y reproducido en el build real.
   *
   * POR QUÉ QUITARLA NO ABRE NADA
   * La protección de verdad ya está en el código, endpoint por endpoint:
   * `originAllowed()` compara el `Origin` con el `Host` de la petición —el
   * dato que un sitio ajeno NO puede falsificar— y acepta los dos esquemas.
   * Es más estricta y más correcta que la de Astro, que además solo mira el
   * texto. Todos los endpoints que escriben en la base la llaman antes de
   * tocar nada, y los que no (webhooks) van con firma propia.
   */
  security: { checkOrigin: false },
  /*
   * El cuerpo de los comunicados es una cadena Markdown del frontmatter (no el
   * cuerpo del archivo), así que se renderiza con `render()` sobre una entrada
   * sintética y necesita el mismo procesador que el resto del sitio. El
   * `<Content />` de las colecciones sigue funcionando igual: esto solo añade
   * la vía para el Markdown que vive en el frontmatter.
   */
  markdown: { processor: satteri() },
  i18n: {
    defaultLocale: 'ca',
    locales: ['ca', 'es'],
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  vite: {
    build: {
      /*
       * SEPARAR EL CSS POR PÁGINA NO SE TOCA SIN MEDIR.
       *
       * Estaba en `false` y, junto con `inlineStylesheets: 'always'`, el CSS de
       * TODO el sitio se emitía DUPLICADO dentro del HTML de cada página:
       * `@layer tokens`, `@layer base` y `@layer components` aparecían dos
       * veces, con longitudes idénticas byte a byte (2610, 4642 y 10955), y los
       * 6 `@font-face` salían 12. La portada pesaba 227 KB de HTML.
       *
       * Con `true` cada página lleva sólo su CSS, una vez: la portada baja a
       * 74 KB y las internas a 52–58 KB. Sigue yendo TODO embebido (nada de
       * hojas externas que bloqueen el render) y verificado que no cambia lo
       * que se ve: fuentes cargadas, colores de la paleta y el pie del
       * comunicado impreso sigue a 276 mm con una sola URL.
       */
      cssCodeSplit: true,
    },
    server: {
      // El preview de este entorno se sirve desde un host aleatorio
      // (*.e2b.app). Sin esta lista, Vite responde 403 y el usuario ve una
      // página en blanco. No afecta al build estático.
      allowedHosts: ['.e2b.app', 'localhost', '127.0.0.1'],
    },
  },
  // La barra de desarrollo de Astro se colaba en las capturas y en la imagen
  // OG (se incrusta en el HTML servido). Es una herramienta, no producto:
  // fuera por defecto y se activa con `astro dev --toolbar` si hace falta.
  devToolbar: { enabled: false },
});
