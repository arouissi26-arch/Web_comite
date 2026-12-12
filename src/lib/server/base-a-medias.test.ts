/**
 * base-a-medias.test.ts — el bucle que dejaba el panel sin salida.
 *
 * QUÉ PASÓ (con datos, no con una teoría)
 * Al añadir la migración 0006 (`password_hash`), una base que ya tenía las
 * tablas pero no esa columna se quedaba en un callejón:
 *
 *   1. Sin la columna, crear la cuenta de propietario falla.
 *   2. Sin cuenta no hay sesión.
 *   3. `/api/admin/migrate` exigía sesión porque «las tablas ya existen».
 *   4. Y sin migrar, la columna no aparece NUNCA.
 *
 * El usuario veía «No s'ha pogut crear la compte. Torna-ho a provar»: un
 * consejo inútil, porque reintentar no arregla el esquema.
 *
 * Este archivo fija la salida: cuando falta la columna, se puede migrar sin
 * sesión (con CSRF), y la pantalla enseña el botón en vez del alta rota.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { existeColumnaPasswordHash } from './db';
import type { Db } from './db';

/** Base que responde al PRAGMA como una tabla real. */
function dbConColumnas(columnas: string[]): Db {
  return {
    execute: async (stmt: { sql: string }) => {
      if (!stmt.sql.includes('PRAGMA table_info(committee_members)')) {
        throw new Error(`consulta no prevista: ${stmt.sql}`);
      }
      return { rows: columnas.map((name) => ({ name })), rowsAffected: 0 };
    },
  } as unknown as Db;
}

describe('detección de la base a medias', () => {
  it('detecta que falta password_hash', async () => {
    const db = dbConColumnas(['id', 'email', 'name', 'role', 'created_at', 'revoked_at']);
    expect(await existeColumnaPasswordHash(db)).toBe(false);
  });

  it('detecta que ya está', async () => {
    const db = dbConColumnas([
      'id',
      'email',
      'name',
      'role',
      'created_at',
      'revoked_at',
      'password_hash',
    ]);
    expect(await existeColumnaPasswordHash(db)).toBe(true);
  });

  it('ante un error dice «falta» (así solo ABRE la puesta al día)', async () => {
    const db = {
      execute: async () => {
        throw new Error('no such table');
      },
    } as unknown as Db;
    expect(await existeColumnaPasswordHash(db)).toBe(false);
  });
});

describe('el endpoint de migración acepta la puesta al día sin sesión', () => {
  const src = readFileSync('src/pages/api/admin/migrate.ts', 'utf8');

  it('pregunta si falta la columna', () => {
    expect(src).toMatch(/existeColumnaPasswordHash/);
  });

  it('solo exige sesión cuando la base está COMPLETA', () => {
    expect(src).toMatch(/necesitaPuestaAlDia/);
    expect(src).toMatch(/!necesitaPuestaAlDia && !session\?\.ok/);
  });

  it('sigue exigiendo CSRF también en la puesta al día', () => {
    /* La rama sin sesión compara el token con la cookie; no se ha relajado. */
    expect(src).toMatch(/previo/);
    expect(src).toMatch(/parsed\.data\.csrf !== previo/);
  });
});

describe('la pantalla ofrece el botón en vez de un alta rota', () => {
  for (const pagina of ['src/pages/ca/admin.astro', 'src/pages/es/admin.astro']) {
    it(`${pagina.split('/').slice(-1)[0]} detecta la base a medias`, () => {
      const src = readFileSync(pagina, 'utf8');
      expect(src).toMatch(/faltaColumnaPropietario/);
      expect(src).toMatch(/hayQuePonerAlDia/);
      /* La rama que pinta el formulario de migrar depende de hayQuePonerAlDia. */
      expect(src).toMatch(/\) : hayQuePonerAlDia \? \(/);
    });
  }
});

describe('un fallo de esquema no se disfraza de «vuelve a intentarlo»', () => {
  const src = readFileSync('src/pages/api/admin/crear-propietari.ts', 'utf8');

  it('distingue el fallo de esquema y manda a la puesta al día', () => {
    expect(src).toMatch(/esDeEsquema/);
    expect(src).toMatch(/owner=\$\{esDeEsquema \? 'base' : 'error'\}/);
  });
});
