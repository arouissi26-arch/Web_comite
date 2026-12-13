/**
 * Sirve el build de Vercel en local, para revisar el sitio COMO EN PRODUCCIÓN.
 *
 * Por qué no vale `astro preview`: con el adaptador de Vercel no arranca. Y por
 * qué no vale `astro dev`: el proyecto ya ha tenido tres fallos que solo
 * existen en el build (el 403 de origen del panel, el CSS duplicado, el
 * preload que retrasaba la pintura). Revisar en `dev` es revisar otro sitio.
 *
 * Uso:
 *   node .claude/servir-produccion.mjs
 *   → http://localhost:4400
 *
 * Con base de datos de pruebas:
 *   node scripts/turso-falso.mjs          # en otra terminal, puerto 9201 (TLS)
 *   TURSO_DATABASE_URL=https://127.0.0.1:9201 TURSO_AUTH_TOKEN=local \
 *   SITE_URL=http://localhost:4400 PUBLIC_SITE_URL=http://localhost:4400 \
 *   SESSION_HMAC_SECRET=secreto-de-prueba-largo-123456 \
 *   TOKEN_HMAC_SECRET=secreto-de-prueba-largo-123456 \
 *   RATE_LIMIT_PEPPER=pepper-de-prueba-largo-123456 \
 *   NODE_TLS_REJECT_UNAUTHORIZED=0 node .claude/servir-produccion.mjs
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * Las rutas se calculan desde la RAÍZ DEL PROYECTO, no desde donde se ejecute
 * el script: si se lanza desde otra carpeta, con rutas relativas no encuentra
 * el build y el error despista.
 */
const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const PUERTO = Number(process.env['PUERTO'] ?? 4400);
const RAIZ_ESTATICOS = join(RAIZ, '.vercel/output/static');
const FALLBACK_ESTATICOS = join(RAIZ, 'dist');
const ENTRADA = join(RAIZ, '.vercel/output/_functions/entry.mjs');

if (!existsSync(ENTRADA)) {
  console.error(`No existe ${ENTRADA}. Ejecuta antes: npm run build`);
  process.exit(1);
}

const { default: handler } = await import(ENTRADA);

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};

/**
 * Busca un fichero estático. Prueba el directorio real del build de Vercel y,
 * si no está, `dist/`. Sin esto las fuentes y los CSS dan 404 y se pierden
 * horas persiguiendo un fallo que no existe.
 */
function buscarEstatico(ruta) {
  const limpia = normalize(decodeURIComponent(ruta))
    .replace(/^(\.\.[/\\])+/, '')
    .replace(/^\/+/, '');
  if (limpia.includes('..')) return null;
  /*
   * Un directorio se sirve con su `index.html`; sin esto `/ca/` da 404 aunque
   * `ca/index.html` exista, y se pierden horas persiguiendo un fallo que no es
   * del sitio. Es justo lo que hace el sistema de ficheros de Vercel.
   */
  for (const base of [RAIZ_ESTATICOS, FALLBACK_ESTATICOS]) {
    const completo = join(base, limpia);
    if (existsSync(completo)) {
      const st = statSync(completo);
      if (st.isFile()) return completo;
      if (st.isDirectory()) {
        const indice = join(completo, 'index.html');
        if (existsSync(indice)) return indice;
      }
    }
  }
  return null;
}

const servidor = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PUERTO}`);

  /* Estáticos primero: es lo que hace el sistema de ficheros de Vercel. */
  if (req.method === 'GET' || req.method === 'HEAD') {
    const fichero = buscarEstatico(url.pathname);
    if (fichero) {
      res.setHeader('content-type', TIPOS[extname(fichero)] ?? 'application/octet-stream');
      if (url.pathname.startsWith('/_astro/')) {
        res.setHeader('cache-control', 'public, max-age=31536000, immutable');
      }
      createReadStream(fichero).pipe(res);
      return;
    }
  }

  /* Todo lo demás, a la función: ahí viven /api/* y las páginas SSR. */
  const cabeceras = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v) cabeceras.set(k, Array.isArray(v) ? v.join(',') : v);
  }

  let cuerpo;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const trozos = [];
    for await (const t of req) trozos.push(t);
    cuerpo = Buffer.concat(trozos);
  }

  try {
    const respuesta = await handler.fetch(
      new Request(url, { method: req.method, headers: cabeceras, body: cuerpo }),
      { waitUntil() {}, passThroughOnException() {} },
    );

    res.statusCode = respuesta.status;

    /*
     * ═══════════════════════════════════════════════════════════════════════
     * CADA `Set-Cookie` EN SU PROPIA CABECERA
     * ═══════════════════════════════════════════════════════════════════════
     * `Headers.forEach` FUSIONA las `Set-Cookie` en una sola, separadas por
     * coma, y el navegador se queda solo con la primera. Con el login del panel
     * eso borraba `ccv_admin` (la sesión) y dejaba `admin_csrf`: el panel
     * parecía abierto un instante y volvía al formulario, sin ningún error.
     *
     * Ya pasó una vez. `getSetCookie()` devuelve el array y `setHeader` acepta
     * un array, que Node escribe como varias cabeceras.
     */
    for (const [k, v] of respuesta.headers.entries()) {
      if (k.toLowerCase() === 'set-cookie') continue;
      res.setHeader(k, v);
    }
    const galletas = respuesta.headers.getSetCookie?.() ?? [];
    if (galletas.length) res.setHeader('set-cookie', galletas);

    res.end(Buffer.from(await respuesta.arrayBuffer()));
  } catch (error) {
    res.statusCode = 500;
    res.setHeader('content-type', 'text/plain; charset=utf-8');
    res.end(`Error del servidor de pruebas:\n${error instanceof Error ? error.stack : error}`);
  }
});

servidor.listen(PUERTO, '0.0.0.0', () => {
  console.log(`Producción en http://localhost:${PUERTO}`);
  console.log(`  estáticos: ${RAIZ_ESTATICOS} (o ${FALLBACK_ESTATICOS})`);
  console.log('  el panel:  /ca/admin/');
});
