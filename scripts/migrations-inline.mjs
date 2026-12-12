#!/usr/bin/env node
/**
 * scripts/migrations-inline.mjs — mete el SQL de `db/migrations/*.sql` dentro
 * del código, para que las migraciones funcionen sin sistema de ficheros.
 *
 * POR QUÉ
 * `migrate()` leía los `.sql` con `readdirSync`. En Vercel una función no lleva
 * el árbol del repositorio: solo lo que importa el bundle. El SQL se quedaba en
 * el portátil y la base nueva se quedaba sin tablas («no such table» en todos
 * los endpoints).
 *
 * QUÉ GENERA
 * `src/lib/server/migrations.generated.ts`: un array con el nombre, el
 * checksum y el contenido de cada migración. El código lo importa como
 * cualquier otro módulo, así que el empaquetador se lo lleva por su cuenta.
 *
 * REGLA
 * El archivo generado NO se edita a mano. Se mueve con `npm run build`
 * (paso `prebuild`) y un test comprueba que coincide con los `.sql` reales: si
 * alguien añade una migración y no regenera, el test falla en vez de dejar una
 * base a medias.
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const ROOT = process.cwd();
const DIR = join(ROOT, 'db', 'migrations');
const OUT = join(ROOT, 'src', 'lib', 'server', 'migrations.generated.ts');

const checksum = (sql) => createHash('sha256').update(sql, 'utf8').digest('hex');

const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.sql'))
  .sort();

const entries = files.map((name) => {
  const sql = readFileSync(join(DIR, name), 'utf8');
  return {
    name,
    checksum: checksum(sql),
    /* JSON.stringify escapa comillas, saltos de línea y backticks: el SQL entra
       como una cadena más y no puede romper el archivo generado. */
    sql: JSON.stringify(sql),
  };
});

const body = `/**
 * migrations.generated.ts — GENERADO, NO EDITAR A MANO.
 *
 * Lo produce \`scripts/migrations-inline.mjs\` durante el build a partir de
 * \`db/migrations/*.sql\`. Existe para que las migraciones viajen dentro del
 * bundle y no dependan de un sistema de ficheros que en Vercel no está.
 *
 * Para cambiar el esquema: se añade un \`000N_*.sql\` y se reconstruye. Un test
 * vigila que este archivo no se quede atrás.
 */
export interface InlineMigration {
  readonly name: string;
  readonly checksum: string;
  readonly sql: string;
}

export const MIGRATIONS: readonly InlineMigration[] = [
${entries
  .map(
    (e) => `  {
    name: ${JSON.stringify(e.name)},
    checksum: ${JSON.stringify(e.checksum)},
    sql: ${e.sql},
  },`,
  )
  .join('\n')}
];
`;

/*
 * SE FORMATEA AL ESCRIBIR.
 *
 * El archivo se genera en cada build (`prebuild`). Si nace sin formato, el
 * `prettier --check` de `npm run verify` falla SIEMPRE: el formateo manual
 * desaparece en el siguiente build. Se formatea aquí, en el generador, que es
 * el único sitio donde el arreglo dura.
 *
 * Si Prettier no está disponible (no es el caso: es dependencia de
 * desarrollo), se escribe sin formatear y se avisa. Mejor un archivo feo que
 * un build roto.
 */
import { execFileSync } from 'node:child_process';

writeFileSync(OUT, body, 'utf8');

try {
  execFileSync(process.execPath, ['node_modules/prettier/bin/prettier.cjs', '--write', OUT], {
    stdio: 'pipe',
  });
} catch {
  console.warn('[migraciones] aviso: no se pudo formatear (Prettier no disponible)');
}

console.log(`[migraciones] ${entries.length} inlineadas en migrations.generated.ts`);
