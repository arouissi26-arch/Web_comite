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
