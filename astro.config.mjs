// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// Hosting estático gratuito: sin adaptador (salida 100 % estática).
// TODO: sustituir `site` por el dominio final antes de publicar.
export default defineConfig({
  site: "https://ccv-institut.example",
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
    }),
  ],
});
