#!/usr/bin/env node
/**
 * check-turnstile.mjs — avisa si la clave del captcha no llega al navegador.
 *
 * ── EL FALLO QUE ESTO EVITA ────────────────────────────────────────────────
 *
 * El usuario puso `PUBLIC_TURNSTILE_SITE_KEY` en Vercel y siguió viendo el
 * error de Cloudflare. No era un error suyo: `PUBLIC_*` se resuelve al
 * CONSTRUIR el sitio, no al abrirlo. Si se añade la variable después del
 * último despliegue, el HTML ya construido no la tiene y el widget no aparece
 * hasta que se vuelve a desplegar. Y nadie avisaba de nada.
 *
 * ── QUÉ COMPRUEBA ──────────────────────────────────────────────────────────
 *
 *  1. Que `PUBLIC_TURNSTILE_SITE_KEY` esté puesta en el build.
 *  2. Que tenga la pinta de una sitekey de Cloudflare y no de una de prueba.
 *  3. Que el HTML construido la contenga de verdad (es decir, que no se quedó
 *     en la configuración sin llegar al bundle).
 *
 * No falla el build por esto: un sitio sin captcha sigue sirviendo las páginas
 * informativas. Pero lo dice en grande, porque sin captcha no hay
 * suscripciones ni contacto.
 *
 * Uso: `node scripts/check-turnstile.mjs` (tras el build).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = join(process.cwd(), 'dist');

/** Las claves públicas que Cloudflare publica para PROBAR. No valen en real. */
const CLAVES_DE_PRUEBA = new Set([
  '1x00000000000000000000AA',
  '2x00000000000000000000AB',
  '1x00000000000000000000BB',
  '2x00000000000000000000BB',
  '3x00000000000000000000FF',
]);

const siteKey = (process.env.PUBLIC_TURNSTILE_SITE_KEY ?? '').trim();
const problemas = [];
const avisos = [];

if (!siteKey) {
  problemas.push(
    'falta PUBLIC_TURNSTILE_SITE_KEY en el build. El formulario de contacto y el de ' +
      'suscripción no se podrán verificar: el widget no aparece y el servidor rechaza la petición.',
  );
} else if (CLAVES_DE_PRUEBA.has(siteKey)) {
  avisos.push(
    `la sitekey es UNA DE PRUEBA de Cloudflare (${siteKey}). Siempre pasa el reto, así que ` +
      'no protege nada. En un sitio real hay que usar la del dominio.',
  );
} else if (!siteKey.startsWith('0x')) {
  avisos.push(
    `la sitekey no empieza por «0x» (empieza por «${siteKey.slice(0, 4)}»). Las de Cloudflare ` +
      'tienen el formato 0x4AAAAAAA… Es probable que se haya copiado mal o que sea otra cosa.',
  );
}

/*
 * ¿Llegó al HTML? Se busca en los archivos construidos, que es la única prueba
 * de que el valor viajó al navegador y no se quedó en la configuración.
 */
let apareceEnElHtml = false;
if (siteKey) {
  const walk = (dir) => {
    let entradas;
    try {
      entradas = readdirSync(dir);
    } catch {
      return;
    }
    for (const nombre of entradas) {
      const ruta = join(dir, nombre);
      let info;
      try {
        info = statSync(ruta);
      } catch {
        continue;
      }
      if (info.isDirectory()) walk(ruta);
      else if (nombre.endsWith('.html')) {
        try {
          if (readFileSync(ruta, 'utf8').includes(siteKey)) apareceEnElHtml = true;
        } catch {
          /* Un HTML ilegible no cambia el veredicto. */
        }
      }
    }
  };
  walk(DIST);
  if (!apareceEnElHtml) {
    problemas.push(
      'la sitekey está en el entorno pero NO aparece en el HTML construido. Casi siempre ' +
        'significa que se añadió a Vercel DESPUÉS del último despliegue: hay que volver a ' +
        'desplegar (Redeploy) para que el build la vea.',
    );
  }
}

if (problemas.length === 0 && avisos.length === 0) {
  console.log(`[turnstile] clave presente y en el HTML: ${siteKey.slice(0, 10)}…`);
} else {
  for (const p of problemas) console.error(`[turnstile] ✗ ${p}`);
  for (const a of avisos) console.warn(`[turnstile] aviso: ${a}`);
}
