#!/usr/bin/env node
/**
 * scripts/static-out.mjs — deja el build estático en `dist/`, como siempre.
 *
 * POR QUÉ HACE FALTA
 * Al añadir el adaptador de Vercel, Astro cambia la estructura de salida:
 *   · con adaptador → `dist/client/` + `.vercel/output/static/`
 *   · sin adaptador → `dist/`
 *
 * `robots.mjs`, `sitemap.mjs`, `check-budget.mjs` y el workflow de GitHub Pages
 * (que publica `dist`) esperan el layout plano. En vez de tocar los cuatro,
 * este paso copia la salida estática a `dist/` para que TODOS sigan viendo lo
 * mismo. Vercel ignora `dist/`: él usa `.vercel/output/`.
 *
 * Es idempotente y no borra nada que no haya generado el propio build.
 */
import { existsSync, cpSync, rmSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const vercelStatic = join(root, '.vercel', 'output', 'static');
const distClient = join(root, 'dist', 'client');
const dist = join(root, 'dist');

/** Copia el contenido de `from` a `dist/`, conservando lo que ya hubiera. */
function copyInto(from, label) {
  let copied = 0;
  for (const name of readdirSync(from)) {
    const src = join(from, name);
    const dest = join(dist, name);
    /* No copiar el propio `client` dentro de sí mismo. */
    if (src === distClient) continue;
    if (statSync(src).isDirectory()) cpSync(src, dest, { recursive: true });
    else cpSync(src, dest);
    copied += 1;
  }
  console.log(`[static-out] ${copied} entradas desde ${label} → dist/`);
  return copied;
}

if (!existsSync(dist)) {
  console.log('[static-out] no hay dist/: nada que hacer (build previo fallido).');
  process.exit(0);
}

/* Con adaptador: `.vercel/output/static` es la fuente autoritativa. */
if (existsSync(vercelStatic) && readdirSync(vercelStatic).length > 0) {
  copyInto(vercelStatic, '.vercel/output/static');
} else if (existsSync(distClient)) {
  /* Fallback: si el adaptador cambia de layout, `dist/client` también sirve. */
  copyInto(distClient, 'dist/client');
} else {
  console.log('[static-out] build sin adaptador: dist/ ya es plano.');
}

/* `dist/client` sobra una vez copiado: evita publicar dos copias en Pages. */
if (existsSync(distClient)) {
  rmSync(distClient, { recursive: true, force: true });
  console.log('[static-out] eliminado dist/client (ya copiado).');
}
