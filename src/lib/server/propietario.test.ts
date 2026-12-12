/**
 * propietario.test.ts — la cuenta de propietario: alta, entrada y defensas.
 *
 * QUÉ PROTEGE ESTE ARCHIVO
 * El dueño de la web no tiene correo ni terminal. Su cuenta es la ÚNICA manera
 * de que el panel sea usable, y también la más peligrosa: tiene poder total.
 * Estos tests fijan las tres cosas que no pueden romperse sin que se note:
 *
 *   1. La contraseña se guarda con scrypt, nunca en claro.
 *   2. El alta es SOLO la primera vez: con la cuenta ya creada, el endpoint no
 *      reescribe nada (si no, cualquiera podría apropiarse del panel).
 *   3. Entrar por nombre+contraseña devuelve una sesión CON `memberId`, porque
 *      sin nombre no se puede firmar una aprobación ni gestionar miembros.
 */
import { describe, expect, it, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  crearCuentaPropietario,
  cuentaPropietario,
  EMAIL_PROPIETARIO,
  verificarPropietario,
} from './admin-auth';
import type { Db } from './db';

/*
 * `Record<string, unknown>` en la firma porque el tipo `Db` devuelve filas
 * genéricas; sin él, TypeScript no acepta el doble (los tests sí lo aceptaban).
 */
type Fila = Record<string, unknown> & {
  id: string;
  email: string;
  name: string;
  role: string;
  created_at: string;
  password_hash: string | null;
  revoked_at: string | null;
};

/**
 * Base mínima con la tabla `committee_members`. Imita solo las consultas que
 * usan las funciones de propietario; basta para comprobar el contrato.
 */
function dbConMiembros() {
  const filas: Fila[] = [];
  const db: Db = {
    execute: async (stmt: { sql: string; args?: readonly unknown[] }) => {
      const sql = stmt.sql.replace(/\s+/g, ' ').trim();
      const a = stmt.args ?? [];

      if (sql.startsWith('SELECT id FROM committee_members')) {
        return { rows: filas.filter((f) => f.email === String(a[0])), rowsAffected: 1 };
      }
      if (sql.startsWith('SELECT id, name, password_hash, revoked_at')) {
        return { rows: filas.filter((f) => f.email === String(a[0])), rowsAffected: 1 };
      }
      if (sql.startsWith('INSERT INTO committee_members')) {
        /*
         * Orden real de columnas:
         * (id, email, name, role, created_at, password_hash)
         */
        filas.push({
          id: String(a[0]),
          email: String(a[1]),
          name: String(a[2]),
          role: 'admin',
          created_at: String(a[3]),
          password_hash: String(a[4]),
          revoked_at: null,
        });
        return { rows: [], rowsAffected: 1 };
      }
      if (sql.startsWith('UPDATE committee_members')) {
        const f = filas.find((x) => x.email === String(a[2]));
        if (f) {
          f.name = String(a[0]);
          f.role = 'admin';
          f.password_hash = String(a[1]);
          f.revoked_at = null;
        }
        return { rows: [], rowsAffected: 1 };
      }
      if (sql.startsWith('SELECT id, name, role, email, password_hash')) {
        /* `verificarPropietario` lista los administradores y compara nombre. */
        return { rows: filas.filter((f) => f.role === 'admin'), rowsAffected: 1 };
      }
      throw new Error(`consulta no prevista en el doble: ${sql}`);
    },
  };
  return { db, filas };
}

describe('cuenta de propietario: alta', () => {
  let entorno: ReturnType<typeof dbConMiembros>;

  beforeEach(() => {
    entorno = dbConMiembros();
  });

  it('sin fila, no hay cuenta', async () => {
    expect(await cuentaPropietario(entorno.db)).toBeNull();
  });

  it('se crea con rol admin y correo interno', async () => {
    const cuenta = await crearCuentaPropietario(entorno.db, 'Aissa', 'contrasenya-llarga-1');
    expect(cuenta.nombre).toBe('Aissa');
    expect(entorno.filas).toHaveLength(1);
    expect(entorno.filas[0]?.role).toBe('admin');
    expect(entorno.filas[0]?.email).toBe(EMAIL_PROPIETARIO);
  });

  it('la contraseña se guarda con scrypt, NUNCA en claro', async () => {
    await crearCuentaPropietario(entorno.db, 'Aissa', 'contrasenya-llarga-1');
    const guardado = entorno.filas[0]?.password_hash ?? '';
    expect(guardado).toMatch(/^scrypt\$/);
    expect(guardado).not.toContain('contrasenya-llarga-1');
  });

  it('rechaza contraseñas de menos de 12 caracteres', async () => {
    await expect(crearCuentaPropietario(entorno.db, 'Aissa', 'corta')).rejects.toThrow();
    expect(entorno.filas).toHaveLength(0);
  });

  it('rechaza nombres de menos de 2 caracteres', async () => {
    await expect(crearCuentaPropietario(entorno.db, 'A', 'contrasenya-llarga-1')).rejects.toThrow();
    expect(entorno.filas).toHaveLength(0);
  });

  it('es idempotente: la segunda vez actualiza, no duplica', async () => {
    await crearCuentaPropietario(entorno.db, 'Aissa', 'contrasenya-llarga-1');
    await crearCuentaPropietario(entorno.db, 'Aissa Pérez', 'contrasenya-llarga-2');
    expect(entorno.filas).toHaveLength(1);
    expect(entorno.filas[0]?.name).toBe('Aissa Pérez');
  });
});

