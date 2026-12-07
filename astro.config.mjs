// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// Hosting estático gratuito: sin adaptador (salida 100 % estática).
// TODO: sustituir `site` por el dominio final antes de publicar.
export default defineConfig({
  site: "https://ccv-institut.example",
  // Solo desarrollo: el servidor de preview del entorno llega con un host
  // propio (`.e2b.app`). No afecta al build ni al sitio publicado.
  vite: {
    server: { allowedHosts: [".e2b.app"] },
  },
  integrations: [
    // El espécimen vive fuera de src/pages/ porque Astro ignora los
    // archivos que empiezan por "_" y la URL acordada es /ca/_sistema.
    {
      name: "specimen-route",
      hooks: {
        "astro:config:setup": ({ injectRoute }) => {
          injectRoute({
            pattern: "/ca/_sistema",
            entrypoint: "./src/specimen/sistema.astro",
          });
        },
      },
    },
    sitemap({
      // Ninguna URL con "_" entra en el sitemap (espécimen y afines).
      filter: (page) => !page.includes("_"),
      // Alternates hreflang en el propio sitemap (petición del contrato).
      // Nota: en @astrojs/sitemap la opción se llama `i18n` y necesita los
      // códigos como claves; el paquete con `xhtml:link` solo emite los
      // alternates si el HTML declara <html lang> — ya lo hace BaseLayout.
      i18n: {
        defaultLocale: "ca",
        locales: { ca: "ca", es: "es" },
      },
    }),
  ],
});
