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
import { join } from 'node:path';

const CONTENT = 'src/content/comunicats';
const OUT = 'public/pdf';

/** Número de fila: `cefa-2027-001` → `CEFA-2027-001`. */
function displayName(file: string): string {
  return file.replace(/\.md$/, '').toUpperCase();
}

const files = existsSync(CONTENT) ? readdirSync(CONTENT).filter((f) => f.endsWith('.md')) : [];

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

const browser = await chromium.launch();
const page = await browser.newPage();

let generated = 0;
let failed = 0;

for (const file of files) {
  const id = file.replace(/\.md$/, '');
  /* El idioma castellano del MISMO comunicado: el sitio genera /ca/ y /es/ con
     el mismo `.md` porque el frontmatter lleva los dos títulos. */
  const hasEs = /^\s+es:/m.test(readFileSync(join(CONTENT, file), 'utf8'));

  for (const lang of hasEs ? (['ca', 'es'] as const) : (['ca'] as const)) {
    const htmlPath = join('dist', lang, 'comunicats', id, 'index.html');
    if (!existsSync(htmlPath)) {
      console.error(`[pdf] falta ${htmlPath}: ¿el comunicado está publicado de verdad?`);
      failed += 1;
      continue;
    }

    /* Se sirve desde file:// con el HTML ya construido: el CSS es el mismo y
       las fuentes son las locales del bundle. */
    await page.goto(`file://${join(process.cwd(), htmlPath)}`, { waitUntil: 'load' });
    await page.emulateMedia({ media: 'print' });

    const outFile = join(OUT, `${displayName(file)}-${lang}.pdf`);
    await page.pdf({
      path: outFile,
      format: 'A4',
      printBackground: true,
      margin: { top: '18mm', right: '16mm', bottom: '18mm', left: '16mm' },
    });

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

console.log(`[pdf] ${generated} generados, ${failed} fallos.`);
if (failed > 0) process.exit(1);
