/**
 * site-url.test.ts — la dirección del sitio es UNA y no puede ser basura.
 *
 * EL FALLO QUE ORIGINÓ ESTO (dos, encadenados)
 *
 * 1. El build moría en Vercel con «! Invalid URL». `PUBLIC_SITE_URL` estaba
 *    definida pero vacía (o sin `https://`). `process.env.X ?? 'defecto'` sólo
 *    cae al defecto si la variable NO EXISTE: una variable vacía ES un valor.
 *
 * 2. Y aunque el build pasara, el panel habría respondido 403 a todo:
 *    `originAllowed()` comparaba con `process.env['SITE_URL'] ?? ''`. Sin esa
 *    variable, el origen esperado era `''` y ninguna petición encajaba. El
 *    usuario veía un formulario que no hacía nada, sin ningún error.
 *
 * Lo que se comprueba aquí:
 *   · Valores malos NO rompen nada y NO se inventan dominios.
 *   · Sin configuración, se usa la URL real de Vercel.
 *   · Los enlaces del correo son absolutos o no se mandan.
 */
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { absoluteUrl, expectedOrigin, siteUrl } from './site-url';

const GUARDAR = { ...process.env };

beforeEach(() => {
  delete process.env['SITE_URL'];
  delete process.env['PUBLIC_SITE_URL'];
  delete process.env['VERCEL_URL'];
});

afterEach(() => {
  process.env = { ...GUARDAR };
});

describe('siteUrl() no acepta basura', () => {
  it.each(['', '   ', 'web-comite.vercel.app', 'no soy una url', 'ftp://x.com'])(
    '«%s» no es una dirección usable → null',
    (value) => {
      process.env['SITE_URL'] = value;
      expect(siteUrl()).toBeNull();
    },
  );

  it('una URL buena se devuelve sin barra final', () => {
    process.env['SITE_URL'] = 'https://web-comite.vercel.app/';
    expect(siteUrl()).toBe('https://web-comite.vercel.app');
  });

  it('quita espacios de alrededor (pegados desde Vercel)', () => {
    process.env['SITE_URL'] = '  https://web-comite.vercel.app  ';
    expect(siteUrl()).toBe('https://web-comite.vercel.app');
  });
});

describe('la cadena de respaldo', () => {
  it('SITE_URL manda sobre PUBLIC_SITE_URL', () => {
    process.env['SITE_URL'] = 'https://real.vercel.app';
    process.env['PUBLIC_SITE_URL'] = 'https://otra.vercel.app';
    expect(siteUrl()).toBe('https://real.vercel.app');
  });

  it('si SITE_URL es basura, se usa PUBLIC_SITE_URL', () => {
    process.env['SITE_URL'] = '';
    process.env['PUBLIC_SITE_URL'] = 'https://buena.vercel.app';
    expect(siteUrl()).toBe('https://buena.vercel.app');
  });

  it('sin nada configurado, se usa la URL real de Vercel', () => {
    /* Vercel pone VERCEL_URL sola. Su valor NO lleva protocolo. */
    process.env['VERCEL_URL'] = 'web-comite-abc123.vercel.app';
    expect(siteUrl()).toBe('https://web-comite-abc123.vercel.app');
  });

  it('sin nada de nada, null (y quien lo use debe abortar con un error)', () => {
    expect(siteUrl()).toBeNull();
  });
});

describe('el control de origen deja de bloquear todo', () => {
  it('con la URL de Vercel, el origen esperado NO está vacío', () => {
    /*
     * ESTE ERA EL BLOQUEO. `originAllowed()` comparaba con `''` y devolvía
     * false siempre: el panel entero daba 403.
     */
    process.env['VERCEL_URL'] = 'web-comite-abc123.vercel.app';
    expect(expectedOrigin()).toBe('https://web-comite-abc123.vercel.app');
    expect(expectedOrigin()).not.toBe('');
  });

  it('sin configuración sigue siendo null: se falla cerrado', () => {
    expect(expectedOrigin()).toBeNull();
  });
});

describe('los enlaces del correo', () => {
  it('son absolutos', () => {
    process.env['SITE_URL'] = 'https://web-comite.vercel.app';
    expect(absoluteUrl('/api/admin/enter?t=abc')).toBe(
      'https://web-comite.vercel.app/api/admin/enter?t=abc',
    );
  });

  it('sin sitio, null: mejor no mandar el correo que mandar un enlace roto', () => {
    /* Antes salía `/api/admin/enter?t=…` — una ruta relativa dentro de un
       correo, que no lleva a ninguna parte. El miembro se quedaba fuera. */
    expect(absoluteUrl('/api/admin/enter?t=abc')).toBeNull();
  });

  it('acepta rutas sin barra inicial', () => {
    process.env['SITE_URL'] = 'https://x.vercel.app';
    expect(absoluteUrl('api/x')).toBe('https://x.vercel.app/api/x');
  });
});
