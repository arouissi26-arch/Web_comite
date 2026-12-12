/**
 * approvals.test.ts — los tres síes, contra SQLite DE VERDAD.
 *
 * POR QUÉ CON SQLITE REAL Y NO CON DOBLES
 * Los tests de `publishing.test.ts` usan dobles en memoria con la forma que el
 * código espera; por eso no detectaron que `admin_sessions` tenía otra columna
 * que la que el código consulta. Aquí se aplican las migraciones reales y se
 * usa el mismo SQL que en producción, así que un desajuste de columnas falla.
 */
import { describe, expect, it, beforeEach } from 'vitest';
import { createClient, type Client } from '@libsql/client';
import { splitStatements } from './db';
import { MIGRATIONS } from './migrations.generated';
import {
  DEFAULT_REQUIRED_APPROVALS,
  approvalState,
  approveDraft,
  assertPublishable,
  requiredApprovals,
} from './approvals';
import type { Member } from './members';

let db: Client;
const HASH = 'hash-del-contenido-actual';

const miembro = (id: string, name = `Miembro ${id}`): Member => ({
  id,
  email: `${id}@example.org`,
  name,
  role: 'member',
});

beforeEach(async () => {
  db = createClient({ url: ':memory:' });
  await db.execute({
    sql: `CREATE TABLE IF NOT EXISTS schema_migrations (
            name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TEXT NOT NULL)`,
  });
  for (const m of MIGRATIONS) {
    for (const st of splitStatements(m.sql)) await db.execute(st);
  }

  /* Un borrador pendiente, con el contenido que se va a aprobar. */
  await db.execute({
    sql: `INSERT INTO comunicat_drafts
            (id, status, lang_ca, lang_es, title_ca, title_es, body_ca, body_es,
             content_hash, created_at, expires_at)
          VALUES (?, 'pending_approval', 'ca', 'es', 'T', 'T', 'B', 'B', ?, ?, ?)`,
    args: ['d1', HASH, new Date().toISOString(), new Date(Date.now() + 864e5).toISOString()],
  });

  /* Los miembros que van a aprobar. */
  for (const id of ['m1', 'm2', 'm3', 'm4']) {
    await db.execute({
      sql: 'INSERT INTO committee_members (id, email, name, role, created_at) VALUES (?,?,?,?,?)',
      args: [id, `${id}@example.org`, `Miembro ${id}`, 'member', new Date().toISOString()],
    });
  }
});

describe('cuántas aprobaciones hacen falta', () => {
  it('por defecto son 3', async () => {
    expect(DEFAULT_REQUIRED_APPROVALS).toBe(3);
    expect(await requiredApprovals(db)).toBe(3);
  });

  it('un valor absurdo en settings NO rebaja la exigencia', async () => {
    /* Bajar el listón por un error de configuración sería el peor fallo
       posible en este mecanismo. */
    for (const malo of ['0', '-1', 'abc', '999']) {
      await db.execute({
        sql: "UPDATE settings SET value = ? WHERE key = 'required_approvals'",
        args: [malo],
      });
      expect(await requiredApprovals(db), `valor ${malo}`).toBe(3);
    }
  });

  it('se puede subir (4) si el comité lo decide', async () => {
    await db.execute({
      sql: "UPDATE settings SET value = '4' WHERE key = 'required_approvals'",
    });
    expect(await requiredApprovals(db)).toBe(4);
  });
});

