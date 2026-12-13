/**
 * publishing.test.ts — publicación atómica.
 *
 * Los dos fallos que se prueban aquí son los que de verdad ocurren:
 *   · DOS personas aprueban a la vez (Telegram + panel) → dos publicaciones.
 *   · La rama se movió mientras se preparaba → commit que pisa trabajo ajeno.
 */
import { describe, expect, it, vi } from 'vitest';
import {
  branchHead,
  commitFiles,
  nextNumber,
  numbersFromFiles,
  isoSinMilisegundos,
  publishDraft,
  renderComunicat,
  type GitHubDeps,
} from './publishing';
import type { Db } from './db';

const GITHUB: GitHubDeps = { repo: 'org/repo', branch: 'main', token: 'token-de-prueba' };

/** GitHub falso: guarda llamadas y simula respuestas configuradas. */
function fakeGitHub(responses: Array<{ ok: boolean; status: number; body: unknown }>) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  let i = 0;
  const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const r = responses[Math.min(i, responses.length - 1)];
    i += 1;
    return { ok: r!.ok, status: r!.status, json: async () => r!.body } as unknown as Response;
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}

/** Base falsa que entiende el UPDATE de reclamación. */
function fakeDb(
  status = 'pending_approval',
  row: Record<string, unknown> = {},
  startedAt: string | null = null,
) {
  const state = { status, row, startedAt };
  const db: Db = {
    execute: vi.fn(async (stmt: { sql: string; args?: readonly unknown[] }) => {
      const sql = stmt.sql.replace(/\s+/g, ' ').trim();
      if (sql.startsWith("UPDATE comunicat_drafts SET status = 'publishing'")) {
        if (state.status !== 'pending_approval') return { rows: [], rowsAffected: 0 };
        state.status = 'publishing';
        state.startedAt = String(stmt.args?.[0]);
        return { rows: [], rowsAffected: 1 };
      }
      if (sql.startsWith('SELECT status')) {
        if (row === null) return { rows: [], rowsAffected: 0 };
        return {
          rows: [{ ...row, status: state.status, publishing_started_at: state.startedAt }],
          rowsAffected: 0,
        };
      }
      if (sql.startsWith('SELECT * FROM comunicat_drafts')) {
        if (row === null) return { rows: [], rowsAffected: 0 };
        return { rows: [{ ...row, status: state.status }], rowsAffected: 0 };
      }
      /* Publicado: fija `published` y el SHA. */
      if (sql.startsWith('UPDATE comunicat_drafts SET status') && sql.includes("'published'")) {
        state.status = 'published';
        return { rows: [], rowsAffected: 1 };
      }
      /* Liberación: vuelve a pending_approval. */
      if (
        sql.startsWith('UPDATE comunicat_drafts SET status') &&
        sql.includes("'pending_approval'")
      ) {
        if (sql.includes("AND status = 'publishing'") && state.status !== 'publishing') {
          return { rows: [], rowsAffected: 0 };
        }
        state.status = 'pending_approval';
        state.startedAt = null;
        return { rows: [], rowsAffected: 1 };
      }
      return { rows: [], rowsAffected: 0 };
    }),
  } as Db;
  return { db, state };
}

const DRAFT = {
  id: 'd1',
  title_ca: 'Títol',
  title_es: 'Título',
  body_ca: 'Cos',
  body_es: 'Cuerpo',
  strike_ref: '2027-03-11',
  strike_patched: '---\nref: 2027-03-11\n---\n',
  number: 3,
  year: 2027,
  base_sha: 'sha-base',
  created_at: '2026-12-11T10:00:00.000Z',
};

