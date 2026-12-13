/**
 * members.test.ts — magic link contra SQLite DE VERDAD.
 *
 * LO QUE SE PRUEBA AQUÍ ES LA PUERTA DE ENTRADA AL PANEL. Si esto falla, o
 * nadie entra, o entra quien no debe. Por eso cada caso comprueba una
 * propiedad concreta, no el «camino feliz»:
 *
 *   · Un enlace sirve UNA vez.
 *   · Caduca a los 15 minutos.
 *   · Un miembro revocado no entra, ni con enlace recién pedido.
 *   · Del token solo se guarda el hash.
 *   · Pedir un enlace nuevo invalida el anterior.
 *   · `findActiveMemberByEmail` no distingue «no existe» de «revocado».
 */
import { describe, expect, it, beforeEach } from 'vitest';
import { createClient, type Client } from '@libsql/client';
import { readFileSync } from 'node:fs';
import { splitStatements } from './db';
import { MIGRATIONS } from './migrations.generated';
import {
  LOGIN_TOKEN_TTL_MS,
  consumeLoginToken,
  createLoginToken,
  findActiveMemberByEmail,
  findMemberById,
  listMembers,
  normalizeEmail,
} from './members';

let db: Client;

beforeEach(async () => {
  db = createClient({ url: ':memory:' });
  await db.execute({
    sql: `CREATE TABLE IF NOT EXISTS schema_migrations (
            name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TEXT NOT NULL)`,
  });
  for (const m of MIGRATIONS) {
    for (const st of splitStatements(m.sql)) await db.execute(st);
  }
  const iniciales: Array<[string, string, string]> = [
    ['m1', 'Jordi Puig', 'jordi@example.org'],
    ['m2', 'Anna Serra', 'anna@example.org'],
  ];
  for (const [id, name, email] of iniciales) {
    await db.execute({
      sql: 'INSERT INTO committee_members (id, email, name, role, created_at) VALUES (?,?,?,?,?)',
      args: [id, email, name, 'member', new Date().toISOString()],
    });
  }
});

describe('normalizeEmail', () => {
  it('quita espacios y pasa a minúsculas', () => {
    expect(normalizeEmail('  Jordi@Example.ORG ')).toBe('jordi@example.org');
  });
});

describe('buscar miembro', () => {
  it('lo encuentra sin importar mayúsculas', async () => {
    const m = await findActiveMemberByEmail(db, 'JORDI@example.org');
    expect(m?.name).toBe('Jordi Puig');
  });

  it('un correo que no existe devuelve null', async () => {
    expect(await findActiveMemberByEmail(db, 'nadie@example.org')).toBeNull();
  });

  it('un miembro REVOCADO devuelve null igual que uno inexistente', async () => {
    /* Si dijera «revocado» en vez de null, el formulario de entrada serviría
       para averiguar quién estuvo en el comité. */
    await db.execute({
      sql: "UPDATE committee_members SET revoked_at = ? WHERE id = 'm1'",
      args: [new Date().toISOString()],
    });
    expect(await findActiveMemberByEmail(db, 'jordi@example.org')).toBeNull();
    expect(await findActiveMemberByEmail(db, 'nadie@example.org')).toBeNull();
  });
});

describe('crear enlace', () => {
  it('devuelve un token largo y aleatorio', async () => {
    const t = await createLoginToken(db, 'm1');
    expect(t.length).toBeGreaterThanOrEqual(40);
    expect(await createLoginToken(db, 'm1')).not.toBe(t);
  });

  it('en la base solo entra el HASH, nunca el token', async () => {
    const t = await createLoginToken(db, 'm1');
    const res = await db.execute({ sql: 'SELECT token_hash FROM member_login_tokens' });
    const guardado = String(res.rows[0]?.['token_hash']);
    expect(guardado).not.toBe(t);
    expect(guardado).toMatch(/^[a-f0-9]{64}$/);
  });

  it('pedir uno nuevo INVALIDA el anterior', async () => {
    const viejo = await createLoginToken(db, 'm1');
    const nuevo = await createLoginToken(db, 'm1');

    /* El viejo ya no sirve: si se reenvió el correo, solo vale el último. */
    expect((await consumeLoginToken(db, viejo)).ok).toBe(false);
    expect((await consumeLoginToken(db, nuevo)).ok).toBe(true);
  });
});

describe('consumir enlace', () => {
  it('un enlace válido devuelve el miembro', async () => {
    const t = await createLoginToken(db, 'm1');
    const r = await consumeLoginToken(db, t);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.member.name).toBe('Jordi Puig');
  });

  it('UN SOLO USO: el segundo intento falla', async () => {
    const t = await createLoginToken(db, 'm1');
    expect((await consumeLoginToken(db, t)).ok).toBe(true);
    const segundo = await consumeLoginToken(db, t);
    expect(segundo.ok).toBe(false);
    if (!segundo.ok) expect(segundo.reason).toBe('invalid');
  });

  it('caduca a los 15 minutos', async () => {
    const t = await createLoginToken(db, 'm1');
    const tarde = Date.now() + LOGIN_TOKEN_TTL_MS + 1000;
    const r = await consumeLoginToken(db, t, tarde);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('expired');
  });

  it('justo antes de caducar, todavía vale', async () => {
    const t = await createLoginToken(db, 'm1');
    const justo = Date.now() + LOGIN_TOKEN_TTL_MS - 2000;
    expect((await consumeLoginToken(db, t, justo)).ok).toBe(true);
  });

  it('un token inventado no vale', async () => {
    const r = await consumeLoginToken(db, 'a'.repeat(43));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('invalid');
  });

  it('si el miembro fue REVOCADO después de pedir el enlace, no entra', async () => {
    const t = await createLoginToken(db, 'm1');
    await db.execute({
      sql: "UPDATE committee_members SET revoked_at = ? WHERE id = 'm1'",
      args: [new Date().toISOString()],
    });
    const r = await consumeLoginToken(db, t);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('revoked');
  });

  it('deja rastro de la última entrada, sin guardar el token', async () => {
    const t = await createLoginToken(db, 'm1');
    await consumeLoginToken(db, t);
    const m = await findMemberById(db, 'm1');
    const res = await db.execute({
      sql: "SELECT last_login_at FROM committee_members WHERE id = 'm1'",
    });
    expect(m).not.toBeNull();
    expect(String(res.rows[0]?.['last_login_at'])).toMatch(/^\d{4}-/);
  });
});

