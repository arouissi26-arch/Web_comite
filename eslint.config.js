// @ts-check
/**
 * eslint.config.js — reglas de código para la CCV.
 * Objetivo: código que un estudiante pueda leer y corregir con ayuda de una IA.
 * No se persigue estilo (eso lo hace Prettier): se persiguen errores reales.
 */
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', '.astro/**', '.tmp-shot/**', 'public/og/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    rules: {
      // Los tipos son obligatorios (TS estricto); `any` explícito se revisa.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      // Accesibilidad: sin esto, los componentes se degradan con el tiempo.
      'astro/no-unused-define-vars-in-style': 'error',
      // Mensajes claros para quien mantenga el proyecto.
      'no-console': ['warn', { allow: ['warn', 'error', 'log'] }],
    },
  },
  {
    // Scripts de build: viven en Node, no en el navegador.
    files: ['scripts/**/*.mjs', '*.config.js'],
    languageOptions: { globals: { ...globals.node } },
    rules: { 'no-console': 'off' },
  },
  {
    // render-og.mjs es Node, pero los callbacks que pasa a Playwright se
    // ejecutan DENTRO de la página: esos cuerpos ven `document`, `window`...
    files: ['scripts/render-og.mjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: { 'no-console': 'off' },
  },
  {
    // Scripts de isla (bloques <script> de .astro y módulos TS): navegador.
    files: ['src/**/*.ts', 'src/**/*.astro'],
    languageOptions: { globals: { ...globals.browser } },
  },
);
