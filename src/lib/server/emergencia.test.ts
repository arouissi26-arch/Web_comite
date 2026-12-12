/**
 * emergencia.test.ts — GUARDIA DE LA CONTRASEÑA DE EMERGENCIA.
 *
 * QUÉ PASÓ
 * El panel ofrecía «Acceso de emergencia con contraseña». Al escribirla y
 * pulsar, no entraba nadie y NO SE DECÍA NADA: el servidor devolvía
 * `/ca/admin/?error=1` y la página no leía ese parámetro. Silencio absoluto.
 *
 * LA CAUSA DE FONDO
 * La contraseña solo se podía crear con `npm run admin:hash`, un script de
 * terminal, y su hash se pegaba a mano en Vercel. Quien no usa la terminal
 * —exactamente quien usa este panel— no podía configurarla nunca. El campo
 * existía, se rellenaba, y no había nada con lo que compararlo.
 *
 * LO QUE SE BLINDA AQUÍ
 *   1. La contraseña se puede crear DESDE EL PANEL (ruta propia) y se guarda
 *      hasheada en `settings`, nunca en claro.
 *   2. La primera vez no necesita sesión, pero SÍ token CSRF. Después, para
 *      cambiarla, hace falta ser administrador.
 *   3. Sin contraseña configurada, el login falla CERRADO.
 *   4. Los fallos se DICEN: `?error=1` y `?pass=` se pintan como avisos.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const leer = (ruta: string): string => readFileSync(join(process.cwd(), ruta), 'utf8');

describe('la contraseña de emergencia se crea desde el panel', () => {
  const endpoint = leer('src/pages/api/admin/contrasenya.ts');

  it('existe la ruta que crea la contraseña', () => {
    expect(endpoint).toMatch(/guardarContrasenaDeEmergencia/);
  });

  it('exige CSRF en la primera vez', () => {
    expect(endpoint).toMatch(/CSRF_COOKIE/);
    expect(endpoint).toMatch(/enviado !== cookie/);
  });

  it('después de la primera vez, exige sesión', () => {
    expect(endpoint).toMatch(/verifySession/);
    expect(endpoint).toMatch(/role.*admin|admin.*role/s);
  });

  it('pide 12 caracteres como mínimo, en los dos campos', () => {
    expect(endpoint).toMatch(/min\(12\)/);
    expect(endpoint).toMatch(/password2/);
  });

  it('no guarda la contraseña en claro: guarda el hash', () => {
    const auth = leer('src/lib/server/admin-auth.ts');
    expect(auth).toMatch(/guardarContrasenaDeEmergencia[\s\S]{0,400}hashPassword/);
    /* La contraseña en claro no aparece en ninguna sentencia SQL. */
    expect(auth).not.toMatch(/INSERT INTO settings[\s\S]{0,200}\bpassword\b/);
  });
});

describe('el login usa el hash efectivo (entorno o base)', () => {
  const login = leer('src/pages/api/admin/login.ts');

  it('ya no depende solo de ADMIN_PASSWORD_HASH', () => {
    expect(login).toMatch(/verificarContrasenaDeEmergencia/);
  });

  it('sin contraseña configurada, falla cerrado', () => {
    const auth = leer('src/lib/server/admin-auth.ts');
    expect(auth).toMatch(/if \(!hash\) return false/);
  });

  it('la variable de entorno sigue teniendo prioridad', () => {
    const auth = leer('src/lib/server/admin-auth.ts');
    const entorno = auth.indexOf("process.env['ADMIN_PASSWORD_HASH']");
    const base = auth.indexOf('FROM settings WHERE key');
    expect(entorno).toBeGreaterThan(-1);
    expect(base).toBeGreaterThan(entorno);
  });
});

describe('los fallos se dicen, no se callan', () => {
  const ca = leer('src/pages/ca/admin.astro');
  const es = leer('src/pages/es/admin.astro');

  it('el panel lee ?error=1 y lo muestra', () => {
    for (const fuente of [ca, es]) {
      expect(fuente).toMatch(/searchParams\.get\('error'\) === '1'/);
      expect(fuente).toMatch(/errorConContrasena/);
    }
  });

  it('el panel lee el resultado de crear la contraseña (?pass=)', () => {
    for (const fuente of [ca, es]) {
      expect(fuente).toMatch(/rawPass/);
      expect(fuente).toMatch(/passState/);
    }
  });

  it('cuando no hay contraseña, se explica en vez de pedirla', () => {
    for (const fuente of [ca, es]) {
      expect(fuente).toMatch(/hayContrasena \? \(/);
      expect(fuente).toMatch(/\/api\/admin\/contrasenya/);
    }
  });

  it('el login vuelve al idioma desde el que se entró', () => {
    expect(leer('src/pages/api/admin/login.ts')).toMatch(/lang/);
    expect(ca).toMatch(/name="lang" value="ca"/);
    expect(es).toMatch(/name="lang" value="es"/);
  });
});
