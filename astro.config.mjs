import { defineConfig } from "astro/config";

const configuredSite = process.env.PUBLIC_SITE_URL;
const productionSite =
  configuredSite?.startsWith("https://") &&
  !new URL(configuredSite).hostname.endsWith(".invalid")
    ? configuredSite
    : undefined;

export default defineConfig({
  output: "static",
  site: productionSite,
  compressHTML: true,
  build: {
    format: "directory",
  },
});
