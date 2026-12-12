/**
 * admin-auth.test.ts — contraseñas, sesiones y CSRF.
 *
 * El caso que justifica este archivo: una primera versión de `verifyCsrf`
 * comparaba el hash del token CONSIGO MISMO y devolvía `true` siempre. Los
 * tests de abajo habrían tardado un segundo en encontrarlo; revisar el código,
 * una tarde.
 */
import { describe, expect, it } from 'vitest';
import {
  createSession,
  hashPassword,
  originAllowed,
  signSessionId,
  verifyCsrf,
  verifyPassword,
  verifySession,
  SESSION_COOKIE,
} from './admin-auth';
import type { Db } from './db';

process.env['SESSION_HMAC_SECRET'] = 'secreto-de-prueba-sesiones-0123456789abcdef';

/** Base que guarda sesiones de verdad (hash del id → csrf_hash). */
function sessionDb() {
  /*
   * El doble imita la tabla REAL. `member_id` y `revoked_at` están aquí porque
   * `verifySession` los consulta: una sesión heredada (login por contraseña)
   * tiene member_id nulo, y una revocada no vale aunque no haya caducado.
   */
  const rows = new Map<
    string,
    { csrf_hash: string; expires_at: string; revoked_at: string | null; member_id: string | null }
  >();
  const db: Db = {
    execute: async (stmt: { sql: string; args?: readonly unknown[] }) => {
      const sql = stmt.sql.replace(/\s+/g, ' ').trim();
      const args = stmt.args ?? [];
      if (sql.startsWith('INSERT INTO admin_sessions')) {
        /* Columnas nuevas: (id_hash, csrf_hash, member_id, created_at, expires_at). */
        rows.set(String(args[0]), {
          csrf_hash: String(args[1]),
          member_id: args[2] === null || args[2] === undefined ? null : String(args[2]),
          expires_at: String(args[4]),
          revoked_at: null,
        });
        return { rows: [], rowsAffected: 1 };
      }
      if (sql.startsWith('SELECT expires_at, revoked_at, member_id FROM admin_sessions')) {
        const row = rows.get(String(args[0]));
        return {
          rows: row
            ? [{ expires_at: row.expires_at, revoked_at: row.revoked_at, member_id: row.member_id }]
            : [],
          rowsAffected: 0,
        };
      }
      if (sql.startsWith('SELECT csrf_hash FROM admin_sessions')) {
        const row = rows.get(String(args[0]));
        return { rows: row ? [{ csrf_hash: row.csrf_hash }] : [], rowsAffected: 0 };
      }
      return { rows: [], rowsAffected: 0 };
    },
  } as Db;
  return { db, rows };
}

describe('contraseña', () => {
  it('el hash no contiene la contraseña', async () => {
    const hash = await hashPassword('ContraseñaSegura123');
    expect(hash).not.toContain('ContraseñaSegura123');
    expect(hash).toMatch(/^scrypt\$\d+\$\d+\$\d+\$/);
  });

  it('la misma contraseña da hashes distintos (sal aleatoria)', async () => {
    const a = await hashPassword('igual');
    const b = await hashPassword('igual');
    expect(a).not.toBe(b);
  });

  it('verifica la correcta y rechaza la incorrecta', async () => {
    const hash = await hashPassword('correcta');
    expect(await verifyPassword('correcta', hash)).toBe(true);
    expect(await verifyPassword('incorrecta', hash)).toBe(false);
  });

  it('un hash corrupto devuelve false, no lanza', async () => {
    expect(await verifyPassword('x', 'basura')).toBe(false);
    expect(await verifyPassword('x', 'scrypt$1$2$3$4')).toBe(false);
    expect(await verifyPassword('x', 'scrypt$a$b$c$d$e')).toBe(false);
  });
});

