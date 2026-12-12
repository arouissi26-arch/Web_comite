/**
 * publishing-gate.test.ts — publicar exige TRES SÍES, contra SQLite real.
 *
 * EL AGUJERO QUE ESTO CIERRA
 * Antes, `publishDraft()` solo miraba el estado del borrador: UNA sola sesión
 * de admin bastaba para publicar un comunicado que convoca una huelga. Los
 * tests que ya había no lo detectaban porque su doble en memoria no tiene la
 * tabla de aprobaciones: el gate no existía.
 *
 * Aquí se aplican las migraciones reales y se llama al `publishDraft()` REAL,
 * con el cliente de GitHub simulado. Lo que se comprueba es que NO llega
 * ninguna petición a GitHub si no hay tres aprobaciones.
 */
import { describe, expect, it, beforeEach } from 'vitest';
import { createClient, type Client } from '@libsql/client';
import { splitStatements } from './db';
import { MIGRATIONS } from './migrations.generated';
import { approveDraft } from './approvals';
import { publishDraft, type GitHubDeps } from './publishing';
import type { Member } from './members';

let db: Client;

const HASH = 'huella-del-contenido';
const miembro = (id: string): Member => ({
  id,
  email: `${id}@example.org`,
  name: `Miembro ${id}`,
  role: 'member',
});

/** Cliente de GitHub falso: apunta si alguien llamó. */
function githubFalso() {
  const llamadas: string[] = [];
  const deps: GitHubDeps = {
    repo: 'owner/repo',
    branch: 'main',
    token: 'token-de-prueba',
    fetchImpl: (async (url: string | URL | Request) => {
      llamadas.push(String(url));
      return new Response(JSON.stringify({}), { status: 200 });
    }) as typeof fetch,
  };
  return { deps, llamadas };
}

beforeEach(async () => {
  db = createClient({ url: ':memory:' });
  await db.execute({
    sql: `CREATE TABLE IF NOT EXISTS schema_migrations (
            name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TEXT NOT NULL)`,
  });
  for (const m of MIGRATIONS) {
    for (const st of splitStatements(m.sql)) await db.execute(st);
  }

  await db.execute({
    sql: `INSERT INTO comunicat_drafts
            (id, status, lang_ca, lang_es, title_ca, title_es, body_ca, body_es,
             number, year, base_sha, content_hash, created_at, expires_at)
          VALUES (?, 'pending_approval', 'ca', 'es', 'T', 'T', 'B', 'B', 7, 2026, 'base', ?, ?, ?)`,
    args: ['d1', HASH, new Date().toISOString(), new Date(Date.now() + 864e5).toISOString()],
  });

  const ids: Array<[string, string, string]> = [
    ['m1', 'Jordi', 'm1@example.org'],
    ['m2', 'Anna', 'm2@example.org'],
    ['m3', 'Pau', 'm3@example.org'],
  ];
  for (const [id, name, email] of ids) {
    await db.execute({
      sql: 'INSERT INTO committee_members (id, email, name, role, created_at) VALUES (?,?,?,?,?)',
      args: [id, email, name, 'member', new Date().toISOString()],
    });
  }
});

describe('el gate de los tres síes', () => {
  it('SIN aprobaciones no se publica y no se llama a GitHub', async () => {
    const { deps, llamadas } = githubFalso();
    const out = await publishDraft({ db, draftId: 'd1', github: deps });

    expect(out.kind).toBe('not_enough_approvals');
    if (out.kind === 'not_enough_approvals') {
      expect(out.have).toBe(0);
      expect(out.need).toBe(3);
    }
    /* Lo importante: NI UNA petición a GitHub. */
    expect(llamadas).toHaveLength(0);
  });

  it('con DOS aprobaciones tampoco', async () => {
    await approveDraft(db, { draftId: 'd1', member: miembro('m1') });
    await approveDraft(db, { draftId: 'd1', member: miembro('m2') });

    const { deps, llamadas } = githubFalso();
    const out = await publishDraft({ db, draftId: 'd1', github: deps });

    expect(out.kind).toBe('not_enough_approvals');
    if (out.kind === 'not_enough_approvals') expect(out.have).toBe(2);
    expect(llamadas).toHaveLength(0);
  });

  it('el borrador NO se queda en «publishing» al bloquearse', async () => {
    /* Si se reclamara antes de comprobar, el borrador quedaría atascado. */
    const { deps } = githubFalso();
    await publishDraft({ db, draftId: 'd1', github: deps });

    const res = await db.execute({
      sql: 'SELECT status FROM comunicat_drafts WHERE id = ?',
      args: ['d1'],
    });
    expect(String(res.rows[0]?.['status'])).toBe('pending_approval');
  });

  it('el mismo miembro aprobando 3 veces no desbloquea nada', async () => {
    for (let i = 0; i < 3; i++) {
      await approveDraft(db, { draftId: 'd1', member: miembro('m1') });
    }
    const { deps, llamadas } = githubFalso();
    const out = await publishDraft({ db, draftId: 'd1', github: deps });

    expect(out.kind).toBe('not_enough_approvals');
    if (out.kind === 'not_enough_approvals') expect(out.have).toBe(1);
    expect(llamadas).toHaveLength(0);
  });

  it('con TRES aprobaciones distintas el gate deja pasar', async () => {
    for (const id of ['m1', 'm2', 'm3']) {
      await approveDraft(db, { draftId: 'd1', member: miembro(id) });
    }
    const { deps } = githubFalso();
    const out = await publishDraft({ db, draftId: 'd1', github: deps });

    /* Ya no es `not_enough_approvals`. Puede fallar más adelante por el doble
       de GitHub, pero el gate de aprobaciones ha pasado. */
    expect(out.kind).not.toBe('not_enough_approvals');
  });

  it('si el contenido cambió después de aprobar, vuelve a bloquearse', async () => {
    for (const id of ['m1', 'm2', 'm3']) {
      await approveDraft(db, { draftId: 'd1', member: miembro(id) });
    }
    await db.execute({
      sql: "UPDATE comunicat_drafts SET content_hash = 'otra-cosa' WHERE id = 'd1'",
    });

    const { deps, llamadas } = githubFalso();
    const out = await publishDraft({ db, draftId: 'd1', github: deps });

    expect(out.kind).toBe('not_enough_approvals');
    expect(llamadas).toHaveLength(0);
  });

  it('un borrador inexistente sigue diciendo not_found, no «faltan síes»', async () => {
    const { deps } = githubFalso();
    const out = await publishDraft({ db, draftId: 'no-existe', github: deps });
    expect(out.kind).toBe('not_found');
  });
});
