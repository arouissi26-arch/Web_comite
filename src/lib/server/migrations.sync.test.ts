/**
 * migrations.sync.test.ts — el archivo generado no puede quedarse atrás.
 *
 * POR QUÉ ESTE TEST EXISTE
 * Las migraciones se copian a `migrations.generated.ts` durante el build
 * (`prebuild`). Ese archivo es lo que viaja a Vercel, porque una función no
 * lleva el árbol del repositorio.
 *
 * Si alguien añade `0005_algo.sql` y NO reconstruye, el código desplegado no
 * conoce esa migración: la base nueva se queda sin esa tabla y el fallo
 * aparece en producción con un «no such table» que no dice nada.
 *
 * Este test compara el archivo generado con los `.sql` reales. Si no coinciden,
 * falla ANTES de desplegar.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { MIGRATIONS } from './migrations.generated';

const DIR = 'db/migrations';
const checksum = (sql: string): string => createHash('sha256').update(sql, 'utf8').digest('hex');

const archivos = readdirSync(DIR)
  .filter((f) => f.endsWith('.sql'))
  .sort();

describe('migraciones inlineadas', () => {
  it('están TODAS las que hay en db/migrations', () => {
    expect(MIGRATIONS.map((m) => m.name)).toEqual(archivos);
  });

  it('el SQL y el checksum coinciden con los archivos reales', () => {
    for (const m of MIGRATIONS) {
      const real = readFileSync(join(DIR, m.name), 'utf8');
      expect(m.sql, `${m.name}: el SQL inlineado no es el del archivo`).toBe(real);
      expect(m.checksum, `${m.name}: checksum distinto`).toBe(checksum(real));
    }
  });

  it('cada migración tiene contenido (una vacía no crea nada)', () => {
    for (const m of MIGRATIONS) {
      expect(m.sql.trim().length, `${m.name} está vacía`).toBeGreaterThan(0);
    }
  });

  it('el orden es lexicográfico (0001 antes que 0002)', () => {
    const nombres = [...MIGRATIONS.map((m) => m.name)].sort();
    expect(MIGRATIONS.map((m) => m.name)).toEqual(nombres);
  });

  it('se regenera con `npm run build` (documentado en el propio archivo)', () => {
    const generado = readFileSync('src/lib/server/migrations.generated.ts', 'utf8');
    expect(generado).toMatch(/GENERADO, NO EDITAR A MANO/);
  });
});

describe('endpoint /api/admin/migrate (sin terminal)', () => {
  const src = readFileSync('src/pages/api/admin/migrate.ts', 'utf8');

  it('solo acepta POST: un GET no puede alterar el esquema', () => {
    expect(src).toMatch(/export const POST/);
    expect(src).not.toMatch(/export const GET/);
  });

  it('exige sesión, Origin y CSRF', () => {
    expect(src).toMatch(/verifySession\(/);
    expect(src).toMatch(/originAllowed\(/);
    expect(src).toMatch(/verifyCsrf\(/);
    /* El CSRF es OBLIGATORIO, no opcional. */
    expect(src).toMatch(/csrf: z\.string\(\)\.min\(1\)/);
  });

  it('tiene límite de cuerpo', () => {
    expect(src).toMatch(/MAX_BODY_BYTES/);
  });

  it('no revela el esquema ni el error de SQL', () => {
    /* Un mensaje con SQL es un mapa de la base. */
    expect(src).not.toMatch(/err\.message\s*\?\?/);
    expect(src).toMatch(/console\.error/);
  });

  it('se puede desactivar sin tocar código', () => {
    expect(src).toMatch(/MIGRATIONS_ENABLED/);
  });

  it('el panel ofrece el botón y muestra el resultado', () => {
    for (const loc of ['ca', 'es']) {
      const page = readFileSync(`src/pages/${loc}/admin.astro`, 'utf8');
      expect(page).toMatch(/action="\/api\/admin\/migrate"/);
      expect(page).toMatch(/migrateState/);
    }
  });
});
