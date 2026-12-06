import { defineConfig } from "astro/config";

// PENDENT: `site` (dominio real) lo aportará el cliente (P1 del cuestionario
// pre-flight). No se inventa ninguna URL: se configurará aquí cuando exista
// dominio. Ver PENDENTS.md (ID PEND-01).
export default defineConfig({
  // Sin `site` hasta tener dominio real: las URLs absolutas (OG, sitemap,
  // hreflang absolutos) se activarán en la Fase 6 con el dominio confirmado.
  i18n: {
    defaultLocale: "ca",
    locales: ["ca", "es", "en"],
    routing: {
      // Rutas siempre con prefijo: /ca/... y /es/... (sección 4 del encargo).
      prefixDefaultLocale: true,
    },
  },
  build: {
    format: "directory",
  },
  server: {
    // Solo los hosts de previsualización de Arena, además de localhost.
    allowedHosts: [".e2b.app"],
  },
  vite: {
    server: {
      allowedHosts: [".e2b.app"],
      watch: { ignored: ["**/.cache/**"] },
    },
  },
});