describe('numeración', () => {
  it('empieza en 1 cuando no hay comunicados ese año', () => {
    expect(nextNumber([])).toBe(1);
  });

  it('sigue el máximo, no el recuento (no reutiliza números)', () => {
    /* 1 y 3 publicados: falta el 2. El siguiente debe ser 4, no 2. Ganar un
       hueco es feo; reutilizar un número que ya existió rompe enlaces. */
    expect(nextNumber([1, 3])).toBe(4);
  });

  it('lee los números de los nombres de archivo del año correcto', () => {
    const files = ['ccv-2027-001.md', 'ccv-2027-002.md', 'ccv-2026-009.md', 'otro.md'];
    expect(numbersFromFiles(files, 2027)).toEqual([1, 2]);
    expect(numbersFromFiles(files, 2026)).toEqual([9]);
  });
});

describe('commit atómico', () => {
  it('rechaza si la rama se movió (force: false)', async () => {
    const { fetchImpl } = fakeGitHub([
      { ok: true, status: 200, body: { object: { sha: 'sha-otro' } } },
    ]);
    const res = await commitFiles(
      { ...GITHUB, fetchImpl },
      [{ path: 'a.md', content: 'x' }],
      'msg',
      'sha-esperado',
    );
    expect(res).toEqual({ ok: false, status: 409 });
  });

  it('usa force:false en la actualización de la ref', async () => {
    const { fetchImpl, calls } = fakeGitHub([
      { ok: true, status: 200, body: { object: { sha: 'sha-base' } } }, // GET ref
      { ok: true, status: 200, body: { tree: { sha: 'tree-base' } } }, // GET commit
      { ok: true, status: 201, body: { sha: 'tree-nuevo' } }, // POST tree
      { ok: true, status: 201, body: { sha: 'commit-nuevo' } }, // POST commit
      { ok: true, status: 200, body: {} }, // PATCH ref
    ]);
    const res = await commitFiles(
      { ...GITHUB, fetchImpl },
      [{ path: 'a.md', content: 'x' }],
      'msg',
      'sha-base',
    );
    expect(res).toEqual({ ok: true, sha: 'commit-nuevo' });

    const patch = calls.find((c) => c.init?.method === 'PATCH');
    const body = JSON.parse(String(patch?.init?.body)) as { force: boolean };
    expect(body.force).toBe(false);
  });

  it('UN commit, no uno por archivo', async () => {
    const { fetchImpl, calls } = fakeGitHub([
      { ok: true, status: 200, body: { object: { sha: 'sha-base' } } },
      { ok: true, status: 200, body: { tree: { sha: 'tree-base' } } },
      { ok: true, status: 201, body: { sha: 'tree-nuevo' } },
      { ok: true, status: 201, body: { sha: 'commit-nuevo' } },
      { ok: true, status: 200, body: {} },
    ]);
    await commitFiles(
      { ...GITHUB, fetchImpl },
      [
        { path: 'ca.md', content: 'a' },
        { path: 'es.md', content: 'b' },
        { path: 'vaga.md', content: 'c' },
      ],
      'msg',
      'sha-base',
    );

    const commits = calls.filter(
      (c) => c.url.endsWith('/git/commits') && c.init?.method === 'POST',
    );
    expect(commits).toHaveLength(1);
    /* Y el árbol lleva los tres archivos juntos. */
    const treeCall = calls.find((c) => c.url.endsWith('/git/trees'));
    const tree = JSON.parse(String(treeCall?.init?.body)) as { tree: unknown[] };
    expect(tree.tree).toHaveLength(3);
  });
});

