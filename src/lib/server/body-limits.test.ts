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

describe('un error de CONFIGURACIÓN no puede llegar como 500 al visitante', () => {
  /*
   * DEFECTO ENCONTRADO EN LA REVISIÓN LÍNEA A LÍNEA
   *
   * `verifyTurnstile` LANZA `TurnstileConfigError` cuando falta
   * `TURNSTILE_SECRET_KEY`. Es lo correcto (falla cerrado), pero `/api/contact`
   * y `/api/subscribe` lo llamaban sin capturar: el visitante recibía un 500
   * con la traza del servidor en lugar de «no disponible».
   *
   * Y no era un caso raro: hoy esa clave NO está configurada (el propio build
   * lo avisa), así que era el camino normal del formulario de contacto.
   *
   * La invariante: quien llame a `verifyTurnstile` tiene que distinguir el
   * error de configuración y devolver 503.
   */
  for (const endpoint of [
    'src/pages/api/contact.ts',
    'src/pages/api/subscribe.ts',
    'src/pages/api/chat.ts',
  ]) {
    it(`${endpoint} captura TurnstileConfigError y responde 503`, () => {
      const src = readFileSync(endpoint, 'utf8');
      expect(src).toContain('TurnstileConfigError');
      expect(src).toMatch(/catch\s*\([^)]*\)\s*\{[\s\S]{0,200}TurnstileConfigError/);
      expect(src).toMatch(/service_unavailable[\s\S]{0,40}503|503[\s\S]{0,80}service_unavailable/);
    });
  }
});

describe('invariante: nadie llama a verifyTurnstile sin capturar el error', () => {
  /*
   * Este test recorre TODOS los endpoints, no una lista escrita a mano. El
   * defecto apareció tres veces (contact, subscribe, chat) porque cada
   * endpoint se escribió copiando el anterior. Si mañana se añade un cuarto
   * formulario, esta comprobación lo caza sin que nadie se acuerde.
   */
  it('todo el que verifica el captcha distingue el fallo de configuración', () => {
    const culpables = endpoints()
      .filter((f) => readFileSync(f, 'utf8').includes('verifyTurnstile('))
      .filter((f) => !readFileSync(f, 'utf8').includes('TurnstileConfigError'));
    expect(culpables).toEqual([]);
  });
});
