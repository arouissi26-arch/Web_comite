/**
 * admin-endpoints.test.ts — regresión de la auditoría del Mensaje 3.
 *
 * DEFECTO ENCONTRADO
 * El panel enlazaba a `/api/admin/login`, `/api/admin/logout` y
 * `/api/admin/toggle`. Los tres devolvían 404: no existían. El panel era
 * inutilizable — no se podía entrar, ni salir, ni apagar el chat.
 *
 * Estos tests comprueban el CONTRATO de cada endpoint, no su implementación:
 * que exista, que exija lo que debe y que no exija lo que no debe.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

const read = (f: string): string => readFileSync(f, 'utf8');

describe('los endpoints que el panel usa EXISTEN', () => {
  const requeridos = [
    'src/pages/api/admin/login.ts',
    'src/pages/api/admin/logout.ts',
    'src/pages/api/admin/toggle.ts',
    'src/pages/api/admin/comunicat/generate.ts',
  ];

  for (const file of requeridos) {
    it(`${file.replace('src/pages/api/', '/api/').replace('.ts', '')} existe`, () => {
      expect(existsSync(file)).toBe(true);
    });
  }

  it('no hay ningún formulario del panel apuntando a un endpoint inexistente', () => {
    for (const page of ['src/pages/ca/admin.astro', 'src/pages/es/admin.astro']) {
      const src = read(page);
      const actions = [...src.matchAll(/action="([^"]+)"/g)].map((m) => m[1] ?? '');
      for (const action of actions) {
        /* /api/admin/login → src/pages/api/admin/login.ts */
        const file = `src/pages${action}.ts`;
        expect(existsSync(file), `${page} apunta a ${action}, que no existe`).toBe(true);
      }
    }
  });
});

