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
    ignores: [
      'dist/**',
      'node_modules/**',
      '.astro/**',
      '.tmp-shot/**',
      'public/og/**',
      /* Salida del adaptador de Vercel y de los tests: no es código fuente. */
      '.vercel/**',
      'coverage/**',
      'backups/**',
    ],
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
    /* Scripts de build y configuración: viven en Node, no en el navegador.
       `*.config.mjs` incluye astro.config.mjs, que lee `process.env` para el
       destino del build (GitHub Pages) y fallaba el lint por `no-undef`. */
    files: ['scripts/**/*.mjs', '.claude/**/*.mjs', '*.config.js', '*.config.mjs'],
    languageOptions: { globals: { ...globals.node } },
    rules: { 'no-console': 'off' },
  },
  {
    /* Herramientas de auditoría y capturadores: son scripts de Node, pero los
       cuerpos que se pasan a page.evaluate()/addInitScript() se ejecutan DENTRO
       del navegador y usan document, window y los observers de Performance. Se
       les dan los dos juegos de globals, igual que a render-og.mjs. */
    /*
     * `chat-multimensaje.mjs` entra aquí por la misma razón: su
     * `addInitScript` se ejecuta DENTRO de la página y usa `document`/`window`
     * para hacer de Cloudflare. Sin estos globals, el lint lo daba por roto.
     */
    files: [
      'scripts/auditoria-*.{mjs,cjs}',
      'scripts/captura-*.mjs',
      'scripts/chat-multimensaje.mjs',
    ],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: {
      'no-console': 'off',
      /* Los .cjs son CommonJS a propósito: se ejecutan con `node` sin build. */
      '@typescript-eslint/no-require-imports': 'off',
    },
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
