/**
 * scripts/check-demo.mjs — comprueba el HTML GENERADO, después del build.
 *
 * POR QUÉ NO ES UN TEST DE VITEST
 * La primera versión de esto vivía en `content-guard.test.ts` y leía
 * `dist/ca/index.html`. Funcionaba en local (siempre hay un build de antes) y
 * fallaba en CI, donde `npm test` corre ANTES de `npm run build` y `dist/` no
 * existe. Un test que depende de un artefacto no es un test: es una
 * comprobación de despliegue.
 *
 * Lo que se comprueba aquí NO se puede ver en el código fuente:
 *   · Que el aviso de ejemplo esté en el HTML que se sirve.
 *   · Que vaya ANTES de la fecha en el cartel (el orden importa: si sale
 *     después, el visitante ya ha leído «11 de març del 2027» como un dato).
 *   · Que las páginas con contenido inventado lleven `noindex`.
 *
 * El CSS y la lógica pura se siguen probando en vitest, sin `dist/`.
 */
import { existsSync, readFileSync } from 'node:fs';

const errores = [];
const avisos = [];

const hay = (f) => existsSync(f);
const leer = (f) => readFileSync(f, 'utf8');

/*
 * DÓNDE ESTÁ EL BUILD, Y POR QUÉ ESTO NO ES UN DETALLE.
 *
 * `astro build` a secas escribe en `dist/`. Pero con el adaptador de Vercel,
 * `dist/` acaba conteniendo SOLO una carpeta `client/` y el sitio real queda en
 * `.vercel/output/static/`. Este script buscaba `dist/ca/index.html`, no lo
 * encontraba nunca y se iba con un «no hay build todavía · se omite».
 *
 * Consecuencia: el CI decía «señalización del contenido de ejemplo: ok» sin
 * haber mirado nada. La web podía publicarse con datos de ejemplo y sin aviso
 * y la comprobación no lo habría visto.
 *
 * Ahora se busca la raíz que de verdad se sirve, y si no hay ninguna, el script
 * FALLA. Un guardián que se salta a sí mismo no es un guardián.
 */
const RAIZ = ['.vercel/output/static', 'dist'].map((d) => d).find((d) => hay(`${d}/ca/index.html`));

if (!RAIZ) {
  console.error(
    '[demo] ✗ no encuentro el build: ni .vercel/output/static/ca/index.html ni dist/ca/index.html.\n' +
      '       Este script comprueba que el contenido de ejemplo va señalizado; sin build no puede.\n' +
      '       Ejecuta `npm run build` antes (es lo que hace el CI).',
  );
  process.exit(1);
}
console.log(`[demo] raíz del build: ${RAIZ}`);

/*
 * DOS MODOS, y el script decide cuál mira el HTML, no una variable.
 *   · Web VACÍA (producción normal): no puede haber NI RASTRO de los ejemplos.
 *   · Demo (`DEMO_CONTENT=1`): los ejemplos van señalizados y no indexables.
 */
const portada = leer(`${RAIZ}/ca/index.html`);
const modoDemo = portada.includes('DADES D’EXEMPLE');
const robots = hay(`${RAIZ}/robots.txt`) ? leer(`${RAIZ}/robots.txt`) : '';
const soloEjemplos = robots.includes('CONTINGUT D');

