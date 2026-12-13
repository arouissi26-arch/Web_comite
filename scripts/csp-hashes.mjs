#!/usr/bin/env node
/**
 * scripts/csp-hashes.mjs — CSP con HASHES, no con 'unsafe-inline'.
 *
 * EL DEFECTO QUE ESTO CORRIGE (auditoría del Mensaje 3)
 * `vercel.json` declaraba `script-src 'self'`, pero 29 de las 31 páginas llevan
 * `<script type="module">` INLINE (menú móvil, barra de estado y contador de
 * urgencia). Con esa CSP, el navegador bloquea esos tres scripts en producción:
 * el menú móvil y el contador dejan de funcionar, y en el mejor de los casos
 * solo se ve un error en la consola.
 *
 * POR QUÉ NO SE PONE 'unsafe-inline'
 * Porque anularía la CSP: permitiría cualquier script inline, incluido el que
 * inyecte un atacante. El hash es preciso: solo se ejecutan EXACTAMENTE los
 * scripts que estaban en el HTML compilado.
 *
 * POR QUÉ SE GENERA EN EL BUILD Y NO SE ESCRIBE A MANO
 * Los hashes dependen del contenido del bundle. Codificarlos a mano los
 * invalida en el siguiente build, y fallaría en silencio (los scripts dejan de
 * correr sin que nadie mire la consola). Aquí se recalculan y se escriben en
 * `vercel.json`; `npm run check:csp` verifica que coinciden.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const ROOT = process.cwd();
const DIST = join(ROOT, 'dist');
const VERCEL = join(ROOT, 'vercel.json');

/**
 * Cabecera base. `script-src` se completa con los hashes.
 *
 * TURNSTILE (el único tercero del sitio)
 * El widget anti-bot de Cloudflare necesita:
 *   · `script-src`  → su api.js
 *   · `frame-src`   → el iframe con el reto
 *   · `connect-src` → la comprobación del reto desde el navegador
 * Se abre SOLO a `challenges.cloudflare.com`, con ruta: no se abre «a todo
 * Cloudflare» ni a un comodín. Todo lo demás sigue cerrado a 'self'.
 */
const TURNSTILE = 'https://challenges.cloudflare.com';

/**
 * TESELAS DEL MAPA (OpenStreetMap). Solo `img-src`, solo ese host, y solo se
 * piden cuando alguien pulsa «Carrega el mapa». Sin esto el navegador bloqueaba
 * las teselas y el mapa salía en blanco aunque Leaflet cargara.
 */
const OSM_TILES = 'https://tile.openstreetmap.org';

const BASE = {
  'default-src': ["'self'"],
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:', OSM_TILES],
  'font-src': ["'self'"],
  'connect-src': ["'self'", TURNSTILE],
  'frame-src': [TURNSTILE],
  'form-action': ["'self'"],
  'frame-ancestors': ["'none'"],
  'base-uri': ["'self'"],
  'object-src': ["'none'"],
};

/** Recorre el HTML construido y recoge el hash de cada script inline. */
function collectHashes() {
  const hashes = new Set();

  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.html')) {
        const html = readFileSync(full, 'utf8');
        /* Un solo tipo de script inline en este sitio: <script type="module">. */
        for (const m of html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)) {
          if (m[1] === undefined) continue;
          const digest = createHash('sha256').update(m[1], 'utf8').digest('base64');
          hashes.add(`'sha256-${digest}'`);
        }
      }
    }
  };

  try {
    walk(DIST);
  } catch {
    /* Sin build no hay nada que proteger: se deja la CSP sin hashes y se avisa. */
    console.warn('[csp] no hay dist/: ejecuta el build antes. CSP sin hashes.');
  }

  return [...hashes].sort();
}

export function buildCsp(hashes) {
  const directives = {
    ...BASE,
    'script-src': ["'self'", TURNSTILE, ...hashes],
  };
  return Object.entries(directives)
    .map(([k, v]) => `${k} ${v.join(' ')}`)
    .join('; ');
}

/** Escribe la CSP en vercel.json preservando el resto del archivo. */
function main() {
  const hashes = collectHashes();
  const csp = buildCsp(hashes);
  const config = JSON.parse(readFileSync(VERCEL, 'utf8'));

  const global = config.headers?.find((h) => h.source === '/(.*)');
  const header = global?.headers?.find((h) => h.key === 'Content-Security-Policy');
  if (!header) {
    console.error('[csp] no encuentro la cabecera Content-Security-Policy en vercel.json.');
    process.exit(1);
  }

  const before = header.value;
  header.value = csp;
  writeFileSync(VERCEL, `${JSON.stringify(config, null, 2)}\n`, 'utf8');

  console.log(
    `[csp] ${hashes.length} hash(es) de script inline · ${before === csp ? 'sin cambios' : 'actualizado'}`,
  );
}

if (process.argv[1]?.endsWith('csp-hashes.mjs')) main();
