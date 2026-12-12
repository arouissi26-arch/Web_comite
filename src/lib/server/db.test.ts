/**
 * db.test.ts — migración idempotente y detección de migraciones editadas.
 *
 * Usa un doble en memoria de `Db` que entiende las pocas sentencias que
 * necesita `migrate()`. No toca Turso ni la red: la suite debe poder correr en
 * un portátil sin conexión.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { migrate, splitStatements, type Db } from './db';

/** Doble mínimo: registra sentencias y simula la tabla schema_migrations. */
function fakeDb(): Db & { log: string[]; migrations: Map<string, string> } {
  const migrations = new Map<string, string>();
  const log: string[] = [];
  return {
    log,
    migrations,
    async execute(stmt) {
      const sql = stmt.sql.replace(/\s+/g, ' ').trim();
      log.push(sql);

      if (sql.startsWith('INSERT INTO schema_migrations')) {
        const [name = '', checksum = ''] = (stmt.args ?? []) as string[];
        if (migrations.has(name)) throw new Error('UNIQUE constraint failed');
        migrations.set(name, checksum);
        return { rows: [], rowsAffected: 1 };
      }
      if (sql.startsWith('SELECT name, checksum')) {
        return {
          rows: [...migrations].map(([name, checksum]) => ({ name, checksum })),
          rowsAffected: 0,
        };
      }
      return { rows: [], rowsAffected: 0 };
    },
  };
}

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'mig-'));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('splitStatements', () => {
  it('parte por punto y coma y descarta comentarios', () => {
    const sql = `-- comentario
CREATE TABLE a (x TEXT);
CREATE TABLE b (y TEXT);
-- otro comentario; con punto y coma
INSERT INTO a VALUES (1);`;
    const statements = splitStatements(sql);
    expect(statements).toHaveLength(3);
    expect(statements[0]).toContain('CREATE TABLE a');
    expect(statements[2]).toContain('INSERT INTO a');
  });

  it('no deja sentencias vacías', () => {
    expect(splitStatements(';;;  ;')).toEqual([]);
  });
});

describe('migrate', () => {
  it('aplica todas las migraciones la primera vez', async () => {
    writeFileSync(join(dir, '0001_a.sql'), 'CREATE TABLE IF NOT EXISTS a (x TEXT);');
    writeFileSync(join(dir, '0002_b.sql'), 'CREATE TABLE IF NOT EXISTS b (y TEXT);');
    const db = fakeDb();

    const result = await migrate(db, dir);
    expect(result.applied).toEqual(['0001_a.sql', '0002_b.sql']);
    expect(result.skipped).toEqual([]);
    expect(db.migrations.size).toBe(2);
  });

  it('es idempotente: la segunda vez no aplica nada', async () => {
    writeFileSync(join(dir, '0001_a.sql'), 'CREATE TABLE IF NOT EXISTS a (x TEXT);');
    const db = fakeDb();

    await migrate(db, dir);
    const second = await migrate(db, dir);

    expect(second.applied).toEqual([]);
    expect(second.skipped).toEqual(['0001_a.sql']);
  });

  it('ABORTA si una migración ya aplicada cambió de contenido', async () => {
    const file = join(dir, '0001_a.sql');
    writeFileSync(file, 'CREATE TABLE IF NOT EXISTS a (x TEXT);');
    const db = fakeDb();
    await migrate(db, dir);

    /* Alguien edita una migración desplegada: el peor fallo silencioso. */
    writeFileSync(file, 'CREATE TABLE IF NOT EXISTS a (x TEXT, y TEXT);');
    await expect(migrate(db, dir)).rejects.toThrow(/cambió después de aplicarse/);
  });

  it('aplica solo las nuevas cuando se añade 0002', async () => {
    writeFileSync(join(dir, '0001_a.sql'), 'CREATE TABLE a (x TEXT);');
    const db = fakeDb();
    await migrate(db, dir);

    writeFileSync(join(dir, '0002_b.sql'), 'CREATE TABLE b (y TEXT);');
    const result = await migrate(db, dir);
    expect(result.applied).toEqual(['0002_b.sql']);
    expect(result.skipped).toEqual(['0001_a.sql']);
  });

  it('el esquema real del repositorio es válido para splitStatements', async () => {
    /* Prueba de humo sobre el SQL de verdad: si alguien mete un procedimiento
       o un trigger con «;» dentro, esto lo señala antes de desplegar. */
    const realDir = join(process.cwd(), 'db', 'migrations');
    const { readFileSync } = await import('node:fs');
    const sql = readFileSync(join(realDir, '0001_init.sql'), 'utf8');
    const statements = splitStatements(sql);

    expect(statements.length).toBeGreaterThan(10);
    /* Todas las tablas del contrato están. */
    const all = statements.join('\n');
    for (const table of [
      'subscribers',
      'suppressions',
      'email_sends',
      'comunicat_drafts',
      'sindicat_seen_items',
      'processed_webhooks',
      'unanswered_questions',
      'app_config',
      'rate_limits',
      'daily_metrics',
      'admin_sessions',
      'job_queue',
    ]) {
      expect(all, `falta la tabla ${table}`).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    }
  });
});
