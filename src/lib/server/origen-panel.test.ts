/**
 * origen-panel.test.ts — que los formularios del panel no vuelvan a dar 403.
 *
 * QUÉ PASÓ
 * El usuario intentó crear su cuenta y la web le dijo «No s'ha pogut crear la
 * compte» sin más. El servidor devolvía 403 antes de leer los datos: la
 * comprobación de `Origin` solo aceptaba el valor de `SITE_URL`.
 *
 *   · Si `SITE_URL` estaba a `https://cefa.cat` y se entraba por la URL de
 *     Vercel, no coincidía → 403 en TODOS los formularios del panel.
 *   · Si estaba mal escrita, lo mismo.
 *   · Si no estaba, y Vercel no ponía `VERCEL_URL`, lo mismo.
 *
 * El síntoma es indistinguible de «el botón no hace nada», y ningún test lo
 * cubría: los tests llamaban a `originAllowed` con un `SITE_URL` de prueba que
 * coincidía. Este archivo prueba el caso real.
 */
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { originAllowed } from './admin-auth';

/** Petición mínima como la que llega de un formulario del navegador. */
function peticion(headers: Record<string, string>): Request {
  return new Request('https://web-comite.vercel.app/api/admin/migrate', {
    method: 'POST',
    headers,
  });
}

const entorno = process.env;
beforeEach(() => {
  process.env = { ...entorno };
  delete process.env['SITE_URL'];
  delete process.env['PUBLIC_SITE_URL'];
  delete process.env['VERCEL_URL'];
});
afterEach(() => {
  process.env = entorno;
});

describe('el mismo anfitrión siempre vale', () => {
  it('acepta el origen real aunque SITE_URL apunte a otro dominio', () => {
    /*
     * ESTE es el caso que bloqueó al usuario: SITE_URL a un dominio, entrando
     * por otro. Antes: false. Ahora: el Host manda.
     */
    process.env['SITE_URL'] = 'https://cefa.cat';
    const ok = originAllowed(
      peticion({ host: 'web-comite.vercel.app', origin: 'https://web-comite.vercel.app' }),
    );
    expect(ok).toBe(true);
  });

  it('acepta la URL de preview de Vercel, cada despliegue con su host', () => {
    process.env['SITE_URL'] = 'https://cefa.cat';
    const ok = originAllowed(
      peticion({
        host: 'web-comite-abc123-arouissi.vercel.app',
        origin: 'https://web-comite-abc123-arouissi.vercel.app',
      }),
    );
    expect(ok).toBe(true);
  });

  it('acepta http en local (y https del mismo host)', () => {
    expect(
      originAllowed(peticion({ host: 'localhost:4321', origin: 'http://localhost:4321' })),
    ).toBe(true);
  });

  it('acepta por Referer cuando el navegador no manda Origin', () => {
    const ok = originAllowed(
      peticion({
        host: 'web-comite.vercel.app',
        referer: 'https://web-comite.vercel.app/ca/admin/',
      }),
    );
    expect(ok).toBe(true);
  });
});

describe('otro sitio sigue rechazado: esto no abre un agujero', () => {
  it('rechaza un origen ajeno que no es el anfitrión', () => {
    const ok = originAllowed(
      peticion({ host: 'web-comite.vercel.app', origin: 'https://sitio-malicioso.example' }),
    );
    expect(ok).toBe(false);
  });

  it('rechaza si no hay Origin ni Referer (no viene de un navegador)', () => {
    expect(originAllowed(peticion({ host: 'web-comite.vercel.app' }))).toBe(false);
  });

  it('rechaza un Referer de otro sitio', () => {
    const ok = originAllowed(
      peticion({ host: 'web-comite.vercel.app', referer: 'https://sitio-malicioso.example/x' }),
    );
    expect(ok).toBe(false);
  });

  it('rechaza si no hay ni Host ni SITE_URL (fail closed)', () => {
    expect(originAllowed(peticion({ origin: 'https://lo-que-sea.example' }))).toBe(false);
  });
});
