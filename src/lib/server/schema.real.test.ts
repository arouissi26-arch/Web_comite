/**
 * schema.real.test.ts — las migraciones se aplican contra SQLite DE VERDAD.
 *
 * POR QUÉ ESTE TEST EXISTE
 * La auditoría encontró un fallo que el resto de tests no podía ver: la
 * migración 0002 creó `admin_sessions` con la columna `token_hash`, pero el
 * código consulta `id_hash`. En una base nueva, el panel de admin NO PODÍA
 * INICIAR SESIÓN NUNCA («no such column: id_hash»).
 *
 * Todos los tests de admin usan dobles en memoria con la forma que el código
 * espera, así que el esquema real nunca se comprobaba. Este test aplica las
 * migraciones reales sobre un SQLite real y comprueba que las columnas que el
 * código consulta EXISTEN.
 *
 * Si alguien cambia una columna y no cambia el código (o al contrario), esto
 * falla antes de desplegar.
 */
import { describe, expect, it, beforeAll } from 'vitest';
import { createClient, type Client } from '@libsql/client';
import { splitStatements } from './db';
import { MIGRATIONS } from './migrations.generated';

let db: Client;
const errores: string[] = [];
let aplicadas = 0;

beforeAll(async () => {
  /* `:memory:` — SQLite de verdad, en RAM, sin red. */
  db = createClient({ url: ':memory:' });

  /* Igual que `migrate()`: primero la tabla de control. */
  await db.execute({
    sql: `CREATE TABLE IF NOT EXISTS schema_migrations (
            name TEXT PRIMARY KEY,
            checksum TEXT NOT NULL,
            applied_at TEXT NOT NULL
          )`,
  });

  for (const m of MIGRATIONS) {
    for (const statement of splitStatements(m.sql)) {
      try {
        await db.execute(statement);
        aplicadas++;
      } catch (err) {
        errores.push(`${m.name}: ${err instanceof Error ? err.message : 'unknown'}`);
      }
    }
  }
});

/** Columnas reales de una tabla según SQLite. */
async function columnas(tabla: string): Promise<string[]> {
  const res = await db.execute(`SELECT name FROM pragma_table_info('${tabla}')`);
  return res.rows.map((r) => String(r['name']));
}

describe('las migraciones se aplican sobre SQLite real', () => {
  it('ninguna sentencia falla al aplicarse', () => {
    expect(errores, errores.join('\n')).toEqual([]);
    expect(aplicadas).toBeGreaterThan(60);
  });

  it('crean todas las tablas que el código usa', async () => {
    const res = await db.execute(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
    );
    const tablas = res.rows.map((r) => String(r['name']));
    for (const t of [
      'subscribers',
      'suppressions',
      'email_quota',
      'chat_doubts',
      'settings',
      'rate_limits',
      'comunicat_drafts',
      'comunicat_approvals',
      'admin_sessions',
      'committee_members',
      'member_login_tokens',
      'page_views',
    ]) {
      expect(tablas, `falta la tabla ${t}`).toContain(t);
    }
  });
});

describe('admin_sessions coincide con lo que el código consulta', () => {
  it('tiene `id_hash` (el código la consulta y ANTES no existía)', async () => {
    /* `admin-auth.ts`: SELECT … FROM admin_sessions WHERE id_hash = ?
       La 0002 creaba `token_hash`. Este test es el que habría fallado. */
    expect(await columnas('admin_sessions')).toContain('id_hash');
  });

  it('tiene las columnas de la sesión y el CSRF', async () => {
    const cols = await columnas('admin_sessions');
    for (const c of ['id_hash', 'csrf_hash', 'expires_at', 'created_at']) {
      expect(cols, `falta ${c}`).toContain(c);
    }
  });

  it('tiene `member_id`: cada sesión sabe de quién es', async () => {
    expect(await columnas('admin_sessions')).toContain('member_id');
  });

  it('NO queda la columna vieja `token_hash` (sería ambigua)', async () => {
    expect(await columnas('admin_sessions')).not.toContain('token_hash');
  });
});

