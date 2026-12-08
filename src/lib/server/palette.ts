/**
 * lib/server/palette.ts — LECTURA de tokens.css en TIEMPO DE BUILD.
 *
 * SÓLO SERVIDOR. Importar esto desde un componente que acabe en el bundle del
 * cliente rompe el build (node:fs). Por eso vive separado de lib/tokens.ts.
 * Lo pueden usar rutas .astro y scripts de build, nunca scripts de islas.
 */
import { readFileSync } from 'node:fs';

import { resolve } from 'node:path';

/* La ruta se resuelve contra el cwd del proyecto (Astro siempre ejecuta el
   build desde la raíz). Evita depender de import.meta.url, que cambia cuando
   el código se empaqueta en dist/. */
const TOKENS_PATH = resolve(process.cwd(), 'src/styles/tokens.css');

let cache: Record<string, string> | null = null;

/** Mapa token → hex, extraído del bloque @palette de tokens.css. */
export function palette(): Record<string, string> {
  if (cache) return cache;
  const css = readFileSync(TOKENS_PATH, 'utf8');
  const block = css.split('BLOQUE @palette')[1]?.split('FIN BLOQUE')[0] ?? '';
  const map: Record<string, string> = {};
  for (const line of block.split('\n')) {
    const m = line.match(/^\s*(--[\w-]+)\s+(#[0-9A-Fa-f]{3,8})\s*$/);
    if (m?.[1] && m[2]) map[m[1]] = m[2];
  }
  cache = map;
  return map;
}

/** Hex de un token de paleta. Falla en build si no existe. */
export function tokenHex(name: string): string {
  const value = palette()[name];
  if (!value) {
    throw new Error(
      `[tokens] ${name} no está en el bloque @palette de tokens.css. ` +
        `Añádelo antes de usarlo como valor literal.`,
    );
  }
  return value;
}

/** Mapa CSS de variables, útil para style="..." */
export function cssVars(names: readonly string[]): string {
  return names.map((n) => `${n}:${tokenHex(n)}`).join(';');
}