describe('publicación', () => {
  const okResponses = [
    /* 1 · branchHead de publishDraft */
    { ok: true, status: 200, body: { object: { sha: 'sha-base' } } },
    /* 2 · lista de comunicados ya en la rama (no se pisa ninguno) */
    { ok: true, status: 200, body: [{ name: 'ccv-2027-001.md' }, { name: 'ccv-2027-002.md' }] },
    /* 3 · commitFiles vuelve a leer el HEAD */
    { ok: true, status: 200, body: { object: { sha: 'sha-base' } } },
    /* 4 · commit base (árbol) */
    { ok: true, status: 200, body: { tree: { sha: 'tree-base' } } },
    /* 5 · crear árbol */
    { ok: true, status: 201, body: { sha: 'tree-nuevo' } },
    /* 6 · crear commit */
    { ok: true, status: 201, body: { sha: 'commit-final' } },
    /* 7 · mover la ref */
    { ok: true, status: 200, body: {} },
  ];

  it('publica y guarda el SHA', async () => {
    const { db, state } = fakeDb('pending_approval', DRAFT);
    const { fetchImpl } = fakeGitHub(okResponses);

    const out = await publishDraft({ db, draftId: 'd1', github: { ...GITHUB, fetchImpl } });
    expect(out).toEqual({ kind: 'published', sha: 'commit-final', number: 3, year: 2027 });
    expect(state.status).toBe('published');
  });

  it('CONCURRENCIA: dos aprobaciones simultáneas publican UNA vez', async () => {
    const { db } = fakeDb('pending_approval', DRAFT);
    const { fetchImpl, calls } = fakeGitHub(okResponses);

    const [a, b] = await Promise.all([
      publishDraft({ db, draftId: 'd1', github: { ...GITHUB, fetchImpl } }),
      publishDraft({ db, draftId: 'd1', github: { ...GITHUB, fetchImpl } }),
    ]);

    const published = [a, b].filter((r) => r.kind === 'published');
    expect(published).toHaveLength(1);
    expect(
      [a, b].some((r) => r.kind === 'already_publishing' || r.kind === 'already_published'),
    ).toBe(true);

    /* Y sobre todo: UN solo commit llegó a GitHub. */
    const commitPosts = calls.filter(
      (c) => c.url.endsWith('/git/commits') && c.init?.method === 'POST',
    );
    expect(commitPosts).toHaveLength(1);
  });

  it('ya publicado → no hace nada', async () => {
    const { db } = fakeDb('published', DRAFT);
    const out = await publishDraft({ db, draftId: 'd1', github: GITHUB });
    expect(out.kind).toBe('already_published');
  });

  it('en publishing → no reintenta (podría duplicar)', async () => {
    const { db } = fakeDb('publishing', DRAFT);
    const out = await publishDraft({ db, draftId: 'd1', github: GITHUB });
    expect(out.kind).toBe('already_publishing');
  });

  it('publishing ATASCADO (>15 min) y sin archivo en Git → se reclama y publica', async () => {
    const now = Date.parse('2027-01-10T12:00:00Z');
    const { db, state } = fakeDb('publishing', DRAFT, '2027-01-10T11:30:00.000Z');
    /* 1ª respuesta: la lista que mira la reconciliación (no está el 003). */
    const { fetchImpl } = fakeGitHub([okResponses[1]!, ...okResponses]);

    const out = await publishDraft({
      db,
      draftId: 'd1',
      github: { ...GITHUB, fetchImpl },
      nowMs: now,
    });
    expect(out.kind).toBe('published');
    expect(state.status).toBe('published');
  });

  it('publishing atascado pero su archivo YA está en Git → no se toca', async () => {
    const now = Date.parse('2027-01-10T12:00:00Z');
    const { db, state } = fakeDb('publishing', { ...DRAFT, number: 2 }, '2027-01-10T11:30:00.000Z');
    const { fetchImpl, calls } = fakeGitHub([okResponses[1]!]);

    const out = await publishDraft({
      db,
      draftId: 'd1',
      github: { ...GITHUB, fetchImpl },
      nowMs: now,
    });
    expect(out.kind).toBe('already_publishing');
    expect(state.status).toBe('publishing');
    expect(calls.filter((c) => c.init?.method === 'POST')).toHaveLength(0);
  });

  it('publishing reciente (<15 min) → no se toca ni se consulta Git', async () => {
    const now = Date.parse('2027-01-10T12:00:00Z');
    const { db } = fakeDb('publishing', DRAFT, '2027-01-10T11:55:00.000Z');
    const { fetchImpl, calls } = fakeGitHub([okResponses[1]!]);

    const out = await publishDraft({
      db,
      draftId: 'd1',
      github: { ...GITHUB, fetchImpl },
      nowMs: now,
    });
    expect(out.kind).toBe('already_publishing');
    expect(calls).toHaveLength(0);
  });

  it('publishing atascado y GitHub falla al listar → no se toca (ante la duda, quieto)', async () => {
    const now = Date.parse('2027-01-10T12:00:00Z');
    const { db, state } = fakeDb('publishing', DRAFT, '2027-01-10T11:30:00.000Z');
    const { fetchImpl } = fakeGitHub([{ ok: false, status: 502, body: {} }]);

    const out = await publishDraft({
      db,
      draftId: 'd1',
      github: { ...GITHUB, fetchImpl },
      nowMs: now,
    });
    expect(out.kind).toBe('already_publishing');
    expect(state.status).toBe('publishing');
  });

  it('borrador inexistente → not_found, sin tocar GitHub', async () => {
    const { db } = fakeDb('pending_approval', null as unknown as Record<string, unknown>);
    const fetchImpl = vi.fn();
    const out = await publishDraft({
      db,
      draftId: 'nope',
      github: { ...GITHUB, fetchImpl: fetchImpl as never },
    });
    /* La primera sentencia no afecta a ninguna fila y el SELECT no devuelve nada. */
    expect(out.kind).toBe('not_found');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('rama movida → se detiene sin commit', async () => {
    const { db } = fakeDb('pending_approval', { ...DRAFT, base_sha: 'sha-viejo' });
    const { fetchImpl, calls } = fakeGitHub([
      { ok: true, status: 200, body: { object: { sha: 'sha-nuevo' } } },
    ]);

    const out = await publishDraft({ db, draftId: 'd1', github: { ...GITHUB, fetchImpl } });
    expect(out.kind).toBe('stale_branch');
    expect(calls.filter((c) => c.init?.method === 'POST')).toHaveLength(0);
  });

  it('403 al leer la rama → github_error y el borrador se LIBERA', async () => {
    const { db, state } = fakeDb('pending_approval', DRAFT);
    const { fetchImpl } = fakeGitHub([{ ok: false, status: 403, body: {} }]);

    const out = await publishDraft({ db, draftId: 'd1', github: { ...GITHUB, fetchImpl } });
    expect(out.kind).toBe('github_error');
    /* NO se ha escrito nada en GitHub, así que volver a pending_approval es
       seguro: no hay commit que reconciliar. Dejarlo en `publishing` lo
       bloquearía para siempre por un fallo transitorio. */
    expect(state.status).toBe('pending_approval');
  });

  it('PATCH final con 5xx → se queda en publishing (GitHub pudo aplicarlo)', async () => {
    const { db, state } = fakeDb('pending_approval', DRAFT);
    const { fetchImpl } = fakeGitHub([
      { ok: true, status: 200, body: { object: { sha: 'sha-base' } } },
      { ok: true, status: 200, body: [] },
      { ok: true, status: 200, body: { object: { sha: 'sha-base' } } },
      { ok: true, status: 200, body: { tree: { sha: 'tree-base' } } },
      { ok: true, status: 201, body: { sha: 'tree-nuevo' } },
      { ok: true, status: 201, body: { sha: 'commit-posible' } },
      { ok: false, status: 502, body: {} },
    ]);

    const out = await publishDraft({ db, draftId: 'd1', github: { ...GITHUB, fetchImpl } });
    expect(out.kind).toBe('github_error');
    /* Aquí SÍ puede haber commit: no se libera, no se reintenta a ciegas. */
    expect(state.status).toBe('publishing');
  });

  it('PATCH final rechazado con 422 → la rama no se movió y el borrador se LIBERA', async () => {
    const { db, state } = fakeDb('pending_approval', DRAFT);
    const { fetchImpl } = fakeGitHub([
      { ok: true, status: 200, body: { object: { sha: 'sha-base' } } },
      { ok: true, status: 200, body: [] },
      { ok: true, status: 200, body: { object: { sha: 'sha-base' } } },
      { ok: true, status: 200, body: { tree: { sha: 'tree-base' } } },
      { ok: true, status: 201, body: { sha: 'tree-nuevo' } },
      { ok: true, status: 201, body: { sha: 'commit-huerfano' } },
      { ok: false, status: 422, body: {} },
    ]);

    const out = await publishDraft({ db, draftId: 'd1', github: { ...GITHUB, fetchImpl } });
    expect(out).toEqual({ kind: 'github_error', status: 422 });
    expect(state.status).toBe('pending_approval');
  });

  /* ── Regresiones del E2E real: lo que `generate.ts` guarda de verdad ───── */

  it('borrador SIN base_sha (como lo crea generate.ts) SÍ se publica', async () => {
    /* Antes: base_sha = '' → commitFiles comparaba el HEAD real con '' y daba
       409 SIEMPRE. Ningún comunicado generado se podía publicar. */
    const { db, state } = fakeDb('pending_approval', { ...DRAFT, base_sha: '' });
    const { fetchImpl } = fakeGitHub(okResponses);

    const out = await publishDraft({ db, draftId: 'd1', github: { ...GITHUB, fetchImpl } });
    expect(out.kind).toBe('published');
    expect(state.status).toBe('published');
  });

  it('NO pisa un comunicado que ya existe con ese número', async () => {
    const { db, state } = fakeDb('pending_approval', { ...DRAFT, number: 2 });
    const { fetchImpl, calls } = fakeGitHub(okResponses); // la rama ya tiene el 001 y el 002

    const out = await publishDraft({ db, draftId: 'd1', github: { ...GITHUB, fetchImpl } });
    expect(out).toEqual({ kind: 'numbering_conflict', expected: 3, actual: 2 });
    expect(state.status).toBe('pending_approval');
    expect(calls.filter((c) => c.init?.method === 'POST')).toHaveLength(0);
  });

  it('SIN strike_patched no toca el archivo de la vaga (antes lo vaciaba)', async () => {
    const { db } = fakeDb('pending_approval', { ...DRAFT, strike_patched: null });
    const { fetchImpl, calls } = fakeGitHub(okResponses);
    await publishDraft({ db, draftId: 'd1', github: { ...GITHUB, fetchImpl } });

    const treeCall = calls.find((c) => c.url.endsWith('/git/trees'));
    const body = JSON.parse(String(treeCall?.init?.body)) as {
      tree: Array<{ path: string; content: string }>;
    };
    expect(body.tree.map((t) => t.path)).toEqual(['src/content/comunicats/ccv-2027-003.md']);
  });

  it('el commit incluye LOS DOS idiomas y la vaga juntos', async () => {
    const { db } = fakeDb('pending_approval', DRAFT);
    const { fetchImpl, calls } = fakeGitHub(okResponses);
    await publishDraft({ db, draftId: 'd1', github: { ...GITHUB, fetchImpl } });

    const treeCall = calls.find((c) => c.url.endsWith('/git/trees'));
    const body = JSON.parse(String(treeCall?.init?.body)) as { tree: Array<{ path: string }> };
    const paths = body.tree.map((t) => t.path);
    expect(paths).toContain('src/content/comunicats/ccv-2027-003.md');
    /* NO se crea src/content/es/…: esa carpeta no existe y el sitio no la lee.
       El idioma castellano va en el frontmatter del mismo archivo. */
    expect(paths.some((p) => p.includes('/es/'))).toBe(false);
    expect(paths).toContain('src/content/vagues/2027-03-11.md');
  });
});

describe('render del comunicado', () => {
  it('produce un frontmatter válido para el esquema', () => {
    const md = renderComunicat(DRAFT, 3, 2027);
    expect(md.startsWith('---\n')).toBe(true);
    expect(md).toContain('number: 3');
    expect(md).toContain('year: 2027');
    expect(md).toContain("strikeRef: '2027-03-11'");
    expect(md).toContain('ca: "Títol"');
    expect(md).toContain('es: "Título"');
    expect(md).toContain('changes:');
    /* Cierra el frontmatter: sin el `---` final no hay frontmatter que leer. */
    expect(md.trimEnd().endsWith('---')).toBe(true);
  });

  it('lleva el cuerpo en los DOS idiomas dentro del archivo', () => {
    /*
     * Este es el fallo que se colaba: el título iba traducido y el cuerpo no,
     * así que la ficha en castellano enseñaba catalán sin avisar.
     */
    const md = renderComunicat(DRAFT, 3, 2027);
    expect(md).toContain('body:');
    expect(md).toContain('Cos'); // body_ca del borrador
    expect(md).toContain('Cuerpo'); // body_es del borrador
    expect(md).toMatch(/ca: \|\n[\s\S]*Cos/);
    expect(md).toMatch(/es: \|\n[\s\S]*Cuerpo/);
  });

  it('las fechas NO llevan milisegundos (el esquema los rechaza y rompía el build)', () => {
    /* generate.ts guarda created_at con toISOString(): `...:00.000Z`. */
    const md = renderComunicat({ ...DRAFT, created_at: '2027-02-01T10:00:00.000Z' }, 3, 2027);
    expect(md).toContain("publishedAt: '2027-02-01T10:00:00Z'");
    expect(md).toContain("at: '2027-02-01T10:00:00Z'");
    expect(md).not.toMatch(/\.\d{3}Z/);
    /* Misma regex que `isoWithOffset` en src/content.config.ts. */
    const valida = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/;
    expect(isoSinMilisegundos('2027-02-01T10:00:00.123Z')).toMatch(valida);
  });

  it('usa la fecha de publicación cuando se la dan, no la de creación del borrador', () => {
    const md = renderComunicat(DRAFT, 3, 2027, '2027-02-03T09:30:00.000Z');
    expect(md).toContain("publishedAt: '2027-02-03T09:30:00Z'");
  });

  it('la nota del registro de cambios va en los dos idiomas', () => {
    const md = renderComunicat(DRAFT, 3, 2027);
    expect(md).toContain('ca: Publicació inicial.');
    expect(md).toContain('es: Publicación inicial.');
  });

  it('el bloque YAML conserva los párrafos del cuerpo', () => {
    /* `JSON.stringify` los convertiría en \n literal en una sola línea. */
    const md = renderComunicat(
      { ...DRAFT, body_ca: 'Primer párrafo.\n\n**Segundo** párrafo.', body_es: 'Uno.\n\n**Dos**.' },
      3,
      2027,
    );
    expect(md).toContain('    Primer párrafo.');
    expect(md).toContain('    **Segundo** párrafo.');
    expect(md).not.toContain('\\n');
  });

  it('SIN cuerpo en un idioma no se publica a medias', () => {
    expect(() => renderComunicat({ ...DRAFT, body_es: '   ' }, 3, 2027)).toThrow(/los dos idiomas/);
  });

  it('sin vaga asociada no emite strikeRef vacío', () => {
    const md = renderComunicat({ ...DRAFT, strike_ref: null }, 3, 2027);
    expect(md).not.toContain('strikeRef');
  });
});

describe('branchHead', () => {
  it('null si la rama no existe', async () => {
    const { fetchImpl } = fakeGitHub([{ ok: false, status: 404, body: {} }]);
    expect(await branchHead({ ...GITHUB, fetchImpl })).toBeNull();
  });

  it('devuelve el sha de la rama', async () => {
    const { fetchImpl } = fakeGitHub([{ ok: true, status: 200, body: { object: { sha: 'abc' } } }]);
    expect(await branchHead({ ...GITHUB, fetchImpl })).toBe('abc');
  });
});
