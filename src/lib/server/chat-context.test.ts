/**
 * chat-context.test.ts — que el contexto que ve el modelo sea el correcto.
 *
 * Dos fallos posibles, los dos silenciosos:
 *   · Mandar todo → el modelo mezcla comunicados y responde con el número
 *     equivocado con total confianza.
 *   · Mandar nada sin darse cuenta → todo el mundo recibe «no consta».
 */
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import {
  MAX_ENTRIES,
  MIN_SCORE,
  normalize,
  scoreEntries,
  selectContext,
  tokenize,
} from './chat-context';
import { buildIndex } from '../../../scripts/build-chat-index.mts';

const ENTRIES = [
  {
    sourceId: 'vagues/2027-03-11-exemple',
    kind: 'vaga',
    lang: 'ca',
    title: 'Aturada 2027-03-11',
    text: 'Aturada convocada per al 11 de març. Punt de concentració a la plaça del centre a les 8:00.',
  },
  {
    sourceId: 'comunicats/ccv-2027-001',
    kind: 'comunicat',
    lang: 'ca',
    title: 'CEFA-2027-001 · Primera nota',
    text: 'La comissió ha tingut coneixement d una aturada anunciada per a l 11 de març del 2027.',
  },
  {
    sourceId: 'vagues/2027-03-11-exemple',
    kind: 'vaga',
    lang: 'es',
    title: 'Paro 2027-03-11',
    text: 'Paro convocado para el 11 de marzo. Punto de concentración en la plaza del centro.',
  },
];

describe('normalización', () => {
  it('quita acentos, mayúsculas y signos', () => {
    expect(normalize('Quin ÉS el PUNT?')).toBe('quin es el punt');
  });

  it('descarta palabras vacías y cortas', () => {
    const tokens = tokenize('Quin és el punt de la concentració');
    expect(tokens).toContain('punt');
    expect(tokens).toContain('concentracio');
    expect(tokens).not.toContain('el');
    expect(tokens).not.toContain('de');
  });
});

describe('selección por idioma', () => {
  it('solo devuelve entradas del idioma de la pregunta', () => {
    const ca = selectContext('punt de concentració', ENTRIES, 'ca');
    expect(ca).toContain('plaça');
    expect(ca).not.toContain('plaza');
  });

  it('en castellano usa la entrada castellana', () => {
    const es = selectContext('punto de concentración', ENTRIES, 'es');
    expect(es).toContain('plaza');
  });
});

describe('puntuación', () => {
  it('el título vale más que el cuerpo', () => {
    const scored = scoreEntries('concentració', ENTRIES, 'ca');
    expect(scored.length).toBeGreaterThan(0);
    expect(scored[0]?.sourceId).toBe('vagues/2027-03-11-exemple');
  });

  it('sin solape no hay contexto', () => {
    expect(selectContext('física quàntica', ENTRIES, 'ca')).toBe('');
  });

  it('el contexto lleva el sourceId delante para que el modelo pueda citarlo', () => {
    const ctx = selectContext('punt de concentració', ENTRIES, 'ca');
    expect(ctx).toContain('[vagues/2027-03-11-exemple]');
  });

  it('no mete más de MAX_ENTRIES', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({
      ...ENTRIES[0]!,
      sourceId: `vagues/v${i}`,
      title: `Aturada ${i} concentració`,
    }));
    const ctx = selectContext('concentració', many, 'ca');
    expect(ctx.split('\n\n').length).toBeLessThanOrEqual(MAX_ENTRIES);
  });

  it('MIN_SCORE filtra el ruido de una sola palabra', () => {
    expect(MIN_SCORE).toBeGreaterThan(1);
    const weak = [{ ...ENTRIES[0]!, title: 'Aturada', text: 'concentració' }];
    /* Una sola coincidencia en el cuerpo (1 punto) no llega al umbral. */
    expect(selectContext('concentració', weak, 'ca')).toBe('');
  });
});

describe('el índice real del repositorio', () => {
  const index = buildIndex();

  it('no está vacío', () => {
    expect(index.length).toBeGreaterThan(0);
  });

  it('cada sourceId corresponde a un archivo que existe', () => {
    for (const entry of index) {
      const [collection, slug] = entry.sourceId.split('/');
      const path = `src/content/${collection}/${slug}.md`;
      expect(existsSync(path), `fuente fantasma: ${entry.sourceId}`).toBe(true);
    }
  });

  it('cada sourceId está en ca o es (el modelo no puede citar otro idioma)', () => {
    for (const entry of index) expect(['ca', 'es']).toContain(entry.lang);
  });

  it('no hay entradas duplicadas (mismo sourceId + idioma)', () => {
    const keys = index.map((e) => `${e.sourceId}|${e.lang}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('ninguna entrada arrastra frontmatter crudo', () => {
    for (const entry of index) {
      expect(entry.text).not.toContain('---');
      expect(entry.text).not.toContain('publishedAt:');
    }
  });

  it('ninguna entrada es gigante', () => {
    for (const entry of index) expect(entry.text.length).toBeLessThanOrEqual(901);
  });

  /*
   * REGRESIÓN del bug encontrado al cambiar el nombre: `year: 2027` en el
   * frontmatter es un NÚMERO para YAML, y el conversor solo aceptaba strings.
   * El año se perdía en silencio y las etiquetas salían «CEFA--001», con dos
   * guiones y sin año. Un título así se indexa mal y nadie lo ve hasta que
   * alguien busca por número.
   */
  it('las etiquetas de comunicado llevan el año (sin doble guion)', () => {
    const titulos = index.filter((e) => e.kind === 'comunicat').map((e) => e.title);
    expect(titulos.length).toBeGreaterThan(0);
    for (const t of titulos) {
      expect(t, `etiqueta mal formada: ${t}`).toMatch(/^CEFA-\d{4}-\d{3} · /);
      expect(t, `doble guion en: ${t}`).not.toContain('--');
    }
  });
});
