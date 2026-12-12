#!/usr/bin/env node
/**
 * scripts/db-migrate.mts — aplica las migraciones de db/migrations.
 *
 * USO
 *   npm run db:migrate
 *
 * CUÁNDO SE EJECUTA
 * A mano, una vez, al crear la base; y desde el job de despliegue cuando haya
 * migraciones nuevas. NUNCA desde un GET ni al arrancar una función: una
 * petición pública no debe poder alterar el esquema.
 *
 * SE NIEGA EN PRODUCCIÓN SIN CONFIRMACIÓN
 * Borrar o alterar tablas no se hace por accidente: con NODE_ENV=production
 * exige `--yes`.
 */
import { getDb, migrate } from '../src/lib/server/db.ts';

const isProduction = process.env['NODE_ENV'] === 'production';
const confirmed = process.argv.includes('--yes');

if (isProduction && !confirmed) {
  console.error('NODE_ENV=production: añade --yes para confirmar la migración.');
  process.exit(1);
}

try {
  const db = getDb();
  const result = await migrate(db);
  if (result.applied.length === 0) {
    console.log(`Sin cambios. ${result.skipped.length} migraciones ya aplicadas.`);
  } else {
    console.log(`Aplicadas: ${result.applied.join(', ')}`);
    if (result.skipped.length > 0) console.log(`Ya estaban: ${result.skipped.join(', ')}`);
  }
} catch (error) {
  console.error('Migración fallida:', error instanceof Error ? error.message : error);
  process.exit(1);
}
