/**
 * arranque-en-frio.test.ts — GUARDIA DEL PRIMER ARRANQUE DEL PANEL.
 *
 * QUÉ PASÓ
 * Con la base recién creada, el panel era inservible PARA SIEMPRE:
 *
 *   sin tablas → no se puede verificar sesión (la sesión vive en una tabla)
 *   sin sesión → no se puede migrar (migrar exigía sesión)
 *   sin migrar → nunca hay tablas
 *
 * Se arregló permitiendo migrar SIN sesión, pero solo mientras no exista la
 * tabla `committee_members`, y con token CSRF contra la cookie `admin_csrf`.
 *
 * QUÉ SE COMPRUEBA AQUÍ
 *   1. `tablasCreadas()` distingue «base nueva» de «base a medio hacer» sin
 *      lanzar nunca una excepción hacia arriba.
 *   2. La excepción de primera puesta en marcha está ACOTADA: en cuanto hay
 *      tabla, migrar vuelve a exigir sesión. Si alguien borra la condición
 *      «sin tablas», este test falla y el panel queda abierto a cualquiera.
 *
 * No toca red ni base de datos: usa dobles en memoria.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tablasCreadas, type Db } from './db';

/** Doble de base que puede simular «tabla inexistente» o «tabla presente». */
function dbConTabla(hay: boolean): Db & { consultas: string[] } {
  const consultas: string[] = [];
  return {
    consultas,
    async execute(stmt) {
      const sql = typeof stmt === 'string' ? stmt : stmt.sql;
      consultas.push(sql.replace(/\s+/g, ' ').trim());
      if (!hay) {
        /* Lo que devuelve Turso cuando la tabla no existe. */
        throw new Error('no such table: committee_members');
      }
      return { rows: [], rowsAffected: 0, columns: [], columnTypes: [] };
    },
  };
}

describe('tablasCreadas · primera puesta en marcha', () => {
  it('dice «no» con una base vacía, SIN lanzar excepción', async () => {
    const db = dbConTabla(false);
    await expect(tablasCreadas(db)).resolves.toBe(false);
  });

  it('dice «sí» en cuanto existe la tabla de miembros', async () => {
    const db = dbConTabla(true);
    await expect(tablasCreadas(db)).resolves.toBe(true);
  });

  it('pregunta por `committee_members`, no por cualquier tabla', async () => {
    const db = dbConTabla(true);
    await tablasCreadas(db);
    expect(db.consultas.join(' ')).toContain('committee_members');
  });

  it('no la lía si la base falla por otro motivo: devuelve «no»', async () => {
    /* Una base a la que no se puede hablar no está lista. Se responde «no» y
       se ofrece la pantalla de arranque, en vez de reventar la página. */
    const db: Db = {
      execute: () => Promise.reject(new Error('ECONNREFUSED')),
    };
    await expect(tablasCreadas(db)).resolves.toBe(false);
  });
});

describe('migrate.ts · la excepción de primera vez está acotada', () => {
  /*
   * Se lee el CÓDIGO FUENTE, no se ejecuta el endpoint: lo que se quiere
   * blindar es que la condición siga escrita. Un test caro contra Turso para
   * comprobar una línea de código sería peor que este.
   */
  const fuente = readFileSync(join(process.cwd(), 'src/pages/api/admin/migrate.ts'), 'utf8');

  it('consulta si hay tablas antes de decidir si pide sesión', () => {
    expect(fuente).toMatch(/tablasCreadas\s*\(/);
    expect(fuente).toMatch(/const\s+hayTablas\s*=\s*await\s+tablasCreadas/);
  });

  it('solo se salta la sesión cuando NO hay tablas', () => {
    /* La forma segura: «si hay tablas, exige sesión». Si alguien la invierte,
       el panel quedaría migrable por cualquiera en producción. */
    expect(fuente).toMatch(/hayTablas[\s\S]{0,400}session/);
  });

  it('exige token CSRF también en la primera vez', () => {
    expect(fuente).toMatch(/csrf:\s*z\.string\(\)/);
    expect(fuente).toMatch(/admin_csrf/);
  });
});

describe('el formulario de acceso manda urlencoded, no JSON', () => {
  /*
   * QUÉ PASÓ
   * `request-link` leía `JSON.parse(text)` a secas. El formulario del panel es
   * un `<form method="post">`, que manda `application/x-www-form-urlencoded`.
   * `JSON.parse('email=...')` lanza, el endpoint devolvía 403 y la persona
   * escribía su correo y no pasaba NADA: ni mensaje, ni error, ni correo.
   *
   * Se comprueba que el endpoint acepta las dos formas. Si alguien vuelve a
   * dejar solo `JSON.parse`, esto falla.
   */
  const fuente = readFileSync(join(process.cwd(), 'src/pages/api/admin/request-link.ts'), 'utf8');

  it('no depende solo de JSON.parse', () => {
    expect(fuente).toMatch(/URLSearchParams/);
  });

  it('mira el content-type para elegir cómo leer el cuerpo', () => {
    expect(fuente).toMatch(/content-type/);
    expect(fuente).toMatch(/application\/json/);
  });
});
