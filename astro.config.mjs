// @ts-check
import { defineConfig } from 'astro/config';

/**
 * Configuració d'Astro — CCV.
 * Sortida 100% estàtica (allotjament gratuït: Cloudflare Pages / Netlify).
 * CSS en un sol fitxer: menys peticions i menys bytes crítics en 3G mòbil.
 *
 * NOTA (tokens): l'ordre de @layer viu al primer fitxer que s'importa
 * (src/styles/tokens.css declara `@layer tokens, reset, base, components, utilities;`).
 * Aquí no es toca el CSS: lightningcss no ha de reescriure res del disseny.
 */
export default defineConfig({
  site: 'https://ccv.example.org',
  output: 'static',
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
