import { defineConfig } from "astro/config";

/*
 * Origen y subdirectorio del despliegue.
 *
 * - Local y CI: sin variables → `https://ccv.example.org` y raíz, como siempre.
 * - GitHub Pages: el workflow pasa PUBLIC_SITE_URL=https://<usuario>.github.io
 *   y BASE_PATH=/Web_comite. Astro usa `base` para prefijar sus propios
 *   activos (`/_astro/...`) y `import.meta.env.BASE_URL`, que es de donde
 *   `pathFor` saca el prefijo de todos los enlaces internos.
 */
const SITE_URL = process.env.PUBLIC_SITE_URL ?? "https://ccv.example.org";
const BASE = `${(process.env.BASE_PATH ?? "").replace(/\/+$/, "")}/`;

export default defineConfig({
  site: SITE_URL,
  base: BASE,
  output: "static",
  build: { inlineStylesheets: "auto" },
  /* La barra de herramientas de desarrollo se planta encima del contenido en
     las capturas de revisión: fuera. No afecta a producción. */
  devToolbar: { enabled: false },
  vite: {
    server: { host: "0.0.0.0", allowedHosts: true },
  },
  i18n: {
    defaultLocale: "ca",
    locales: ["ca", "es"],
    routing: { prefixDefaultLocale: true },
  },
  /*
   * La raíz del sitio es la versión catalana. Astro NO prefija los redirects
   * con `base`, así que el destino lleva el prefijo a mano: en local `/ca/`,
   * en Pages `/Web_comite/ca/`.
   */
  redirects: {
    "/": `${BASE}ca/`,
  },
});
