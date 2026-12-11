/**
 * comunicat-assembler.test.ts — lo que la IA NO puede escribir.
 *
 * El ensamblador es la frontera entre «un modelo propone datos» y «el servidor
 * compone un documento oficial». Estos tests fijan esa frontera: numeración
 * sin huecos, requisitos inmutables y «no consta» en vez de huecos inventados.
 */
import { describe, expect, it } from 'vitest';
import {
  assembleComunicat,
  CENTER_REQUIREMENTS,
  formatNumber,
  frozenRequirements,
  MissingRequirementsError,
  nextNumber,
  requirementsBlocked,
  type CenterRequirements,
} from './comunicat-assembler';
import type { Extraction } from './schemas';

const withRequirements: CenterRequirements = {
  sourceUrl: 'https://exemple.org/procediment',
  sourceTitle: 'Procediment del centre',
  ca: ['Presentar el justificant en 3 dies.', 'Fotocòpia al tutor.'],
  es: ['Presentar el justificante en 3 días.', 'Fotocopia al tutor.'],
};

const extraction: Extraction = {
  convenedBy: { value: 'Sindicat d’Estudiants', quote: 'convocada pel Sindicat' },
  convenedAt: { value: '2027-03-11', quote: '11 de març de 2027' },
  strikeDates: [{ value: '2027-03-11', quote: '11 de març de 2027' }],
  strikeType: { value: 'Un dia', quote: 'aturada d’un dia' },
  scope: { value: 'Secundària', quote: 'educació secundària' },
  causes: [{ value: 'Reducció de ràtios', quote: 'reducció de ràtios' }],
  objectives: [],
  demands: [],
  mobilizations: [
    {
      name: { value: 'Plaça Universitat', quote: 'plaça de la Universitat' },
      date: null,
      time: '10:00',
      address: { value: 'Pl. Universitat, 08007', quote: 'Pl. Universitat, 08007' },
    },
  ],
  source: { url: 'https://sindicat.net/a', title: 'Comunicat original' },
  lang: 'ca',
};

describe('numeración correlativa', () => {
  it('sin comunicados del año, empieza en 1', () => {
    expect(nextNumber([], 2027)).toBe(1);
  });

  it('continúa desde el máximo del año', () => {
    const existing = [
      { number: 1, year: 2027 },
      { number: 3, year: 2027 },
      { number: 2, year: 2027 },
    ];
    expect(nextNumber(existing, 2027)).toBe(4);
  });

  it('no mezcla años', () => {
    expect(nextNumber([{ number: 9, year: 2026 }], 2027)).toBe(1);
  });

  it('no reutiliza un número aunque falte el anterior (sin huecos)', () => {
    /* Si por lo que sea faltara el 2, el siguiente sigue siendo max+1: nunca
       se rellena un hueco hacia atrás. */
    expect(
      nextNumber(
        [
          { number: 1, year: 2027 },
          { number: 5, year: 2027 },
        ],
        2027,
      ),
    ).toBe(6);
  });

  it('formatea con tres dígitos', () => {
    expect(formatNumber(2027, 3)).toBe('CCV-2027-003');
    expect(formatNumber(2027, 12)).toBe('CCV-2027-012');
    expect(formatNumber(2027, 1234)).toBe('CCV-2027-1234');
  });

  it('rechaza números inválidos', () => {
    expect(() => formatNumber(2027, 0)).toThrow(RangeError);
    expect(() => formatNumber(2027, -1)).toThrow(RangeError);
  });
});

describe('bloque de requisitos del centro', () => {
  it('HOY está bloqueado: el centro no publica el procedimiento', () => {
    expect(requirementsBlocked()).toBe(true);
    expect(CENTER_REQUIREMENTS.ca).toHaveLength(0);
    expect(CENTER_REQUIREMENTS.es).toHaveLength(0);
  });

  it('es inmutable: no se puede mutar el array original', () => {
    const frozen = frozenRequirements(withRequirements);
    expect(() => {
      (frozen.ca as unknown as string[]).push('requisito inyectado por la IA');
    }).toThrow();
  });

  it('falla en vez de generar un comunicado sin requisitos', () => {
    expect(() =>
      assembleComunicat({
        extraction,
        year: 2027,
        number: 1,
        publishedAt: '2027-01-10T09:00:00+01:00',
      }),
    ).toThrow(MissingRequirementsError);
  });
});

describe('ensamblado del documento', () => {
  const assembled = assembleComunicat({
    extraction,
    year: 2027,
    number: 3,
    publishedAt: '2027-01-10T09:00:00+01:00',
    requirements: withRequirements,
  });

  it('produce el número para mostrar', () => {
    expect(assembled.displayNumber).toBe('CCV-2027-003');
  });

  it('genera CA y ES', () => {
    expect(assembled.markdownCa).toContain('Dies de vaga');
    expect(assembled.markdownEs).toContain('Días de huelga');
  });

  it('inyecta los requisitos del centro en cada idioma', () => {
    expect(assembled.markdownCa).toContain('Presentar el justificant en 3 dies.');
    expect(assembled.markdownEs).toContain('Presentar el justificante en 3 días.');
  });

  it('escribe «no consta» cuando falta evidencia, nunca un hueco', () => {
    expect(assembled.markdownCa).toContain('No consta a la font original.');
    expect(assembled.markdownEs).toContain('No consta en la fuente original.');
  });

  it('incluye la fuente enlazada', () => {
    expect(assembled.markdownCa).toContain('[Comunicat original](https://sindicat.net/a)');
  });

  it('abre el registro de cambios con la publicación inicial', () => {
    const changes = assembled.frontmatter['changes'] as Array<{ version: number; note: string }>;
    expect(changes).toHaveLength(1);
    expect(changes[0]?.version).toBe(1);
    expect(changes[0]?.note).toBe('Publicació inicial.');
  });

  it('el frontmatter cumple el esquema real de comunicats', () => {
    const fm = assembled.frontmatter;
    expect(typeof fm['number']).toBe('number');
    expect(typeof fm['year']).toBe('number');
    expect(fm['publishedAt']).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*[+-]\d{2}:\d{2}$/);
    expect(fm['title']).toMatchObject({ ca: expect.any(String), es: expect.any(String) });
    /* El contenido generado es de demostración hasta que se publique de verdad. */
    expect(fm['example']).toBe(true);
  });

  it('NO incluye campos que la IA no puede decidir', () => {
    const text = `${assembled.markdownCa}${assembled.markdownEs}`;
    /* Ni identidades de miembros ni aprobación editorial. */
    expect(text).not.toMatch(/aprovat per|aprobado por/i);
  });

  it('el mismo input produce exactamente el mismo output (determinista)', () => {
    const again = assembleComunicat({
      extraction,
      year: 2027,
      number: 3,
      publishedAt: '2027-01-10T09:00:00+01:00',
      requirements: withRequirements,
    });
    expect(again.markdownCa).toBe(assembled.markdownCa);
    expect(again.markdownEs).toBe(assembled.markdownEs);
  });
});
