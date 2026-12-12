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
 * Si no hay build, se avisa y se sale con 0: este script se llama al final de
 * `npm run verify`, donde el build ya existe. Ejecutarlo suelto sin build no
 * debe romper nada.
 */
if (!hay('dist/ca/index.html')) {
  console.log('[demo] no hay build todavía · se omite (se ejecuta tras `npm run build`)');
  process.exit(0);
}

/* ── 1. La portada avisa de que el cartel es de ejemplo ───────────────────── */
{
  const html = leer('dist/ca/index.html');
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
  const html = leer('dist/es/index.html');
  if (!html.includes('DATOS DE EJEMPLO')) {
    errores.push('La portada en castellano no avisa de datos de ejemplo.');
  }
}

/* ── 3. Los índices también avisan ───────────────────────────────────────── */
for (const f of ['dist/ca/comunicats/index.html', 'dist/ca/calendari/index.html']) {
  if (hay(f) && !leer(f).includes('DADES D’EXEMPLE')) {
    errores.push(`${f} muestra contenido de ejemplo sin aviso.`);
  }
}

/* Se decide una vez: el bloque de abajo y el resumen final lo necesitan. */
const robots = hay('dist/robots.txt') ? leer('dist/robots.txt') : '';
const soloEjemplos = robots.includes('CONTINGUT D');

/* ── 4. Con contenido inventado, nada se indexa ──────────────────────────── */
{
  if (soloEjemplos) {
    if (!/User-agent: \*\nDisallow: \//.test(robots)) {
      errores.push('robots.txt anuncia «sólo ejemplos» pero no bloquea la indexación.');
    }
    for (const f of [
      'dist/ca/index.html',
      'dist/ca/comunicats/index.html',
      'dist/ca/comunicats/2027-001/index.html',
    ]) {
      if (hay(f) && !leer(f).includes('name="robots" content="noindex, nofollow"')) {
        errores.push(`${f} se puede indexar aunque su contenido sea de ejemplo.`);
      }
    }
  } else if (robots.includes('Disallow: /\n') && !robots.includes('_sistema')) {
    avisos.push('robots.txt bloquea todo el sitio pero no parece modo demostración.');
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
  `[demo] ${soloEjemplos ? 'contenido de ejemplo señalizado y no indexable' : 'contenido real: indexable'}`,
);
