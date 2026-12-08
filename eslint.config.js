// ESLint (flat config) — lint del repo. Execució: `npm run lint`.
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';

export default defineConfig(
  { ignores: ['dist/**', '.astro/**', 'node_modules/**', 'coverage/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    rules: {
      // El projecte és TS estricte; els `any` només si és imprescindible.
      '@typescript-eslint/no-explicit-any': 'error',
      // Variables d'ús únic en templates d'Astro.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // Scripts de Node (check:tokens, color, screenshot): globals de Node.
    // `document`/`window` només apareixen dins els callbacks de
    // page.evaluate() de screenshot.mjs (s'executen al browser).
    files: ['scripts/**/*.{mjs,js}'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
        document: 'readonly',
        window: 'readonly',
        // Usats dins callbacks de page.evaluate() (screenshot / verify-facts).
        setTimeout: 'readonly',
        getComputedStyle: 'readonly',
        URL: 'readonly',
        Event: 'readonly',
      },
    },
  },
);