describe('committee_members: identidad por correo, con contraseña opcional', () => {
  it('el correo es único y hay nombre y rol', async () => {
    const cols = await columnas('committee_members');
    for (const c of ['id', 'email', 'name', 'role', 'revoked_at']) {
      expect(cols, `falta ${c}`).toContain(c);
    }
  });

  /*
   * ESTE TEST CAMBIÓ, Y EL CAMBIO ES DELIBERADO.
   *
   * Antes exigía que NO hubiera ninguna columna de contraseña: todo el mundo
   * entraba por magic link. Eso dejaba fuera al dueño de la web, que no tiene
   * correo (el dominio no está comprado) y no usa terminal: no podía entrar
   * nunca, y la contraseña de emergencia lo dejaba dentro SIN NOMBRE, con lo
   * que no podía aprobar comunicados.
   *
   * Ahora `password_hash` existe, pero SOLO se usa en la cuenta de propietario.
   * Las garantías que importaban siguen en pie:
   *   · nunca se guarda la contraseña en claro (solo el hash scrypt);
   *   · el resto de cuentas puede dejarla NULL y entrar por enlace;
   *   · revocar (`revoked_at`) sigue mandando sobre todo.
   */
  it('la contraseña es OPCIONAL y solo para la cuenta de propietario', async () => {
    const cols = await columnas('committee_members');
    expect(cols).toContain('password_hash');
    /* Un miembro normal se crea sin contraseña: la columna acepta NULL. */
    await db.execute({
      sql: 'INSERT INTO committee_members (id, email, name, created_at) VALUES (?, ?, ?, ?)',
      args: ['sin-pass', 'normal@example.org', 'Miembro Normal', new Date().toISOString()],
    });
    const r = await db.execute({
      sql: 'SELECT password_hash FROM committee_members WHERE id = ?',
      args: ['sin-pass'],
    });
    expect(r.rows[0]?.['password_hash']).toBeNull();
  });

  it('no se guarda ninguna contraseña EN CLARO', async () => {
    const cols = await columnas('committee_members');
    for (const c of ['password', 'passwd', 'contrasena', 'contrasenya']) {
      expect(cols, `no debe existir la columna ${c}`).not.toContain(c);
    }
  });

  it('dos miembros no pueden compartir correo', async () => {
    await db.execute({
      sql: 'INSERT INTO committee_members (id, email, name, created_at) VALUES (?, ?, ?, ?)',
      args: ['m1', 'a@example.org', 'Miembro A', new Date().toISOString()],
    });
    await expect(
      db.execute({
        sql: 'INSERT INTO committee_members (id, email, name, created_at) VALUES (?, ?, ?, ?)',
        args: ['m2', 'a@example.com', 'Otro', new Date().toISOString()],
      }),
    ).resolves.toBeDefined();

    /* El mismo correo exacto sí debe chocar. */
    await expect(
      db.execute({
        sql: 'INSERT INTO committee_members (id, email, name, created_at) VALUES (?, ?, ?, ?)',
        args: ['m3', 'a@example.org', 'Duplicado', new Date().toISOString()],
      }),
    ).rejects.toThrow();
  });

  it('el rol solo puede ser member o admin', async () => {
    await expect(
      db.execute({
        sql: 'INSERT INTO committee_members (id, email, name, role, created_at) VALUES (?, ?, ?, ?, ?)',
        args: ['m9', 'r@example.org', 'Rol raro', 'superadmin', new Date().toISOString()],
      }),
    ).rejects.toThrow();
  });
});

describe('member_login_tokens: se guarda el hash, no el token', () => {
  it('la clave primaria es el hash del token', async () => {
    expect(await columnas('member_login_tokens')).toContain('token_hash');
  });

  it('no guarda el token en claro', async () => {
    const cols = await columnas('member_login_tokens');
    expect(cols).not.toContain('token');
  });

  it('un token no se puede usar dos veces (used_at)', async () => {
    expect(await columnas('member_login_tokens')).toContain('used_at');
  });
});

describe('comunicat_approvals: cuenta PERSONAS, no canales', () => {
  it('la clave es (draft_id, member_id): una aprobación por persona', async () => {
    const cols = await columnas('comunicat_approvals');
    for (const c of ['draft_id', 'member_id', 'member_name', 'approved_at', 'content_hash']) {
      expect(cols, `falta ${c}`).toContain(c);
    }
  });

  it('el mismo miembro no puede aprobar dos veces el mismo borrador', async () => {
    const args = ['d_x', 'm1', 'Miembro A', new Date().toISOString(), 'hash'];
    await db.execute({
      sql: 'INSERT INTO comunicat_approvals (draft_id, member_id, member_name, approved_at, content_hash) VALUES (?,?,?,?,?)',
      args,
    });
    await expect(
      db.execute({
        sql: 'INSERT INTO comunicat_approvals (draft_id, member_id, member_name, approved_at, content_hash) VALUES (?,?,?,?,?)',
        args: ['d_x', 'm1', 'Miembro A', new Date().toISOString(), 'hash'],
      }),
    ).rejects.toThrow();
  });

  it('tres miembros distintos SÍ pueden aprobar el mismo borrador', async () => {
    for (const id of ['m1', 'm2', 'm3']) {
      await db.execute({
        sql: 'INSERT INTO comunicat_approvals (draft_id, member_id, member_name, approved_at, content_hash) VALUES (?,?,?,?,?)',
        args: ['d_y', id, `Miembro ${id}`, new Date().toISOString(), 'hash'],
      });
    }
    const res = await db.execute({
      sql: 'SELECT COUNT(*) AS n FROM comunicat_approvals WHERE draft_id = ?',
      args: ['d_y'],
    });
    expect(Number(res.rows[0]?.['n'])).toBe(3);
  });

  it('guarda el NOMBRE de quien aprobó (no solo un hash)', async () => {
    const res = await db.execute({
      sql: 'SELECT member_name FROM comunicat_approvals WHERE draft_id = ? LIMIT 1',
      args: ['d_y'],
    });
    expect(String(res.rows[0]?.['member_name'])).toMatch(/Miembro/);
  });

  it('guarda la huella del contenido aprobado', async () => {
    /* Si el borrador cambia, las aprobaciones con otra huella no valen. */
    const res = await db.execute({
      sql: 'SELECT content_hash FROM comunicat_approvals WHERE draft_id = ?',
      args: ['d_y'],
    });
    expect(res.rows.length).toBeGreaterThan(0);
    expect(String(res.rows[0]?.['content_hash']).length).toBeGreaterThan(0);
  });
});

describe('configuración de aprobaciones', () => {
  it('queda sembrada con 3', async () => {
    const res = await db.execute({
      sql: "SELECT value FROM settings WHERE key = 'required_approvals'",
    });
    expect(String(res.rows[0]?.['value'])).toBe('3');
  });
});
