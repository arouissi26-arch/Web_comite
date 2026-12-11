/**
 * pii-sanitizer.test.ts — los patrones que de verdad aparecen en un aula.
 *
 * Se prueban los casos del contrato (DNI 12345678Z, NIE X1234567L) y, sobre
 * todo, los falsos negativos: frases reales donde alguien se identifica sin
 * decir «me llamo».
 */
import { describe, expect, it } from 'vitest';
import { isValidDni, isValidNie, normalizeTheme, sanitize } from './pii-sanitizer';

describe('DNI (módulo 23)', () => {
  it('acepta 12345678Z', () => {
    expect(isValidDni('12345678Z')).toBe(true);
    expect(isValidDni('12345678z')).toBe(true);
  });

  it('rechaza letra incorrecta', () => {
    expect(isValidDni('12345678A')).toBe(false);
  });

  it('rechaza longitudes raras', () => {
    expect(isValidDni('1234567Z')).toBe(false);
    expect(isValidDni('123456789Z')).toBe(false);
    expect(isValidDni('abcdefghZ')).toBe(false);
  });
});

describe('NIE (X/Y/Z)', () => {
  it('acepta X1234567L', () => {
    expect(isValidNie('X1234567L')).toBe(true);
  });

  it('rechaza letra incorrecta', () => {
    expect(isValidNie('X1234567A')).toBe(false);
  });

  it('rechaza prefijo no válido', () => {
    expect(isValidNie('A1234567L')).toBe(false);
  });
});

describe('redacción de datos personales', () => {
  it('redacta un correo dentro de una frase', () => {
    const r = sanitize('Escriu-me a laura.martinez@gmail.com si vols');
    expect(r.text).not.toContain('laura.martinez');
    expect(r.text).toContain('[dada]');
    expect(r.redacted).toContain('email');
    expect(r.safe).toBe(false);
  });

  it('redacta una URL', () => {
    const r = sanitize('Mira https://instagram.com/alguien/p/123 a veure');
    expect(r.text).not.toContain('instagram.com');
    expect(r.redacted).toContain('url');
  });

  it('redacta un móvil con prefijo y separadores', () => {
    for (const phone of ['+34 612 345 678', '612345678', '612-345-678', '0034 612 34 56 78']) {
      const r = sanitize(`Truca'm al ${phone} quan puguis`);
      expect(r.text, phone).not.toMatch(/612\s?345\s?678|612345678/);
      expect(r.redacted, phone).toContain('phone');
    }
  });

  it('redacta un fijo de Barcelona', () => {
    const r = sanitize('El número del centre és 933 571 554');
    expect(r.text).not.toContain('933');
    expect(r.redacted).toContain('phone');
  });

  it('NO redacta números que no son teléfonos', () => {
    const r = sanitize('La vaga és el 11 de març del 2027 a les 08:00');
    expect(r.text).toContain('11');
    expect(r.text).toContain('2027');
    expect(r.text).toContain('08:00');
    expect(r.redacted).toHaveLength(0);
    expect(r.safe).toBe(true);
  });

  it('redacta un DNI en medio de una frase', () => {
    const r = sanitize('El meu DNI és 12345678Z i el del meu germà 87654321X');
    expect(r.text).not.toContain('12345678Z');
    expect(r.redacted).toContain('dni');
  });

  it('redacta un DNI que no valida (mejor de más que de menos)', () => {
    const r = sanitize('mira 12345678A');
    expect(r.text).not.toContain('12345678A');
    expect(r.redacted).toContain('dni');
  });

  it('redacta un NIE', () => {
    const r = sanitize('sóc X1234567L de 4t');
    expect(r.text).not.toContain('X1234567L');
    expect(r.redacted).toContain('nie');
  });

  it('redacta un handle', () => {
    const r = sanitize('segueix-me @laurita_23 si vols');
    expect(r.text).not.toContain('laurita_23');
    expect(r.redacted).toContain('handle');
  });

  it('redacta un nombre en contexto', () => {
    for (const phrase of [
      'em dic Marta Puig i vull saber si',
      'soc la Nerea del 3r B',
      'sóc en Joan',
      'me llamo Lucía Fernández',
      'soy Alejandro',
    ]) {
      const r = sanitize(phrase);
      expect(r.redacted, phrase).toContain('name');
      expect(r.text, phrase).not.toMatch(/Marta|Nerea|Joan|Lucía|Alejandro/);
    }
  });

  it('no destroza frases sin datos personales', () => {
    const r = sanitize('Quins dies hi ha vaga i com es justifica una absència?');
    expect(r.safe).toBe(true);
    expect(r.text).toContain('vaga');
  });

  it('normaliza Unicode antes de buscar (fullwidth no esquiva)', () => {
    const r = sanitize('ＥＳＣＲＩＵ－ＭＥ　Ａ　ｌａｕｒａ＠ｇｍａｉｌ．ｃｏｍ'.normalize('NFKC'));
    expect(r.redacted).toContain('email');
  });

  it('marca como no segura una duda con curso y grupo', () => {
    const r = sanitize('a 3r B ens han dit que no cal justificant');
    expect(r.safe).toBe(false);
    expect(r.redacted).toContain('name');
  });
});

describe('normalizeTheme', () => {
  it('agrupa dos formas de preguntar lo mismo', () => {
    const a = normalizeTheme('Quins dies hi ha vaga?');
    const b = normalizeTheme('quins dies hi ha de vaga');
    expect(a).toBe(b);
  });

  it('no guarda la frase: devuelve un tema corto', () => {
    const theme = normalizeTheme(
      'Em dic Marta del 3r B i vull saber si el justificant el firma el tutor',
    );
    expect(theme.split(' ').length).toBeLessThanOrEqual(3);
    expect(theme).not.toContain('marta');
  });

  it('quita acentos y signos', () => {
    expect(normalizeTheme('¿A qué hora és la concentració?')).toMatch(/^[a-z0-9 ]+$/);
  });
});
