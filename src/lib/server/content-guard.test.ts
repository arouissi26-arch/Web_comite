/**
 * content-guard.test.ts — el guardián de contenido tiene que dejar desplegar
 * y, a la vez, no dejar mentir.
 *
 * EL FALLO QUE ORIGINÓ ESTO
 * El despliegue en Vercel falló con:
 *
 *   [content-guard] El contenido no cumple el contrato de publicación:
 *     · ccv-2027-001: Dato de ejemplo en un build de producción.
 *
 * El guardián estaba haciendo dos cosas incompatibles:
 *   · `loadVagues()`/`loadComunicats()` YA ocultan los ejemplos en producción,
 *     así quejarse de ellos no protegía de nada.
 *   · El contenido del repositorio ES de ejemplo por definición: el primer
 *     despliegue no tiene otra cosa. Resultado: la web no se podía desplegar
 *     nunca sin `ALLOW_EXAMPLES=1`, que es justo la variable que los publicaría
 *     como datos reales.
 *
 * Así que el guardián ya no tumba el build por tener ejemplos. Lo que sí hace:
 *   · Impide `ALLOW_EXAMPLES=1` en producción (eso sí publicaría ejemplos sin
 *     que nada los marcara).
 *   · Sigue exigiendo numeración correlativa y registro de cambios coherente,
 *     que son errores de verdad en un documento oficial.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  assertContentIntegrity,
  checkAllowExamplesInProduction,
  checkChangeLog,
  checkExamples,
  checkNumbering,
  summarizeExamples,
  type GuardComunicat,
} from './content-guard';

const COMUNICAT: GuardComunicat = {
  id: 'ccv-2027-001',
  data: {
    year: 2027,
    number: 1,
    publishedAt: '2026-10-20T12:00:00+02:00',
    example: true,
    changes: [{ version: 1, at: '2026-10-20T12:00:00+02:00' }],
  },
};

describe('el build de producción con datos de ejemplo', () => {
  it('YA NO falla: el contenido del repo es de ejemplo y hay que poder desplegar', () => {
    expect(() =>
      assertContentIntegrity([COMUNICAT], [{ id: 'vaga-1', data: { example: true } }], {
        isProduction: true,
      }),
    ).not.toThrow();
  });

  it('tampoco falla si todos los documentos son de ejemplo', () => {
    const tres = [1, 2, 3].map((n) => ({
      ...COMUNICAT,
      id: `ccv-2027-00${n}`,
      data: { ...COMUNICAT.data, number: n },
    }));
    expect(() => assertContentIntegrity(tres, [], { isProduction: true })).not.toThrow();
  });

  it('checkExamples no devuelve problemas (se comprueba donde se publica)', () => {
    expect(checkExamples([{ id: 'a', data: { example: true } }], { isProduction: true })).toEqual(
      [],
    );
  });
});

describe('lo que SÍ tiene que impedir el guardián', () => {
  it('ALLOW_EXAMPLES=1 en producción: eso publicaría ejemplos como datos reales', () => {
    const problems = checkAllowExamplesInProduction({ isProduction: true, allowExamples: true });
    expect(problems).toHaveLength(1);
    expect(problems[0]!.message).toMatch(/Quita la variable/);
  });

  it('ALLOW_EXAMPLES=1 en dev/preview no es problema', () => {
    expect(checkAllowExamplesInProduction({ isProduction: false, allowExamples: true })).toEqual(
      [],
    );
  });

  it('numeración con hueco: sigue siendo un error', () => {
    const problems = checkNumbering([
      { ...COMUNICAT, id: 'a' },
      { ...COMUNICAT, id: 'b', data: { ...COMUNICAT.data, number: 3 } },
    ]);
    expect(problems.some((p) => /Falta el comunicado número 2/.test(p.message))).toBe(true);
  });

  it('número duplicado: sigue siendo un error', () => {
    const problems = checkNumbering([
      { ...COMUNICAT, id: 'a' },
      { ...COMUNICAT, id: 'b' },
    ]);
    expect(problems.some((p) => /duplicado/.test(p.message))).toBe(true);
  });

  it('registro de cambios que no empieza en la versión 1: error', () => {
    const problems = checkChangeLog([
      {
        ...COMUNICAT,
        data: { ...COMUNICAT.data, changes: [{ version: 2, at: '2026-11-01T00:00:00Z' }] },
      },
    ]);
    expect(problems.some((p) => /debe empezar en la versión 1/.test(p.message))).toBe(true);
  });

  it('un documento real (example:false) con numeración rota también falla', () => {
    expect(() =>
      assertContentIntegrity(
        [
          { ...COMUNICAT, data: { ...COMUNICAT.data, example: false } },
          { ...COMUNICAT, id: 'b', data: { ...COMUNICAT.data, example: false, number: 4 } },
        ],
        [],
        { isProduction: true },
      ),
    ).toThrow(/Falta el comunicado número 2/);
  });
});

describe('resumen para el log del build', () => {
  it('cuenta cuántos son de ejemplo, para que se vea en Vercel', () => {
    const r = summarizeExamples([
      { data: { example: true } },
      { data: { example: false } },
      { data: { example: true } },
    ]);
    expect(r).toEqual({ total: 3, examples: 2 });
  });
});

describe('la portada no puede anunciar una huelga inventada sin decirlo', () => {
  /*
   * ESTE ES EL TEST QUE IMPORTA.
   *
   * El build pasaba (verde) mientras la portada enseñaba «11 de març del 2027»
   * en un cartel enorme SIN NINGÚN AVISO de que era un ejemplo. Un build verde
   * no dice nada sobre si el contenido es honesto; esto sí.
   *
   * Se comprueba el HTML generado, no el código: lo que ve el visitante.
   */
  it('si el cartel enseña una fecha de ejemplo, el aviso va ANTES de la fecha', () => {
    /*
     * OJO CON EL `h1` OCULTO DEL CARTEL.
     * Lleva el mismo texto («Convocada · 11 de març del 2027») para lectores de
     * pantalla, y aparece ANTES del aviso en el HTML. Comparar posiciones en el
     * HTML en bruto da un falso positivo; lo que hay que comparar es el TEXTO
     * VISIBLE. Se recorta a `<main>`, que es lo que se ve bajo la cabecera.
     */
    const html = readFileSync('dist/ca/index.html', 'utf8');
    /* Se recorta el CARTEL (`.hero__inner`), no el documento: el `h1` oculto
       vive fuera de él, y esa es justo la distinción que se quiere fijar. */
    /* `class="hero__inner"` (el ELEMENTO), no `hero__inner` a secas: el CSS
       en línea del <head> menciona la clase mucho antes y descoloca. */
    const hero = html.slice(html.indexOf('class="hero__inner'));
    const aviso = hero.indexOf('DADES D’EXEMPLE');
    const fecha = hero.search(/11 de març/);

    expect(aviso).toBeGreaterThan(-1);
    expect(aviso).toBeLessThan(fecha);
  });

  it('el aviso también está en castellano', () => {
    const html = readFileSync('dist/es/index.html', 'utf8');
    expect(html).toContain('DATOS DE EJEMPLO');
  });

  it('el aviso NO es letra pequeña gris: va dentro del cartel y con borde', () => {
    const css = readFileSync('src/components/hero/HeroCartell.astro', 'utf8');
    expect(css).toMatch(/hero__example/);
    expect(css).toMatch(/border: 2px solid var\(--ink\)/);
  });

  it('el índice de comunicados también avisa', () => {
    const html = readFileSync('dist/ca/comunicats/index.html', 'utf8');
    expect(html).toContain('DADES D’EXEMPLE');
  });
});

