/**
 * src/lib/server/db.ts — Cliente Turso (HTTP) y migraciones explícitas.
 *
 * REGLAS QUE ESTE ARCHIVO HACE CUMPLIR
 *  · El cliente es `@libsql/client/web`: HTTP puro, sin binarios nativos.
 *    Así funciona igual en Vercel (Node) y en un script de GitHub Actions.
 *  · NO hay migraciones automáticas: `migrate()` se llama desde un script
 *    (`npm run db:migrate`) o desde un job, nunca desde un GET ni desde el
 *    arranque de una función.
 *  · Cada migración se registra en `schema_migrations` con su checksum
 *    SHA-256. Si el contenido de un archivo cambia después de aplicarse, se
 *    detecta y se aborta: editar una migración ya aplicada es cómo se
 *    desincronizan dos bases sin que nadie se entere.
 *
 * POR QUÉ NO SE USA `createClient` A SECAS EN LOS TESTS
 * Los tests de los módulos fundacionales no tocan red. Este archivo expone
 * `type Db` (el subconjunto que usamos) para que el resto se pueda probar con
 * un doble en memoria sin importar libsql.
 */
import { createClient, type Client, type InValue } from '@libsql/client/web';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MIGRATIONS, type InlineMigration } from './migrations.generated';

/** Subconjunto de `Client` que usa la aplicación. Permite dobles en tests. */
export interface Db {
  execute(stmt: { sql: string; args?: InValue[] }): Promise<{
    rows: ReadonlyArray<Record<string, unknown>>;
    rowsAffected: number;
    lastInsertRowid?: number | bigint;
  }>;
}

export class DbConfigError extends Error {
  override readonly name = 'DbConfigError';
}

interface TursoConfig {
  readonly url: string;
  readonly authToken: string;
}

/**
 * Lee la configuración del entorno sin lanzar en tiempo de import.
 * Se valida al crear el cliente, no al cargar el módulo: así un test que no
 * toca la base no falla por variables ausentes.
 */
function readConfig(): TursoConfig {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  if (!url) throw new DbConfigError('Falta TURSO_DATABASE_URL.');
  if (!authToken) throw new DbConfigError('Falta TURSO_AUTH_TOKEN.');
  if (!url.startsWith('libsql://') && !url.startsWith('https://')) {
    throw new DbConfigError(
      'TURSO_DATABASE_URL debe ser libsql://… o https://… (transporte HTTP, no fichero local).',
    );
  }
  return { url, authToken };
}

let cached: Client | null = null;

/**
 * Cliente compartido. Se crea una vez por instancia de la función; libsql
 * mantiene un pool HTTP por debajo, no hace falta reutilizar más.
 */
export function getClient(): Client {
  if (cached) return cached;
  const { url, authToken } = readConfig();
  cached = createClient({ url, authToken, intMode: 'number' });
  return cached;
}

/** Cliente válido para la app (misma interfaz que usa el resto del código). */
export function getDb(): Db {
  return getClient();
}

/**
 * ¿Se puede hablar con la base? Devuelve el cliente o el MOTIVO, sin lanzar.
 *
 * POR QUÉ EXISTE
 * El panel hacía `const db = getDb()` en la primera línea del frontmatter. Sin
 * `TURSO_DATABASE_URL`, eso lanzaba `DbConfigError` y Astro pintaba su pantalla
 * de error de desarrollo: volcado de código, rutas del sistema, stack trace. O
 * sea, la primera vez que alguien abría el panel no veía «falta configurar
 * esto», veía una avería.
 *
 * Una página de administración tiene que poder DECIR qué falta. Esto permite
 * pintar un aviso en castellano y catalán en lugar de reventar.
 */
export function tryGetDb(): { ok: true; db: Db } | { ok: false; reason: string } {
  try {
    return { ok: true, db: getDb() };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'Error desconocido de base de datos.',
    };
  }
}

/** Solo para tests: olvida el cliente cacheado. */
export function resetClientForTests(): void {
  cached = null;
}

export interface MigrationResult {
  readonly applied: readonly string[];
  readonly skipped: readonly string[];
}

const checksum = (sql: string): string => createHash('sha256').update(sql, 'utf8').digest('hex');

/**
 * Aplica las migraciones pendientes, en orden lexicográfico.
 *
 * IDEMPOTENTE Y RE-ENTRANTE: el SQL usa IF NOT EXISTS; además se registra cada
 * archivo. Si dos ejecuciones coinciden, la segunda choca con la PRIMARY KEY de
 * `schema_migrations` y no aplica nada dos veces.
 */
