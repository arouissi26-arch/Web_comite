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
  IDEA_PROXIMIDAD,
  MAX_ENTRIES,
  MIN_SCORE,
  normalize,
  scoreEntries,
  preguntaConContexto,
  selectContext,
  tokenize,
  umbralDe,
  type IndexEntry,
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

  /*
   * EL UMBRAL, TAL COMO QUEDÓ DESPUÉS DEL BUG DEL «NO CONSTA».
   *
   * Antes esta prueba exigía que UNA coincidencia no bastara NUNCA. Sonaba
   * prudente, pero al aplicarlo también a las preguntas de una sola palabra
   * significaba descartarlas siempre: «de què va el comunicat 2» devolvía
   * «no consta» con tres comunicados en el índice. Con cinco documentos, una
   * coincidencia no es ruido: es la única señal que hay.
   *
   * Lo que SÍ se sigue filtrando es lo que no tiene nada que ver.
   */
  it('una pregunta sin nada en común no recibe contexto', () => {
    const weak = [{ ...ENTRIES[0]!, title: 'Aturada', text: 'concentració' }];
    expect(selectContext('quin temps farà demà', weak, 'ca')).toBe('');
  });

  it('con VARIAS palabras encontradas, una coincidencia suelta no basta', () => {
    expect(umbralDe(3)).toBe(MIN_SCORE);
    expect(MIN_SCORE).toBeGreaterThan(1);
  });

  it('con UNA sola cosa encontrada, el umbral baja a 1', () => {
    expect(umbralDe(0)).toBe(1);
    expect(umbralDe(1)).toBe(1);
  });
});

describe('el índice real del repositorio', () => {
  /* Los ejemplos del repo son el banco de pruebas de la recuperación. En el
     índice de producción NO entran (ver build-chat-index.mts). */
  const index = buildIndex({ examples: true });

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
  /*
   * ── EL BUG QUE HIZO DECIR «NO CONSTA» TENIENDO LA RESPUESTA ────────────
   *
   * El usuario preguntó «hola, ¿cuál es la vaga más cercana?» y el asistente
   * contestó que no constaba, con la convocatoria del 11 de marzo metida en el
   * índice. La causa: `vaga` estaba en la lista de palabras ignoradas, así que
   * la búsqueda se quedaba en «cual, mas, cercana» — palabras que no aparecen
   * en ningún comunicado— y no encontraba nada.
   *
   * Estos tests fijan la conducta correcta. Si alguien vuelve a añadir «vaga» a
   * las palabras ignoradas, se ponen rojos y lo explica.
   */
  describe('preguntar por la vaga más cercana', () => {
    const formas = [
      'hola, cuál es la vaga más cercana',
      'cuando es la proxima vaga',
      'hi ha vaga aviat?',
      'quina és la vaga més propera',
      '¿huelga?',
      'para cuando la aturada',
    ];

    for (const pregunta of formas) {
      it(`«${pregunta}» encuentra una convocatoria`, () => {
        const ctx = selectContext(pregunta, index, pregunta.includes('cu') ? 'es' : 'ca');
        expect(ctx, `la pregunta quedó sin contexto: ${pregunta}`).not.toBe('');
        expect(ctx).toContain('vagues/');
      });
    }

    it('«vaga» NO está en la lista de palabras ignoradas', () => {
      /* La comprobación directa, para que el fallo se lea de un vistazo. */
      expect(tokenize('vaga')).toContain('vaga');
      expect(tokenize('convocatòria')).toContain('convocatoria');
      expect(tokenize('comunicat')).toContain('comunicat');
    });

    it('un saludo no ensucia la búsqueda', () => {
      expect(tokenize('hola, què és la CEFA?')).not.toContain('hola');
      expect(tokenize('buenos días, ¿qué es la CEFA?')).not.toContain('buenos');
    });

    it('«cercana» y «propera» se traducen a la idea de proximidad', () => {
      /* Ninguna de las dos aparece escrita en los comunicados. */
      expect(tokenize('la vaga más cercana')).toContain(IDEA_PROXIMIDAD);
      expect(tokenize('la vaga més propera')).toContain(IDEA_PROXIMIDAD);
      expect(tokenize('la proxima vaga')).toContain(IDEA_PROXIMIDAD);
    });

    it('la proximidad elige la convocatoria MÁS CERCANA en el tiempo', () => {
      const ahora = Date.now();
      const entrada = (id: string, fecha: string): IndexEntry => ({
        sourceId: id,
        kind: 'vaga',
        lang: 'ca',
        title: `Convocatòria del ${fecha}`,
        text: 'Aturada anunciada.',
      });
      const futuraLejana = new Date(ahora + 90 * 86400_000).toISOString().slice(0, 10);
      const futuraCercana = new Date(ahora + 5 * 86400_000).toISOString().slice(0, 10);
      const pasada = new Date(ahora - 400 * 86400_000).toISOString().slice(0, 10);
      const entradas = [
        entrada(`vagues/${futuraLejana}-lejana`, futuraLejana),
        entrada(`vagues/${futuraCercana}-cercana`, futuraCercana),
        entrada(`vagues/${pasada}-pasada`, pasada),
      ];
      const mejores = scoreEntries('quina és la vaga més propera', entradas, 'ca');
      expect(mejores[0]?.sourceId).toContain(futuraCercana);
    });

    it('preguntar por «la vaga» a secas elige la que VIENE, no la pasada', () => {
      /* Antes, «¿huelga?» devolvía la convocatoria de 2026 —ya pasada—. */
      const ctx = selectContext('¿huelga?', index, 'es');
      expect(ctx).toContain('2027-03-11');
      expect(ctx.split('\n')[0]).not.toContain('2026-11-12');
    });

    it('«qui sou» y «quienes sois» encuentran la comisión', () => {
      for (const [q, lang] of [
        ['qui sou?', 'ca'],
        ['quienes sois', 'es'],
      ] as const) {
        expect(selectContext(q, index, lang), `sin contexto para: ${q}`).not.toBe('');
      }
    });

    it('una pregunta de otro tema NO recibe contexto inventado', () => {
      expect(selectContext('quina temperatura fa avui', index, 'ca')).toBe('');
    });

    it('preguntar por un comunicado concreto sigue funcionando', () => {
      const ctx = selectContext('de què va el comunicat 2', index, 'ca');
      expect(ctx).not.toBe('');
      expect(ctx).toContain('comunicats/');
    });
  });

  it('las etiquetas de comunicado llevan el año (sin doble guion)', () => {
    const titulos = index.filter((e) => e.kind === 'comunicat').map((e) => e.title);
    expect(titulos.length).toBeGreaterThan(0);
    for (const t of titulos) {
      expect(t, `etiqueta mal formada: ${t}`).toMatch(/^CEFA-\d{4}-\d{3} · /);
      expect(t, `doble guion en: ${t}`).not.toContain('--');
    }
  });
});

