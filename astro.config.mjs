import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://ccv.example.org",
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
});
