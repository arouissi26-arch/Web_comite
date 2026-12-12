/**
 * sesion.mjs — crea una sesión REAL de administrador y la imprime como cabecera
 * `Cookie`, lista para curl o para el capturador.
 *
 * No falsifica nada: carga el MISMO .env.desarrollo que el servidor y llama a
 * `createSessionForMember`, que es la función que ejecuta el endpoint del magic
 * link. Si la sesión no sirve, es que el servidor no la acepta de verdad.
 */
await import('./env.mjs'); // carga .env.desarrollo igual que el servidor

const { getDb } = await import('../src/lib/server/db.ts');
const { createSessionForMember } = await import('../src/lib/server/admin-auth.ts');

const db = getDb();
const m = await db.execute("SELECT id FROM committee_members WHERE email = 'jordi@example.org'");
if (!m.rows.length) {
  console.error('No hay ningún miembro jordi@example.org. Crea el primer administrador primero.');
  process.exit(1);
}
const s = await createSessionForMember(db, String(m.rows[0]['id']));

/* Cabecera Cookie completa: sesión + token CSRF. */
console.log(`ccv_admin=${s.value}; admin_csrf=${s.csrfToken}`);
