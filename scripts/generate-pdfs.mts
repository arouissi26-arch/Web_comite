/**
 * scripts/generate-pdfs.mts — PDF de cada comunicado, en CA y en ES.
 *
 * POR QUÉ SE GENERA EN EL SERVIDOR Y NO EN EL NAVEGADOR
 * El PDF tiene que ser el MISMO para todo el mundo. Si se generara en el
 * cliente, dependería del navegador, de las fuentes instaladas y de si la
 * persona ha bloqueado algo. Aquí se usa Chromium con `media print`, que es
 * exactamente el CSS que ya existe para imprimir: no se duplica el diseño.
 *
 * A4 y `media print`: el CSS de impresión del proyecto ya está pensado para A4,
 * así que el PDF hereda el diseño en vez de tener uno propio que se desvía.
 */
import { chromium } from 'playwright';
import { mkdirSync, readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { createServer, type Server } from 'node:http';

const CONTENT = 'src/content/comunicats';
const OUT = 'public/pdf';

/** Número de fila: `cefa-2027-001` → `CEFA-2027-001`. */
function displayName(file: string): string {
  return file.replace(/\.md$/, '').toUpperCase();
}

/* Los de ejemplo no se publican en producción: no tienen página ni PDF. */
const files = existsSync(CONTENT)
  ? readdirSync(CONTENT).filter(
      (f) =>
        f.endsWith('.md') && !/^example:\s*true\s*$/m.test(readFileSync(join(CONTENT, f), 'utf8')),
    )
  : [];

if (files.length === 0) {
  console.log('[pdf] no hay comunicados. Nada que generar.');
  process.exit(0);
}

mkdirSync(OUT, { recursive: true });

/* El sitio tiene que estar construido para que el HTML exista. */
if (!existsSync('dist')) {
  console.error('[pdf] falta dist/. Ejecuta el build antes.');
  process.exit(1);
}

/*
 * ═══════════════════════════════════════════════════════════════════════════
 * SE SIRVE POR HTTP, NO CON `file://`. Y NO ES UN CAPRICHO.
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Antes se abría `file://…/index.html`. Chrome bloquea las fuentes locales en
 * `file://` (ERR_FAILED): el documento se generaba con las fuentes de RESERVA
 * —más estrechas y con otro peso— y no con Archivo y Newsreader. Nadie lo veía
 * porque el PDF «parecía» bien.
 *
 * Medido: por HTTP la fuente variable carga y el cuerpo sale a 11,5 pt; por
 * `file://` cae a la de reserva. Un PDF es, entre otras cosas, una prueba de
 * tipografía: si las fuentes no son las del diseño, no es el documento.
 *
 * El servidor es mínimo a propósito: lee de `.vercel/output/static` (o `dist`),
 * sirve tipos correctos y no escucha fuera de loopback.
 */
/**
 * PDF → PNG a 300 ppp con metadatos A4.
 *
 * POR QUÉ NO CON CHROMIUM
 * Chromium puede hacer la captura, pero la saca a 96 ppp escalados (una foto
 * de pantalla), sin densidad ni tamaño de página. Para imprenta hace falta
 * 300 ppp y que el archivo DIGA que mide A4. Eso lo da rasterizar el PDF.
 *
 * Se usa pdftoppm (poppler) si está, o Python con pymupdf/Pillow como respaldo.
 * En la máquina del CI hay poppler; aquí, Python.
 */
async function rasterizar(pdf: string, png: string): Promise<void> {
  const { execFileSync } = await import('node:child_process');
  try {
    /* poppler: -r 300 = 300 ppp; -png; -singlefile (un solo archivo). */
    execFileSync('pdftoppm', ['-png', '-r', '300', '-singlefile', pdf, png.replace(/\.png$/, '')], {
      stdio: 'ignore',
    });
    return;
  } catch {
    /* Sin poppler: Python con pymupdf + Pillow. */
  }
  execFileSync(
    'python3',
    [
      '-c',
      `
import sys, pymupdf
from PIL import Image
pdf, png = sys.argv[1], sys.argv[2]
doc = pymupdf.open(pdf)
page = doc[0]
pix = page.get_pixmap(dpi=300)
img = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
img.save(png, dpi=(300, 300))
`,
      pdf,
      png,
    ],
    { stdio: 'ignore' },
  );
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json',
  '.xml': 'application/xml',
};

const ROOT = existsSync('.vercel/output/static') ? '.vercel/output/static' : 'dist';

let servidor: Server | undefined;
const puerto = await new Promise<number>((resolve, reject) => {
  servidor = createServer((req, res) => {
    /* Solo se sirve lo que hay dentro de ROOT: nada de `../`. */
    const bruta = (req.url ?? '/').split('?')[0] ?? '/';
    const ruta = normalize(decodeURIComponent(bruta)).replace(/^([/\\.]+)/, '');
    const archivo = join(ROOT, ruta.endsWith('/') ? `${ruta}index.html` : ruta);
    if (!archivo.startsWith(normalize(ROOT))) {
      res.writeHead(403).end('fuera del sitio');
      return;
    }
    try {
      const datos = readFileSync(archivo);
      res.writeHead(200, { 'content-type': MIME[extname(archivo)] ?? 'application/octet-stream' });
      res.end(datos);
    } catch {
      res.writeHead(404).end('no encontrado');
    }
  });
  servidor.once('error', reject);
  servidor.listen(0, '127.0.0.1', () => {
    const dir = servidor!.address();
    resolve(typeof dir === 'object' && dir ? dir.port : 0);
  });
});

const browser = await chromium.launch(
  process.env['CHROMIUM_PATH'] ? { executablePath: process.env['CHROMIUM_PATH'] } : {},
);
const page = await browser.newPage();

let generated = 0;
let failed = 0;

for (const file of files) {
  const id = file.replace(/\.md$/, '');
  /* El idioma castellano del MISMO comunicado: el sitio genera /ca/ y /es/ con
     el mismo `.md` porque el frontmatter lleva los dos títulos. */
  const hasEs = /^\s+es:/m.test(readFileSync(join(CONTENT, file), 'utf8'));

  /*
   * LA URL NO ES EL NOMBRE DEL ARCHIVO.
   *
   * El archivo se llama `ccv-2027-001.md` (prefijo CCV, el código interno) y
   * la página vive en `/ca/comunicats/2027-001/` (año-número, que es la
   * referencia oficial). Con el nombre del archivo, el script buscaba
   * `…/ccv-2027-001/index.html`, no lo encontraba y NO GENERABA NINGÚN PDF:
   * «0 generados, 6 fallos».
   */
  const año = Number(id.split('-')[1]);
  const numero = String(Number(id.split('-')[2])).padStart(3, '0');
  const rutaDoc = `${año}-${numero}`;

  for (const lang of hasEs ? (['ca', 'es'] as const) : (['ca'] as const)) {
    /* En castellano la ruta es /es/comunicados/, no /es/comunicats/. */
    const seccion = lang === 'ca' ? 'comunicats' : 'comunicados';
    const rel = `${lang}/${seccion}/${rutaDoc}/`;
    const htmlPath = join(ROOT, rel, 'index.html');
    if (!existsSync(htmlPath)) {
      console.error(`[pdf] falta ${htmlPath}: ¿el comunicado está publicado de verdad?`);
      failed += 1;
      continue;
    }

    /* Por HTTP y en loopback: así cargan las fuentes del bundle (con
       `file://` Chrome las bloquea y el PDF sale con las de reserva). */
    await page.goto(`http://127.0.0.1:${puerto}/${rel}`, { waitUntil: 'load' });
    await page.emulateMedia({ media: 'print' });

    const outFile = join(OUT, `${displayName(file)}-${lang}.pdf`);
    /*
     * SIN MÁRGENES AQUÍ: LOS PONE EL CSS, Y SOLO UNA VEZ.
     *
     * Antes se pasaban márgenes a `page.pdf()` (18/16 mm) y el CSS de la ficha
     * declaraba además su `@page` (22/18 mm). Chromium no los suma, pero la
     * caja de página y el margen del componente no coincidían con lo que se ve
     * en pantalla y con estilos de papel: el PDF salía con otra retícula que
     * la vista previa, y nadie se enteraba porque nadie los comparaba.
     *
     * Ahora la medida vive en UN sitio: el `@page` de la hoja de impresión
     * (16 mm arriba, 18 mm a los lados, 20 mm abajo, con el inferior mayor
     * porque ahí va el pie con la URL). Aquí se deja en cero para no
     * duplicarla.
     */
    /*
     * PIE AL BORDE INFERIOR DE LA HOJA, NO DETRÁS DEL TEXTO.
     *
     * Un pie a media página no es un pie. Chromium lo pinta en el margen
     * inferior de la página con `footerTemplate`, así que aparece siempre en el
     * mismo sitio, alineado con los márgenes del texto (18 mm), y con el número
     * de página. El CSS del componente oculta su propio pie para no duplicarlo.
     *
     * La URL se lee del propio documento (`data-doc-url`), no se reconstruye
     * aquí: si cambia el formato de las rutas, el pie sigue diciendo la verdad.
     */
    /*
     * MARCA DE «ESTO LO GENERA EL SCRIPT».
     *
     * El componente tiene DOS pies posibles y solo debe salir uno:
     *   · el de CSS, para cuando alguien imprime con Ctrl+P;
     *   · el `footerTemplate` de abajo, al borde de la hoja.
     * Con los márgenes de página puestos, Chrome ya respeta el margen y los dos
     * pies acababan dentro del PDF: la URL salía dos veces (medido). El
     * componente oculta el suyo en cuanto ve este atributo.
     */
    await page.evaluate(() => document.documentElement.setAttribute('data-pdf-generator', ''));

    const url = await page.evaluate(
      () => document.querySelector('[data-doc-url]')?.textContent?.trim() ?? '',
    );
    /*
     * LA REFERENCIA DEL PIE ES LA MISMA QUE LA DE LA CABECERA.
     *
     * El archivo se llama `ccv-2027-003.md` (prefijo interno) y la referencia
     * oficial es `CEFA-2027-003`. El pie decía «CCV-2027-003» y la cabecera
     * «CEFA-2027-003»: dos nombres para el mismo documento en la misma hoja.
     * Se lee de la cabecera impresa del propio documento.
     */
    const ref = await page.evaluate(
      () => document.querySelector('.doc__print-head span:last-child')?.textContent?.trim() ?? '',
    );
    const pie = `
      <div style="width:100%; padding:0 18mm; font-family:'Helvetica Neue',Arial,sans-serif; font-size:8pt; color:#000;">
        <div style="border-top:0.5pt solid #000; padding-top:2.5mm; display:flex; justify-content:space-between;">
          <span>${url}</span>
          <span>${ref}</span>
        </div>
      </div>`;

    await page.pdf({
      path: outFile,
      format: 'A4',
      printBackground: true,
      /* Margen inferior de 20 mm: el pie vive ahí, no encima del contenido. */
      margin: { top: '16mm', right: '18mm', bottom: '20mm', left: '18mm' },
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate: pie,
      /*
       * `scale: 1` ES OBLIGATORIO, Y NO ES UN DETALLE.
       *
       * Sin él, Chromium reduce la página para que quepa en el ancho del papel:
       * medido con el PDF abierto, el cuerpo (declarado a 11,5 pt) salía a
       * 9,6 pt y los pies a 6,9 pt. Un PDF «A4» que no respeta el tamaño de
       * letra del diseño no es A4 de verdad: es una miniatura centrada.
       *
       * El ancho del contenido (174 mm) ya cabe en los 210 mm de A4 menos sus
       * márgenes, así que no hay nada que encoger. Con `scale: 1`, lo que se
       * mide en pantalla es lo que sale en papel.
       */
      scale: 1,
    });

    /*
     * ── PNG A4, EN 300 ppp ────────────────────────────────────────────────
     *
     * Un PNG «de pantalla» (1440 px de ancho) no sirve para imprimir: a A4 son
     * 174 ppp, y en papel se ve blando. Aquí se rasteriza a 300 ppp
     * (2480 × 3508 px), que es la resolución de imprenta, y se le escriben los
     * metadatos de densidad (pHYs, 11811 ppp/metro) para que quien lo abra en
     * un editor o en una impresora sepa que mide 210 × 297 mm y no lo escale.
     *
     * Se hace con el PDF ya generado: una sola fuente de verdad (el PDF) y el
     * PNG sale idéntico, no una segunda maquetación que puede desviarse.
     */
    const pngFile = outFile.replace(/\.pdf$/, '.png');
    await rasterizar(outFile, pngFile);

    const size = readFileSync(outFile).length;
    if (size < 1000) {
      console.error(`[pdf] ${outFile} es sospechosamente pequeño (${size} bytes).`);
      failed += 1;
      continue;
    }

    console.log(`[pdf] ${outFile} (${(size / 1024).toFixed(0)} KB)`);
    generated += 1;
  }
}

await browser.close();
servidor?.close();

console.log(`[pdf] ${generated} generados, ${failed} fallos.`);
if (failed > 0) process.exit(1);