describe('cuenta de propietario: entrada', () => {
  it('entra con el nombre y la contraseña correctos', async () => {
    const { db } = dbConMiembros();
    const creada = await crearCuentaPropietario(db, 'Aissa', 'contrasenya-llarga-1');
    const sesion = await verificarPropietario(db, 'Aissa', 'contrasenya-llarga-1');
    expect(sesion?.memberId).toBe(creada.memberId);
    expect(sesion?.nombre).toBe('Aissa');
  });

  it('el nombre no distingue mayúsculas ni espacios de más', async () => {
    const { db } = dbConMiembros();
    await crearCuentaPropietario(db, 'Aissa', 'contrasenya-llarga-1');
    expect(await verificarPropietario(db, '  aissa  ', 'contrasenya-llarga-1')).not.toBeNull();
  });

  it('con la contraseña mal devuelve null', async () => {
    const { db } = dbConMiembros();
    await crearCuentaPropietario(db, 'Aissa', 'contrasenya-llarga-1');
    expect(await verificarPropietario(db, 'Aissa', 'contrasenya-llarga-2')).toBeNull();
  });

  it('con el nombre mal devuelve null aunque la contraseña sea correcta', async () => {
    const { db } = dbConMiembros();
    await crearCuentaPropietario(db, 'Aissa', 'contrasenya-llarga-1');
    expect(await verificarPropietario(db, 'Otra persona', 'contrasenya-llarga-1')).toBeNull();
  });

  it('sin cuenta, cualquier intento devuelve null (no lanza)', async () => {
    const { db } = dbConMiembros();
    expect(await verificarPropietario(db, 'Aissa', 'contrasenya-llarga-1')).toBeNull();
  });
});

describe('endpoint de alta: solo la primera vez', () => {
  const src = readFileSync('src/pages/api/admin/crear-propietari.ts', 'utf8');

  it('comprueba que NO exista la cuenta antes de crearla', () => {
    expect(src).toMatch(/cuentaPropietario\(db\)\) !== null/);
  });

  it('exige el token CSRF contra la cookie', () => {
    expect(src).toMatch(/CSRF_COOKIE/);
    expect(src).toMatch(/enviado !== esperado/);
  });

  it('comprueba Origin y limita intentos por IP', () => {
    expect(src).toMatch(/originAllowed/);
    expect(src).toMatch(/await consume\(/);
    /* Scope propio: el alta y la entrada no comparten cupo. */
    expect(src).toMatch(/scope: 'admin_owner_signup'/);
  });

  it('exige 12 caracteres en el servidor, no solo en el HTML', () => {
    expect(src).toMatch(/z\.string\(\)\.min\(12\)/);
  });
});

describe('endpoint de entrada: contraseña y sesión con nombre', () => {
  const src = readFileSync('src/pages/api/admin/entrar-propietario.ts', 'utf8');

  it('limita los intentos ANTES de verificar la contraseña', () => {
    const limite = src.indexOf('await consume(');
    const verifica = src.indexOf('verificarPropietario(');
    expect(limite).toBeGreaterThan(-1);
    expect(verifica).toBeGreaterThan(limite);
  });

  it('devuelve la MISMA respuesta para nombre mal y contraseña mal', () => {
    /*
     * Todos los fallos de credenciales apuntan a la misma dirección, definida
     * UNA sola vez en la constante FALLO: si alguien la separa en dos mensajes
     * distintos, este test lo dice antes que un atacante.
     */
    expect(src).toMatch(/const FALLO = \{ error: '1', mode: 'owner' \}/);
    const usos = src.match(/FALLO\.error/g) ?? [];
    expect(usos.length).toBe(2);
    expect(src).not.toMatch(/\?error=1&mode=owner/);
  });

  it('la sesión viaja con memberId (puede aprobar y gestionar)', () => {
    expect(src).toMatch(/createSessionForMember\(db, cuenta\.memberId\)/);
  });

  it('escapa el idioma: solo /ca o /es', () => {
    expect(src).toMatch(/campos\['lang'\] === 'es' \? 'es' : 'ca'/);
  });
});