describe('login: el ÚNICO endpoint de admin sin sesión', () => {
  const src = read('src/pages/api/admin/login.ts');

  it('NO exige sesión previa (si no, nadie podría entrar)', () => {
    expect(src).not.toMatch(/verifySession/);
  });

  it('sí comprueba Origin', () => {
    expect(src).toMatch(/originAllowed/);
  });

  it('tiene rate limit ANTES de verificar la contraseña', () => {
    /* Se busca la LLAMADA (`await consume(`), no la mención en un comentario:
       el comentario de cabecera nombra la función y daba un falso negativo.
       La verificación vive ahora en `verificarContrasenaDeEmergencia`, que
       prueba el hash del entorno o el de la base; el orden importa igual. */
    const limitIdx = src.indexOf('await consume(');
    const verifyIdx = src.indexOf('await verificarContrasenaDeEmergencia(');
    expect(limitIdx).toBeGreaterThan(-1);
    expect(verifyIdx).toBeGreaterThan(-1);
    expect(limitIdx).toBeLessThan(verifyIdx);
  });

  it('usa scrypt en tiempo constante (a través de verifyPassword)', () => {
    /* El login ya no llama a `verifyPassword` directamente: lo hace
       `verificarContrasenaDeEmergencia`, que elige el hash (entorno o base) y
       usa la misma comparación en tiempo constante. Se comprueban las dos
       piezas, para que nadie cambie una y rompa la otra en silencio. */
    expect(src).toMatch(/verificarContrasenaDeEmergencia/);
    const auth = read('src/lib/server/admin-auth.ts');
    expect(auth).toMatch(
      /export async function verificarContrasenaDeEmergencia[\s\S]{0,300}verifyPassword\(/,
    );
  });

  it('falla CERRADO si no hay contraseña de emergencia configurada', () => {
    /* Antes solo miraba `ADMIN_PASSWORD_HASH` del entorno. Ahora la contraseña
       puede vivir en la base (creada desde el panel), pero SIN ninguna de las
       dos NADIE entra: eso es lo que se blinda aquí. */
    const auth = read('src/lib/server/admin-auth.ts');
    expect(auth).toMatch(/const hash = await hashDeEmergencia\(db\);/);
    expect(auth).toMatch(/if \(!hash\) return false;/);
  });

  it('la cookie es HttpOnly, Secure, SameSite=Strict, Path=/', () => {
    expect(src).toMatch(/'HttpOnly'/);
    expect(src).toMatch(/'Secure'/);
    expect(src).toMatch(/'SameSite=Strict'/);
    expect(src).toMatch(/Path=/);
  });

  it('responde no-store', () => {
    expect(src).toMatch(/no-store/);
  });

  it('no distingue contraseña mala de falta de configuración', () => {
    /* Un solo camino de fallo, para no filtrar el estado del sistema.
       `failure` recibe ahora el idioma (`failure(lang)`), pero sigue siendo
       UNA sola función y todos los rechazos pasan por ella. */
    const failures = [...src.matchAll(/return failure\(/g)].length;
    expect(failures).toBeGreaterThanOrEqual(3);
    /* Y no hay respuestas de error distintas para «mala» y «no configurada». */
    expect(src).not.toMatch(/no_configurada|sin_configurar/);
  });

  it('tiene límite de cuerpo', () => {
    expect(src).toMatch(/MAX_BODY_BYTES/);
  });
});

describe('logout: revoca de verdad', () => {
  const src = read('src/pages/api/admin/logout.ts');

  it('BORRA la fila de la sesión, no solo la cookie', () => {
    expect(src).toMatch(/DELETE FROM admin_sessions/);
  });

  it('exige sesión y Origin', () => {
    expect(src).toMatch(/verifySession/);
    expect(src).toMatch(/originAllowed/);
  });

  it('borra la cookie siempre', () => {
    expect(src).toMatch(/Max-Age=0/);
  });
});

describe('toggle: allowlist de claves y valores', () => {
  const src = read('src/pages/api/admin/toggle.ts');

  it('la clave está en una allowlist, no se acepta cualquier cosa', () => {
    expect(src).toMatch(/TOGGLES/);
    expect(src).toMatch(/key in TOGGLES/);
  });

  it('el valor también está restringido', () => {
    expect(src).toMatch(/TOGGLES\[key\]\.has/);
  });

  it('exige sesión y Origin', () => {
    expect(src).toMatch(/verifySession/);
    expect(src).toMatch(/originAllowed/);
  });

  it('no permite escribir claves arbitrarias en settings', () => {
    /* La clave que llega en el cuerpo NO se pasa a SQL sin pasar por TOGGLES. */
    const insert = src.slice(src.indexOf('INSERT INTO settings'));
    const keyGuard = src.indexOf('key in TOGGLES');
    expect(keyGuard).toBeGreaterThan(-1);
    expect(keyGuard).toBeLessThan(src.indexOf('INSERT INTO settings'));
    expect(insert).toContain('args: [key');
  });
});

describe('CSRF: obligatorio, y el panel puede cumplirlo', () => {
  const toggle = read('src/pages/api/admin/toggle.ts');
  const login = read('src/pages/api/admin/login.ts');
  const auth = read('src/lib/server/admin-auth.ts');

  it('toggle EXIGE el token (ya no es opcional)', () => {
    /* Regresión: antes era `csrf: z.string().optional()` y `if (csrf && ...)`.
       El panel no podía enviarlo porque `createSession` lo tiraba. */
    expect(toggle).toMatch(/csrf: z\.string\(\)\.min\(1\)/);
    expect(toggle).not.toMatch(/csrf: z\.string\(\)\.max\(200\)\.optional\(\)/);
    expect(toggle).toMatch(/if \(!\(await verifyCsrf\(/);
  });

  it('createSession DEVUELVE el token (si no, el panel no puede enviarlo)', () => {
    expect(auth).toMatch(/csrfToken: string/);
    expect(auth).toMatch(/csrfCookieName: string/);
    expect(auth).toMatch(/return \{[\s\S]*csrfToken,/);
  });

  it('login emite el token en una cookie HttpOnly aparte de la sesión', () => {
    expect(login).toMatch(/csrfCookieName/);
    expect(login).toMatch(/HttpOnly/);
    expect(login).toMatch(/SameSite=Strict/);
  });

  it('el panel pinta el token en el formulario de toggle', () => {
    for (const loc of ['ca', 'es']) {
      const page = read(`src/pages/${loc}/admin.astro`);
      expect(page, `${loc}/admin.astro no pinta el token`).toMatch(
        /name="csrf" value=\{csrfToken\}/,
      );
      expect(page).toMatch(/Astro\.cookies\.get\(CSRF_COOKIE\)/);
    }
  });

  it('logout borra TAMBIÉN la cookie del token', () => {
    const logout = read('src/pages/api/admin/logout.ts');
    expect(logout).toMatch(/CSRF_COOKIE=\\?;?.*Max-Age=0|clearedCsrf/);
  });
});
