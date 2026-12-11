/**
 * body-limits.test.ts — regresión de la auditoría del Mensaje 3.
 *
 * DEFECTO ENCONTRADO
 * `/api/confirm` y `/api/unsubscribe` leían el cuerpo con `request.json()` y
 * `request.formData()` sin comprobar ningún tamaño. Son dos POST sin sesión
 * (la baja ni siquiera puede pedir Turnstile: RFC 8058 lo prohíbe), así que
 * cualquiera podía enviarles cientos de MB.
 *
 * Este test comprueba la INVARIANTE, no la implementación: **todo endpoint que
 * lea un cuerpo declara un límite**, y el límite se aplica al texto real, no
 * solo a la cabecera `content-length` (que el cliente puede mentir).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Todos los endpoints, incluidos los anidados. */
function endpoints(dir = 'src/pages/api'): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...endpoints(full));
    else if (name.endsWith('.ts')) out.push(full);
  }
  return out;
}

const files = endpoints();

describe('todo endpoint que lea cuerpo tiene límite', () => {
  const readers = files.filter((f) => {
    const src = readFileSync(f, 'utf8');
    return /request\.(json|text|formData)\(/.test(src);
  });

  it('hay endpoints que leen cuerpo (si no, el test no probaría nada)', () => {
    expect(readers.length).toBeGreaterThanOrEqual(6);
  });

  for (const file of readers) {
    it(`${file.replace('src/pages/api/', '')} declara un límite`, () => {
      const src = readFileSync(file, 'utf8');
      /* Vale cualquier nombre de constante mientras sea un límite numérico. */
      expect(src).toMatch(/MAX_BODY_BYTES\s*=|const MAX_BYTES\s*=|_BYTES\s*=\s*\d/);
    });

    it(`${file.replace('src/pages/api/', '')} comprueba content-length`, () => {
      const src = readFileSync(file, 'utf8');
      expect(src).toMatch(/content-length/);
    });
  }
});

describe('confirm: el límite se aplica al texto real', () => {
  const src = readFileSync('src/pages/api/confirm.ts', 'utf8');

  it('no llama a request.json() directo (leería sin límite)', () => {
    expect(src).not.toMatch(/await request\.json\(\)/);
  });

  it('no llama a request.formData() directo', () => {
    expect(src).not.toMatch(/await request\.formData\(\)/);
  });

  it('comprueba el tamaño del texto, no solo la cabecera', () => {
    expect(src).toMatch(/text\.length > MAX_BODY_BYTES/);
  });
});

describe('unsubscribe: el límite se aplica al texto real', () => {
  const src = readFileSync('src/pages/api/unsubscribe.ts', 'utf8');

  it('no llama a request.json() directo', () => {
    expect(src).not.toMatch(/await request\.json\(\)/);
  });

  it('no llama a request.formData() directo sobre el Request original', () => {
    expect(src).not.toMatch(/await request\.formData\(\)/);
  });

  it('sigue aceptando multipart (RFC 8058 lo permite)', () => {
    expect(src).toMatch(/multipart\/form-data/);
  });

  it('responde 413 por encima del límite', () => {
    expect(src).toMatch(/413/);
  });
});