describe('las dos pantallas ofrecen el alta y la entrada por nombre', () => {
  for (const pagina of ['src/pages/ca/admin.astro', 'src/pages/es/admin.astro']) {
    it(`${pagina} tiene los dos formularios`, () => {
      const src = readFileSync(pagina, 'utf8');
      expect(src).toContain('action="/api/admin/crear-propietari"');
      expect(src).toContain('action="/api/admin/entrar-propietario"');
    });

    it(`${pagina} esconde el alta cuando la cuenta ya existe`, () => {
      const src = readFileSync(pagina, 'utf8');
      expect(src).toMatch(/\{!HAY_PROPIETARIO \?/);
    });
  }
});

/*
 * ══════════════════════════════════════════════════════════════════════════
 * LOS TRES FALLOS QUE SE COLARON EN LAS PRUEBAS DE NAVEGADOR
 * ══════════════════════════════════════════════════════════════════════════
 * Ninguno de los tres lo detectaba un test unitario, y los tres dejaban el
 * panel inservible de una forma que parecía «no haber entrado»:
 *
 *   1. `cookies.join(', ')` fundía las dos cabeceras `Set-Cookie` en una. El
 *      navegador descarta la segunda: se perdía la sesión.
 *   2. La página de miembros leía `?member=` y el endpoint redirigía con
 *      `?members=`: la acción se hacía y el aviso no salía nunca.
 *   3. Todas las redirecciones de miembros iban a la PORTADA del panel, así que
 *      el aviso no se pintaba ni aunque el parámetro coincidiera.
 */

describe('una cabecera Set-Cookie por cookie (la sesión se perdía)', () => {
  const endpoints = [
    'src/pages/api/admin/login.ts',
    'src/pages/api/admin/enter.ts',
    'src/pages/api/admin/logout.ts',
    'src/pages/api/admin/entrar-propietario.ts',
    'src/pages/api/admin/crear-propietari.ts',
  ];

  for (const archivo of endpoints) {
    it(`${archivo.split('/').pop()} NO pega cookies con comas`, () => {
      const src = readFileSync(archivo, 'utf8');
      /*
       * Se busca la LLAMADA (`headers['set-cookie'] = ... join(`), no la
       * mención en el comentario que explica el fallo: el comentario también
       * escribe `cookies.join(', ')` y daba un falso positivo.
       */
      expect(src).not.toMatch(/\['set-cookie'\]\s*=\s*[^;]*\.join\(/);
      expect(src).toMatch(/headers\.append\('set-cookie'/);
    });
  }
});

describe('los avisos de miembros llegan a la pantalla', () => {
  const endpoint = readFileSync('src/pages/api/admin/members.ts', 'utf8');
  const pagina = readFileSync('src/pages/ca/admin/membres.astro', 'utf8');

  it('el endpoint redirige a la PÁGINA DE MIEMBROS, no a la portada', () => {
    /* Un aviso en `?members=added` en la portada no lo pinta nadie. */
    expect(endpoint).not.toMatch(/redirect\('\/ca\/admin\/\?members=/);
    expect(endpoint).toMatch(/redirect\('\/ca\/admin\/membres\/\?members=/);
  });

  it('el parámetro se llama igual en los dos lados: `members`', () => {
    expect(endpoint).toMatch(/\/ca\/admin\/membres\/\?members=/);
    expect(pagina).toMatch(/searchParams\.get\('members'\)/);
    expect(pagina).not.toMatch(/searchParams\.get\('member'\)/);
  });
});

describe('el aviso de error de la entrada por nombre no depende de la emergencia', () => {
  for (const pagina of ['src/pages/ca/admin.astro', 'src/pages/es/admin.astro']) {
    it(`${pagina.split('/').slice(-1)[0]} lo ata a modoPropietario`, () => {
      const src = readFileSync(pagina, 'utf8');
      expect(src).toMatch(/const errorPropietario = errorLogin && modoPropietario/);
      /* Antes: `errorConContrasena && modoPropietario`, y sin contraseña de
         emergencia creada el fallo no mostraba nada. */
      expect(src).not.toMatch(/errorConContrasena && modoPropietario/);
    });
  }
});