describe('una persona = una aprobación', () => {
  it('al principio hay 0 y no se puede publicar', async () => {
    const st = await approvalState(db, 'd1', HASH);
    expect(st.valid).toBe(0);
    expect(st.canPublish).toBe(false);
  });

  it('con 1 y con 2 todavía NO se puede publicar', async () => {
    await approveDraft(db, { draftId: 'd1', member: miembro('m1') });
    expect((await approvalState(db, 'd1', HASH)).canPublish).toBe(false);

    await approveDraft(db, { draftId: 'd1', member: miembro('m2') });
    const st = await approvalState(db, 'd1', HASH);
    expect(st.valid).toBe(2);
    expect(st.canPublish).toBe(false);
  });

  it('con 3 SÍ se puede publicar', async () => {
    for (const id of ['m1', 'm2', 'm3']) {
      const r = await approveDraft(db, { draftId: 'd1', member: miembro(id) });
      expect(r.ok).toBe(true);
    }
    const st = await approvalState(db, 'd1', HASH);
    expect(st.valid).toBe(3);
    expect(st.canPublish).toBe(true);
  });

  it('el mismo miembro NO cuenta dos veces', async () => {
    await approveDraft(db, { draftId: 'd1', member: miembro('m1') });
    const again = await approveDraft(db, { draftId: 'd1', member: miembro('m1') });
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.reason).toBe('already');

    const st = await approvalState(db, 'd1', HASH);
    expect(st.valid).toBe(1);
  });

  it('guarda el NOMBRE de quien aprobó', async () => {
    await approveDraft(db, { draftId: 'd1', member: miembro('m1', 'Jordi Puig') });
    const st = await approvalState(db, 'd1', HASH);
    expect(st.approvers[0]?.name).toBe('Jordi Puig');
  });

  it('el registro conserva el nombre aunque el miembro cambie después', async () => {
    await approveDraft(db, { draftId: 'd1', member: miembro('m1', 'Nombre Antiguo') });
    await db.execute({
      sql: "UPDATE committee_members SET name = 'Nombre Nuevo' WHERE id = 'm1'",
    });
    const st = await approvalState(db, 'd1', HASH);
    expect(st.approvers[0]?.name).toBe('Nombre Antiguo');
  });
});

describe('si el contenido cambia, las aprobaciones caducan', () => {
  it('tres aprobaciones de la versión A no valen para la versión B', async () => {
    for (const id of ['m1', 'm2', 'm3']) {
      await approveDraft(db, { draftId: 'd1', member: miembro(id) });
    }
    expect((await approvalState(db, 'd1', HASH)).canPublish).toBe(true);

    /* Alguien cambia el texto. */
    const NUEVO = 'hash-del-contenido-cambiado';
    await db.execute({
      sql: 'UPDATE comunicat_drafts SET content_hash = ? WHERE id = ?',
      args: [NUEVO, 'd1'],
    });

    const st = await approvalState(db, 'd1', NUEVO);
    expect(st.valid).toBe(0);
    expect(st.stale).toBe(3);
    expect(st.canPublish).toBe(false);
  });

  it('el gate de publicación lo detecta también', async () => {
    for (const id of ['m1', 'm2', 'm3']) {
      await approveDraft(db, { draftId: 'd1', member: miembro(id) });
    }
    await db.execute({
      sql: "UPDATE comunicat_drafts SET content_hash = 'otro' WHERE id = 'd1'",
    });
    const gate = await assertPublishable(db, 'd1');
    expect(gate.ok).toBe(false);
  });
});

describe('no se aprueba lo que no se puede publicar', () => {
  it('un borrador inexistente devuelve not_found', async () => {
    const r = await approveDraft(db, { draftId: 'no-existe', member: miembro('m1') });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('not_found');
  });

  it('un borrador ya publicado no se vuelve a aprobar', async () => {
    await db.execute({
      sql: "UPDATE comunicat_drafts SET status = 'published' WHERE id = 'd1'",
    });
    const r = await approveDraft(db, { draftId: 'd1', member: miembro('m1') });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('rejected');
  });

  it('un borrador rechazado no se aprueba', async () => {
    await db.execute({
      sql: "UPDATE comunicat_drafts SET status = 'rejected' WHERE id = 'd1'",
    });
    const r = await approveDraft(db, { draftId: 'd1', member: miembro('m1') });
    expect(r.ok).toBe(false);
  });
});

describe('assertPublishable: la última barrera antes de publicar', () => {
  it('sin aprobaciones, no pasa', async () => {
    expect((await assertPublishable(db, 'd1')).ok).toBe(false);
  });

  it('con las tres, pasa', async () => {
    for (const id of ['m1', 'm2', 'm3']) {
      await approveDraft(db, { draftId: 'd1', member: miembro(id) });
    }
    expect((await assertPublishable(db, 'd1')).ok).toBe(true);
  });

  it('si se sube la exigencia a 4, con tres ya no pasa', async () => {
    await db.execute({
      sql: "UPDATE settings SET value = '4' WHERE key = 'required_approvals'",
    });
    for (const id of ['m1', 'm2', 'm3']) {
      await approveDraft(db, { draftId: 'd1', member: miembro(id) });
    }
    const gate = await assertPublishable(db, 'd1');
    expect(gate.ok).toBe(false);
    if (!gate.ok) expect(gate.state.required).toBe(4);
  });
});