/**
 * ¿Están creadas las tablas?
 *
 * Es lo que distingue «base nueva» de «base rota». Sin esta pregunta, el panel
 * no puede ofrecer el botón de migrar en el único momento en que hace falta:
 * antes de que exista ninguna tabla y, por tanto, sin sesión posible.
 */
/**
 * ¿Existe ya la columna `password_hash` de `committee_members`?
 *
 * Es la marca de que la migración 0006 está aplicada. Se pregunta con un
 * `PRAGMA`: funciona con la tabla vacía y no lee ni una fila de datos.
 *
 * POR QUÉ HACE FALTA
 * `tablasCreadas` responde «sí» en cuanto existe UNA tabla. Con una migración
 * que añade una columna, hay un estado intermedio —tablas sí, columna no— en
 * el que la web parece arrancada pero crear la cuenta falla. Sin esta pregunta
 * el panel no sabía distinguirlo y no ofrecía ninguna salida.
 *
 * Ante cualquier error devuelve `false`: «no puedo asegurar que está» se trata
 * como «falta», y eso solo abre la puesta al día (que pide CSRF), nunca la
 * deja cerrada.
 */
export async function existeColumnaPasswordHash(db: Db): Promise<boolean> {
  try {
    const res = await db.execute({ sql: 'PRAGMA table_info(committee_members)' });
    return res.rows.some((row) => row['name'] === 'password_hash');
  } catch {
    return false;
  }
}

export async function tablasCreadas(db: Db): Promise<boolean> {
  try {
    await db.execute({ sql: 'SELECT 1 FROM committee_members LIMIT 1' });
    return true;
  } catch {
    return false;
  }
}

export async function migrate(
  db: Db,
  /**
   * Fuente de las migraciones. Por defecto, las INLINEADAS en el bundle.
   *
   * ANTES se leían de `db/migrations/*.sql` con `readdirSync`. Eso funcionaba en
   * local y fallaba en Vercel: una función no lleva el árbol del repositorio,
   * así que una base recién creada se quedaba sin tablas y todos los endpoints
   * respondían «no such table».
   *
   * El parámetro sigue existiendo para los tests, que pasan un directorio
   * temporal.
   */
  source: readonly InlineMigration[] | string = MIGRATIONS,
): Promise<MigrationResult> {
  await db.execute({
    sql: `CREATE TABLE IF NOT EXISTS schema_migrations (
            name TEXT PRIMARY KEY,
            checksum TEXT NOT NULL,
            applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
          )`,
  });

  const applied = new Set<string>();
  const known = new Map<string, string>();
  const rows = await db.execute({ sql: 'SELECT name, checksum FROM schema_migrations' });
  for (const row of rows.rows) {
    applied.add(String(row['name']));
    known.set(String(row['name']), String(row['checksum']));
  }

  /*
   * Dos fuentes posibles: un directorio (tests) o la lista inlineada (producción).
   * En ambos casos el orden es lexicográfico por nombre de archivo.
   */
  const entries: ReadonlyArray<{ name: string; sql: string; sum: string }> =
    typeof source === 'string'
      ? readdirSync(source)
          .filter((f) => f.endsWith('.sql'))
          .sort()
          .map((file) => {
            const sql = readFileSync(join(source, file), 'utf8');
            return { name: file, sql, sum: checksum(sql) };
          })
      : [...source]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((m) => ({ name: m.name, sql: m.sql, sum: m.checksum }));

  const done: string[] = [];
  const skipped: string[] = [];

  for (const { name: file, sql, sum } of entries) {
    if (applied.has(file)) {
      /* Ya aplicada: lo único que hay que comprobar es que nadie la editó. */
      if (known.get(file) !== sum) {
        throw new Error(
          `La migración ${file} cambió después de aplicarse (checksum distinto). ` +
            'Crea 0002_*.sql en lugar de editar una migración ya aplicada.',
        );
      }
      skipped.push(file);
      continue;
    }

    /* libsql no permite varias sentencias en un execute; se parten por «;»
       respetando que el esquema no usa procedimientos ni triggers. */
    for (const statement of splitStatements(sql)) {
      await db.execute({ sql: statement });
    }
    await db.execute({
      sql: 'INSERT INTO schema_migrations (name, checksum) VALUES (?, ?)',
      args: [file, sum],
    });
    done.push(file);
  }

  return { applied: done, skipped };
}

/**
 * Parte un archivo SQL en sentencias.
 * Descarta líneas de comentario antes de buscar el «;», de modo que un punto y
 * coma dentro de un comentario no parta una sentencia.
 */
export function splitStatements(sql: string): string[] {
  const withoutComments = sql
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('--'))
    .join('\n');
  return withoutComments
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}
