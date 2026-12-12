/**
 * nombre.test.ts — EL NOMBRE VIEJO NO PUEDE VOLVER A LO QUE SE PUBLICA.
 *
 * POR QUÉ EXISTE
 * Al cambiar CCV → CEFA se buscó el nombre viejo en `src/` y se dio por hecho
 * que estaba todo. Falso: `scripts/robots.mjs` lo llevaba escrito DOS veces y
 * el `robots.txt` desplegado siguió diciendo «Comissió de Comunicació de
 * Vagues» durante horas. Ningún test lo miraba, porque los scripts de build no
 * están en `src/`.
 *
 * QUÉ COMPRUEBA
 * Recorre TODO lo que acaba publicado o en el repositorio —`src/`, `scripts/`,
 * `public/`— y falla si aparece el nombre viejo. Se excluyen a propósito:
 *   - los tests (este mismo cita los nombres que prohíbe);
 *   - las migraciones ya aplicadas (el SQL no se edita una vez desplegado);
 *   - los respaldos de compatibilidad de variables (a propósito).
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Todo lo publicado o versionado, con las exclusiones explicadas arriba. */
function archivos(dir: string): string[] {
  const out: string[] = [];
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) out.push(...archivos(ruta));
    else if (/\.(ts|astro|mjs|mts|svg|json|css|txt)$/.test(ruta)) {
      if (ruta.includes('.test.')) continue;
      if (ruta.includes('migrations.generated')) continue;
      if (ruta.includes('chat-index.json')) continue;
      if (ruta.includes('auditoria/')) continue;
      out.push(ruta);
    }
  }
  return out;
}

/* El nombre antiguo, partido para que este archivo no se acuse a sí mismo. */
const VIEJO = ['Comissió', 'de', 'Comunicació', 'de', 'Vagues'].join(' ');
const SIGLAS = 'C' + 'CV';

describe('el nombre viejo no vuelve', () => {
  it('ninguna frase «Comissió de Comunicació de Vagues»', () => {
    const culpables = [...archivos('src'), ...archivos('scripts'), ...archivos('public')]
      .filter((ruta) => readFileSync(ruta, 'utf8').includes(VIEJO))
      .filter((ruta) => !ruta.includes('inventario-entorno'))
      .filter((ruta) => !ruta.includes('site.ts') && !ruta.includes('contact.ts'));
    expect(
      culpables,
      'Estos archivos siguen con el nombre viejo y algunos se despliegan ' +
        '(robots.txt se genera desde scripts/robots.mjs):',
    ).toEqual([]);
  });

  it('el robots.txt se genera con el nombre nuevo', () => {
    /* El fallo concreto que este test existe para impedir: el generador se
       quedó con el nombre viejo y el archivo desplegado también. */
    const generador = readFileSync('scripts/robots.mjs', 'utf8');
    expect(generador).not.toContain(SIGLAS + ' ·');
    expect(generador).toContain("CEFA · Comissió d'Estudiants FEDAC Amílcar");
  });
});