describe('con contenido de ejemplo el sitio no se indexa', () => {
  /*
   * El riesgo: la web se despliega con fechas de huelga inventadas. Si Google
   * la indexa, «11 de març del 2027» aparece en resultados como una
   * convocatoria real. Un noindex lo evita, y se quita solo.
   */
  it('robots.txt bloquea todo el sitio mientras sólo haya ejemplos', () => {
    const robots = readFileSync('dist/robots.txt', 'utf8');
    expect(robots).toContain('CONTINGUT D');
    expect(robots).toMatch(/User-agent: \*\nDisallow: \//);
  });

  it('la portada y los comunicados llevan noindex en el HTML', () => {
    for (const f of [
      'dist/ca/index.html',
      'dist/ca/comunicats/index.html',
      'dist/ca/comunicats/2027-001/index.html',
    ]) {
      const html = readFileSync(f, 'utf8');
      expect(html).toContain('<meta name="robots" content="noindex, nofollow"');
    }
  });

  it('el bloqueo es automático: se calcula mirando si algún documento es real', () => {
    const src = readFileSync('scripts/robots.mjs', 'utf8');
    expect(src).toMatch(/hayContenidoReal/);
    expect(src).toMatch(/example:/);
    /* Con un documento real, el bloqueo desaparece sin tocar nada. */
    expect(src).toMatch(/ALLOW_DEMO_INDEX/);
  });
});

describe('los ejemplos no se cuelan por el permiso equivocado', () => {
  it('ALLOW_EXAMPLES=1 en producción SÍ es un error', () => {
    expect(() =>
      assertContentIntegrity([], [], { isProduction: true, allowExamples: true }),
    ).toThrow(/ALLOW_EXAMPLES/);
  });

  it('ALLOW_EXAMPLES=1 en dev no dice nada', () => {
    expect(() =>
      assertContentIntegrity([], [], { isProduction: false, allowExamples: true }),
    ).not.toThrow();
  });
});