describe('listado de miembros (para el panel)', () => {
  it('los activos salen antes que los revocados', async () => {
    await db.execute({
      sql: "UPDATE committee_members SET revoked_at = ? WHERE id = 'm1'",
      args: [new Date().toISOString()],
    });
    const lista = await listMembers(db);
    expect(lista[0]?.id).toBe('m2');
    expect(lista.find((m) => m.id === 'm1')?.revokedAt).not.toBeNull();
  });

  it('no expone ningún campo de contraseña', async () => {
    const lista = await listMembers(db);
    for (const m of lista) {
      expect(Object.keys(m)).not.toContain('password');
      expect(Object.keys(m)).not.toContain('passwordHash');
    }
  });
});

describe('el formulario de entrada no deja al miembro esperando un correo que no sale', () => {
  it('request-link informa cuando el envío FALLA (antes se lo callaba)', () => {
    /* Antes: `.catch(() => undefined)` y el panel decía «si eres miembro te
       llegará» aunque Brevo hubiera fallado. El miembro esperaba un correo que
       no existía y nadie sabía por qué. */
    const src = readFileSync('src/pages/api/admin/request-link.ts', 'utf8');
    expect(src).toMatch(/delivery: 'failed'/);
    expect(src).toMatch(/sent\.ok === false/);
  });

  it('la respuesta sigue sin revelar si el correo es de un miembro', () => {
    const src = readFileSync('src/pages/api/admin/request-link.ts', 'utf8');
    /* Un solo mensaje ciudadano: nada de «no existe» ni «no eres miembro». */
    expect(src).toMatch(/sent_if_member/);
    expect(src).not.toMatch(/code: 'not_member'/);
  });

  it('el panel explica el fallo en los dos idiomas', () => {
    for (const loc of ['ca', 'es']) {
      const page = readFileSync(`src/pages/${loc}/admin.astro`, 'utf8');
      /*
       * Comillas dobles O simples: prettier decide cuáles según el contexto y
       * el test no debe atarse a esa elección. Antes solo aceptaba simples, y
       * reformatear una línea rompía el test sin que nada estuviera mal.
       */
      expect(page).toMatch(/delivery === ["']failed["']/);
    }
  });
});

describe('primer administrador sin terminal', () => {
  const src = readFileSync('src/pages/api/admin/seed.ts', 'utf8');

  it('solo funciona si NO existe ningún miembro', () => {
    expect(src).toMatch(/COUNT\(\*\)/);
    expect(src).toMatch(/already_initialized/);
  });

  it('exige la contraseña de emergencia', () => {
    expect(src).toMatch(/verifyPassword/);
    expect(src).toMatch(/ADMIN_PASSWORD_HASH/);
  });

  it('el panel muestra el formulario solo cuando la base está vacía', () => {
    for (const loc of ['ca', 'es']) {
      const page = readFileSync(`src/pages/${loc}/admin.astro`, 'utf8');
      expect(page).toMatch(/noMembersYet/);
      expect(page).toMatch(/action="\/api\/admin\/seed"/);
    }
  });
});

describe('el primer admin se puede crear sin terminal', () => {
  const src = readFileSync('src/pages/api/admin/seed.ts', 'utf8');

  it('si no hay ADMIN_PASSWORD_HASH configurada, permite crear igualmente', () => {
    /*
     * Antes: `if (!stored) return 503`. La contraseña se genera con
     * `npm run admin:hash`, que necesita terminal. Quien no puede usar
     * terminal se quedaba fuera del panel para siempre: el formulario existía
     * pero no había forma de rellenarlo.
     */
    expect(src).toMatch(/const stored = process\.env\['ADMIN_PASSWORD_HASH'\]\?\.trim\(\);/);
    expect(src).toMatch(/if \(stored && !\(await verifyPassword/);
    expect(src).not.toMatch(/if \(!stored\) return json/);
  });

  it('si SÍ está configurada, la contraseña es obligatoria', () => {
    /* La comprobación no se ha relajado: sólo se ha vuelto condicional. */
    expect(src).toMatch(/verifyPassword\(parsed\.data\.password, stored\)/);
  });

  it('el formulario no exige la contraseña', () => {
    for (const loc of ['ca', 'es']) {
      const page = readFileSync(`src/pages/${loc}/admin.astro`, 'utf8');
      const i = page.indexOf('id="seed-pass"');
      const bloque = page.slice(i, i + 200);
      expect(bloque).not.toMatch(/required/);
    }
  });

  it('sigue cerrado en cuanto hay un miembro', () => {
    expect(src).toMatch(/already_initialized/);
    expect(src).toMatch(/COUNT\(\*\)/);
  });
});
