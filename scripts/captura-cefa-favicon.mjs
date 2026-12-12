import { chromium } from 'playwright';

const b = await chromium.launch({
  executablePath: '/tmp/chromium122',
  env: { ...process.env, LD_LIBRARY_PATH: '/tmp/lib122/lib' },
});
const p = await b.newPage({ viewport: { width: 300, height: 300 } });

// Navegar de verdad: así el favicon se carga con el origen correcto.
await p.goto('http://localhost:4321/ca/', { waitUntil: 'networkidle' });

// ¿El navegador puede descargar el SVG? Si falla, la captura mentiría.
const resp = await p.request.get('http://localhost:4321/favicon.svg');
console.log('favicon.svg →', resp.status(), resp.headers()['content-type']);

// El fondo sale de tokens.css: --paper-sunk. Un color suelto aquí sería
// exactamente el tipo de deriva que el guardián de diseño prohíbe.
/* El token se lee de tokens.css; si faltara, la captura se salta en vez de
   inventarse un color. */
const fondo = await p.evaluate(() =>
  getComputedStyle(document.documentElement).getPropertyValue('--paper-sunk').trim(),
);
if (!fondo) throw new Error('--paper-sunk no está definido en tokens.css');
await p.setContent(
  `<body style="margin:0;background:${fondo};display:grid;place-items:center;height:300px">
     <img src="http://localhost:4321/favicon.svg" width="180" height="180" alt="">
   </body>`,
);
await p.waitForTimeout(500);
const cargada = await p.evaluate(() => {
  const img = document.querySelector('img');
  return { ancho: img.naturalWidth, alto: img.naturalHeight };
});
console.log('imagen decodificada:', JSON.stringify(cargada));
await p.screenshot({ path: 'capturas/22-cefa-favicon.png' });
console.log(cargada.ancho > 0 ? 'OK: el favicon se pinta' : 'MAL: no carga');
await b.close();
