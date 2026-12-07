import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://ccv.example.org",
  output: "static",
  build: { inlineStylesheets: "auto" },
  vite: {
    server: { host: "0.0.0.0", allowedHosts: true },
  },
  i18n: {
    defaultLocale: "ca",
    locales: ["ca", "es"],
    routing: { prefixDefaultLocale: true },
  },
});
