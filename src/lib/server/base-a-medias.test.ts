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

/*
 * ─────────────────────────────────────────────────────────────────────────
 * LOS DOS FALLOS QUE APARECIERON AL PROBAR EL BOTÓN ÚNICO (2026-12-12)
 * ─────────────────────────────────────────────────────────────────────────
 */

describe('la pantalla de puesta al día enseña TODOS los motivos', () => {
  /*
   * QUÉ PASÓ
   * El endpoint devolvía `?migrate=name` (nombre demasiado corto), `short`,
   * `mismatch` y `limit`, y las dos páginas sabían escribir el texto de cada
   * uno. Pero antes de llegar ahí, `migrateState` filtraba la lista de valores
   * admitidos y solo dejaba pasar cuatro: `ok`, `uptodate`, `error`,
   * `disabled`. Resultado: el aviso se descartaba y la persona se quedaba
   * mirando el formulario sin saber qué había hecho mal. Se veía en el código:
   * el texto existía y la condición que lo pinta era inalcanzable.
   */
  for (const pagina of ['src/pages/ca/admin.astro', 'src/pages/es/admin.astro']) {
    const src = readFileSync(pagina, 'utf8');
    const nombre = pagina.split('/').slice(-1)[0];

    it(`${nombre} admite los estados que el endpoint devuelve`, () => {
      /* Los cuatro que ya estaban. */
      for (const estado of ['ok', 'uptodate', 'error', 'disabled']) {
        expect(src).toContain(`'${estado}'`);
      }
      /* Los cuatro que se perdían. */
      for (const estado of ['name', 'short', 'mismatch', 'limit']) {
        expect(src).toContain(`'${estado}'`);
      }
      /* Y el de «la base sí, la cuenta no». */
      expect(src).toContain("'account'");
    });

    it(`${nombre} pinta un texto para cada estado nuevo`, () => {
      /* Si se añade un estado a la lista pero no su texto, no hay aviso. */
      for (const estado of ['name', 'short', 'mismatch', 'limit', 'account']) {
        expect(src).toContain(`migrateState === '${estado}'`);
      }
    });
  }
});

describe('los datos de la cuenta se validan ANTES de migrar', () => {
  /*
   * QUÉ PASÓ
   * El endpoint migraba primero y validaba después. Con un nombre de una letra,
   * la base ya quedaba completa: la pantalla de puesta en marcha desaparecía y
   * el aviso se quedaba en una página que ya no existía. El usuario veía el
   * panel normal, sin explicación, y el estado «base a medias» se había perdido
   * para siempre.
   *
   * Este test fija el ORDEN en el código: la comprobación de `nombre.length`
   * tiene que aparecer antes de la llamada a `migrate(`.
   */
  const src = readFileSync('src/pages/api/admin/migrate.ts', 'utf8');

  it('comprueba la longitud del nombre antes de migrar', () => {
    const migrar = src.indexOf('await migrate(db)');
    const validarNombre = src.indexOf('nombre.length < 2');
    expect(migrar).toBeGreaterThan(-1);
    expect(validarNombre).toBeGreaterThan(-1);
    expect(validarNombre).toBeLessThan(migrar);
  });

  it('no deja el aviso de cuenta inalcanzable tras migrar', () => {
    /* La validación no puede repetirse después de `migrate(`. */
    const trasMigrar = src.slice(src.indexOf('await migrate(db)'));
    expect(trasMigrar).not.toContain('nombre.length < 2');
  });

  it('la contraseña nunca se escribe en la URL de vuelta', () => {
    /*
     * Si la creación de la cuenta falla, la respuesta es una redirección. Poner
     * ahí la contraseña la dejaría en el historial y en los registros del
     * proxy. Se devuelve un resumen del nombre, no la clave.
     */
    expect(src).not.toMatch(/redirect\(`[^`]*\$\{clave\}/);
    expect(src).not.toMatch(/migrate=[^'`]*password/);
  });
});