if (!modoDemo) {
  const rastros = [
    ['2027-03-11', 'la fecha de la convocatoria de ejemplo'],
    ['11 de març del 2027', 'la fecha de ejemplo escrita'],
    ['CEFA-2027-00', 'un comunicado de ejemplo'],
  ];
  const paginas = [
    `${RAIZ}/ca/index.html`,
    `${RAIZ}/es/index.html`,
    `${RAIZ}/ca/calendari/index.html`,
    `${RAIZ}/ca/comunicats/index.html`,
  ];
  for (const f of paginas) {
    if (!hay(f)) continue;
    const html = leer(f);
    for (const [rastro, que] of rastros) {
      if (html.includes(rastro)) errores.push(`${f} contiene ${que} («${rastro}») sin ser demo.`);
    }
  }
  /* Web real sin ejemplos: tiene que poder indexarse (salvo BLOCK_INDEXING=1). */
  if (process.env.BLOCK_INDEXING !== '1') {
    if (soloEjemplos || /^Disallow:\s*\/\s*$/m.test(robots)) {
      errores.push('robots.txt bloquea todo el sitio, pero la web es real y debería indexarse.');
    }
    if (!/<link rel="canonical"/.test(portada) || /name="robots" content="noindex/.test(portada)) {
      errores.push('La portada no es indexable (canonical ausente o noindex).');
    }
    if (!hay(`${RAIZ}/sitemap.xml`)) errores.push('Falta sitemap.xml.');
  }
  if (!portada.includes('hero--none')) {
    errores.push('Sin contenido real, la portada debería estar en el estado «sin convocatoria».');
  }
  /* El chat responde con lo que hay en su índice: tampoco puede tener ejemplos. */
  if (hay('src/data/chat-index.json')) {
    const indice = leer('src/data/chat-index.json');
    if (/"sourceId":\s*"(comunicats\/ccv-2027-00|vagues\/\d{4}-\d{2}-\d{2}-exemple)/.test(indice)) {
      errores.push('El índice del chat contiene una convocatoria o comunicado de ejemplo.');
    }
  }
} else {
  /* ── 1. La portada avisa de que el cartel es de ejemplo ───────────────────── */
  {
    const html = leer(`${RAIZ}/ca/index.html`);
    const hero = html.slice(html.indexOf('class="hero__inner'));

    if (!hero.includes('DADES D’EXEMPLE')) {
      errores.push('La portada no muestra el aviso de ejemplo dentro del cartel.');
    } else {
      const aviso = hero.indexOf('DADES D’EXEMPLE');
      /* Primera fecha del cartel visible. */
      const fecha = hero.search(/\d{1,2} de \w+ del \d{4}/);
      if (fecha !== -1 && aviso > fecha) {
        errores.push('El aviso de ejemplo sale DESPUÉS de la fecha en el cartel.');
      }
    }
  }

  /* ── 2. El equivalente en castellano ─────────────────────────────────────── */
  {
    const html = leer(`${RAIZ}/es/index.html`);
    if (!html.includes('DATOS DE EJEMPLO')) {
      errores.push('La portada en castellano no avisa de datos de ejemplo.');
    }
  }

  /* ── 3. Los índices también avisan ───────────────────────────────────────── */
  for (const f of [`${RAIZ}/ca/comunicats/index.html`, `${RAIZ}/ca/calendari/index.html`]) {
    if (hay(f) && !leer(f).includes('DADES D’EXEMPLE')) {
      errores.push(`${f} muestra contenido de ejemplo sin aviso.`);
    }
  }

  /* Se decide una vez: el bloque de abajo y el resumen final lo necesitan. */

  /* ── 4. Con contenido inventado, nada se indexa ──────────────────────────── */
  {
    if (soloEjemplos) {
      if (!/User-agent: \*\nDisallow: \//.test(robots)) {
        errores.push('robots.txt anuncia «sólo ejemplos» pero no bloquea la indexación.');
      }
      for (const f of [
        `${RAIZ}/ca/index.html`,
        `${RAIZ}/ca/comunicats/index.html`,
        `${RAIZ}/ca/comunicats/2027-001/index.html`,
      ]) {
        if (hay(f) && !leer(f).includes('name="robots" content="noindex, nofollow"')) {
          errores.push(`${f} se puede indexar aunque su contenido sea de ejemplo.`);
        }
      }
    } else if (robots.includes('Disallow: /\n') && !robots.includes('_sistema')) {
      avisos.push('robots.txt bloquea todo el sitio pero no parece modo demostración.');
    }
  }
}

/* ── Resultado ───────────────────────────────────────────────────────────── */
for (const a of avisos) console.log(`[demo] aviso: ${a}`);

if (errores.length > 0) {
  console.error('\n[demo] El contenido de ejemplo no está señalizado como debe:\n');
  for (const e of errores) console.error(`  · ${e}`);
  console.error(
    '\nEs peligroso: la web anuncia fechas de huelga inventadas. Si el aviso o el\n' +
      'noindex desaparecen, alguien puede creer que la convocatoria es real.\n',
  );
  process.exit(1);
}

console.log(
  modoDemo
    ? '[demo] contenido de ejemplo señalizado y no indexable'
    : soloEjemplos
      ? '[demo] indexación bloqueada a propósito (BLOCK_INDEXING)'
      : '[demo] web real sin ejemplos: indexable',
);
