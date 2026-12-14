import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { buildIndex } from '../../../scripts/build-chat-index.mts';
import { selectContext } from './chat-context';

/*
 * La «guia» son fichas generales que amplían lo que el asistente puede
 * responder (justificar faltas, qué es la CEFA, cómo funciona la web…).
 * Se comprueba que se indexan en los dos idiomas y que las preguntas reales
 * que antes acababan en «no consta» ahora encuentran su ficha.
 */
describe('guia del asistente', () => {
  const index = buildIndex();
  const fichas = readdirSync('src/content/guia').filter(
    (n) => n.endsWith('.md') && n !== 'README.md',
  );

  it('cada ficha está en catalán y en castellano', () => {
    for (const f of fichas) {
      const id = `guia/${f.replace(/\.md$/, '')}`;
      for (const lang of ['ca', 'es']) {
        expect(
          index.some((e) => e.sourceId === id && e.lang === lang),
          `${id} ${lang}`,
        ).toBe(true);
      }
    }
  });

  it('ninguna ficha se presenta como norma de un centro concreto', () => {
    for (const e of index.filter((x) => x.kind === 'guia')) {
      expect(e.text).not.toMatch(/el nostre centre|nuestro centro exige|la FEDAC exigeix/i);
    }
  });

  const casos: [string, 'ca' | 'es', string][] = [
    [
      'Què he de fer si el centre no m’accepta la justificació?',
      'ca',
      'guia/justificacio-no-acceptada',
    ],
    ['com em subscric als avisos?', 'ca', 'guia/subscripcio-avisos'],
    ['necessito autorització dels pares?', 'ca', 'guia/autoritzacio-families'],
    ['¿sois un sindicato?', 'es', 'guia/que-es-la-cefa'],
  ];
  for (const [q, lang, id] of casos) {
    it(`«${q}» encuentra ${id}`, () => {
      expect(selectContext(q, index, lang)).toContain(`[${id}]`);
    });
  }
});