/*
 * ── «¿Y CUÁNDO ES?» ───────────────────────────────────────────────────────
 *
 * La segunda pregunta de una conversación no se entiende sola. Se reportó:
 * preguntar por la vaga más cercana, y luego «¿y cuándo?», y recibir «no
 * consta» aunque la respuesta acabara de estar en pantalla.
 */
describe('preguntas encadenadas', () => {
  /* Los ejemplos del repo son el banco de pruebas de la recuperación. En el
     índice de producción NO entran (ver build-chat-index.mts). */
  const index = buildIndex({ examples: true });
  const historial = [
    { role: 'user', text: 'hola, quina és la vaga més propera?' },
    { role: 'assistant', text: 'La del 11 de març.' },
  ];

  it('«i quan és?» sola no encuentra nada', () => {
    expect(selectContext('i quan és?', index, 'ca')).toBe('');
  });

  it('«i quan és?» CON la pregunta anterior sí encuentra la vaga', () => {
    const unida = preguntaConContexto('i quan és?', historial);
    expect(unida).toContain('vaga');
    expect(selectContext(unida, index, 'ca')).not.toBe('');
  });

  it('vale también en castellano: «¿y dónde?»', () => {
    const h = [{ role: 'user', text: '¿cuál es la huelga más cercana?' }];
    expect(selectContext(preguntaConContexto('¿y dónde?', h), index, 'es')).not.toBe('');
  });

  it('una pregunta CON tema propio no se mezcla', () => {
    /*
     * «¿y el comunicado 3?» ya dice de qué habla. Pegarle la pregunta anterior
     * haría que el asistente pudiera contestar de la vaga en vez del comunicado.
     */
    expect(preguntaConContexto('de què va el comunicat 3?', historial)).toBe(
      'de què va el comunicat 3?',
    );
  });

  it('sin historial no se inventa nada', () => {
    expect(preguntaConContexto('i quan és?', [])).toBe('i quan és?');
  });

  it('la unión no crece sin límite', () => {
    const largo = [{ role: 'user', text: 'x'.repeat(1000) }];
    expect(preguntaConContexto('i on?', largo).length).toBeLessThanOrEqual(320);
  });
});