describe('sesión', () => {
  it('la cookie es HttpOnly, Secure y SameSite=Strict', async () => {
    const { db } = sessionDb();
    const cookie = await createSession(db);
    expect(cookie.options.httpOnly).toBe(true);
    expect(cookie.options.secure).toBe(true);
    expect(cookie.options.sameSite).toBe('strict');
    expect(cookie.name).toBe(SESSION_COOKIE);
  });

  it('la base no guarda el id de sesión en claro', async () => {
    const { db, rows } = sessionDb();
    const cookie = await createSession(db);
    const id = cookie.value.split('.')[0]!;
    expect([...rows.keys()].join()).not.toContain(id);
  });

  it('una cookie válida verifica', async () => {
    const { db } = sessionDb();
    const cookie = await createSession(db);
    const jar = {
      get: (n: string) => (n === SESSION_COOKIE ? { value: cookie.value } : undefined),
    };
    expect((await verifySession(jar, db)).ok).toBe(true);
  });

  it('firma manipulada → rechaza', async () => {
    const { db } = sessionDb();
    const cookie = await createSession(db);
    const [id] = cookie.value.split('.');
    const jar = { get: () => ({ value: `${id}.firma-inventada` }) };
    expect((await verifySession(jar, db)).ok).toBe(false);
  });

  it('sesión caducada → rechaza aunque la cookie siga ahí', async () => {
    const { db } = sessionDb();
    const cookie = await createSession(db, Date.now() - 13 * 60 * 60 * 1000);
    const jar = { get: () => ({ value: cookie.value }) };
    expect((await verifySession(jar, db)).ok).toBe(false);
  });

  it('sin cookie → rechaza', async () => {
    const { db } = sessionDb();
    expect((await verifySession({ get: () => undefined }, db)).ok).toBe(false);
  });

  it('el id no inventado no vale aunque la firma sea «correcta»', async () => {
    const { db } = sessionDb();
    const falsoId = 'id-inventado-que-no-esta-en-la-base';
    const jar = { get: () => ({ value: `${falsoId}.${signSessionId(falsoId)}` }) };
    /* La firma es válida (se calcula igual), pero la fila no existe. */
    expect((await verifySession(jar, db)).ok).toBe(false);
  });
});

describe('CSRF', () => {
  it('el token correcto pasa', async () => {
    const { db, rows } = sessionDb();
    const cookie = await createSession(db);
    /* El token no se devuelve en la cookie: se prueba con uno conocido. */
    const token = 'token-csrf-de-prueba-1234567890';
    const { createHmac } = await import('node:crypto');
    const id = cookie.value.split('.')[0]!;
    const idHash = createHmac('sha256', process.env['SESSION_HMAC_SECRET']!)
      .update(id)
      .digest('hex');
    rows.set(idHash, {
      csrf_hash: createHmac('sha256', process.env['SESSION_HMAC_SECRET']!)
        .update(token)
        .digest('hex'),
      expires_at: new Date(Date.now() + 60_000).toISOString(),
      revoked_at: null,
      member_id: null,
    });

    expect(await verifyCsrf(db, cookie.value, token)).toBe(true);
  });

  it('un token distinto se RECHAZA (el bug original decía que sí)', async () => {
    const { db } = sessionDb();
    const cookie = await createSession(db);
    expect(await verifyCsrf(db, cookie.value, 'token-que-nadie-ha-emitido')).toBe(false);
  });

  it('sin token → rechaza', async () => {
    const { db } = sessionDb();
    const cookie = await createSession(db);
    expect(await verifyCsrf(db, cookie.value, '')).toBe(false);
  });

  it('sesión inexistente en la base → rechaza', async () => {
    const { db } = sessionDb();
    expect(await verifyCsrf(db, 'id-inventado.firma', 'token')).toBe(false);
  });
});

describe('origin', () => {
  const req = (headers: Record<string, string>): Request =>
    new Request('https://ccv.example.org/api/x', { method: 'POST', headers });

  it('acepta el origen correcto', () => {
    expect(
      originAllowed(req({ origin: 'https://ccv.example.org' }), 'https://ccv.example.org'),
    ).toBe(true);
  });

  it('rechaza otro origen', () => {
    expect(originAllowed(req({ origin: 'https://malo.example' }), 'https://ccv.example.org')).toBe(
      false,
    );
  });

  it('sin Origin usa Referer del mismo sitio', () => {
    expect(
      originAllowed(
        req({ referer: 'https://ccv.example.org/ca/admin' }),
        'https://ccv.example.org',
      ),
    ).toBe(true);
  });

  it('sin Origin ni Referer RECHAZA (no es un navegador)', () => {
    expect(originAllowed(req({}), 'https://ccv.example.org')).toBe(false);
  });

  it('un Referer de OTRO sitio se rechaza', () => {
    expect(
      originAllowed(req({ referer: 'https://malo.example/x' }), 'https://ccv.example.org'),
    ).toBe(false);
  });

  it('sin sitio configurado, rechaza todo (falla cerrado)', () => {
    expect(originAllowed(req({ origin: 'https://ccv.example.org' }), '')).toBe(false);
  });
});
