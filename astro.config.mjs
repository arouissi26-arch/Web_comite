// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

/**
 * Configuració d'Astro — CCV.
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
 * GitHub Pages) sin editar el archivo. Sin variable, todo queda como el
 * contrato: ccv.example.org y raíz `/`.
 *
 * `BASE_PATH` existe por un motivo concreto: GitHub Pages sirve un repositorio
 * en `https://usuario.github.io/<repo>/`, no en la raíz. Sin esta base, todas
 * las rutas absolutas (/fonts, /ca/…) darían 404. En producción real se deja
 * vacía y no cambia nada.
 */
const SITE_URL = process.env.PUBLIC_SITE_URL ?? 'https://ccv.example.org';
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
  i18n: {
    defaultLocale: 'ca',
    locales: ['ca', 'es'],
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  vite: {
    build: { cssCodeSplit: false },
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
