import pluginAstro from "eslint-plugin-astro";
import * as astroParser from "astro-eslint-parser";
import tsParser from "@typescript-eslint/parser";

export default [
  {
    ignores: ["dist/**", "node_modules/**", ".astro/**", "src/content/**"],
  },
  ...pluginAstro.configs.recommended,
  {
    files: ["**/*.astro"],
    languageOptions: {
      parser: astroParser,
      parserOptions: {
        parser: tsParser,
        extraFileExtensions: [".astro"],
      },
    },
  },
  {
    rules: {
      "astro/no-set-html-directive": "error",
    },
  },
];
