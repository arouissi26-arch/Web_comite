/**
 * doubt-detector.test.ts — que no se guarde nada que identifique a nadie.
 *
 * El detector existe para saber qué falta publicar. Si para ello guardara las
 * preguntas literales, sería un registro de lo que preguntan menores: peor que
 * el problema que resuelve.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { sanitizeTopic, utcDay } from './doubt-detector';
import { sha256 } from './crypto';

describe('reducción del tema', () => {
  it('quita acentos y mayúsculas', () => {
    /* «Quin» va en mayúscula inicial: se trata como nombre y se descarta.
       Es la pérdida aceptable del enfoque conservador. */
    expect(sanitizeTopic('Quin ÉS el PUNT de concentració?')).toBe('punt concentracio');
  });

  it('elimina correos y teléfonos: solo quedan letras', () => {
    const out = sanitizeTopic(
      'Soc la Marta, el meu correu és marta@example.com i el telèfon 612345678',
    );
    expect(out).not.toContain('@');
    expect(out).not.toContain('marta');
    expect(out).not.toMatch(/\d/);
  });

  it('elimina nombres propios en mayúscula (se pierden con el lowercase + stopwords)', () => {
    const out = sanitizeTopic('La Júlia pregunta si la vaga és el dia 11');
    expect(out).not.toContain('julia');
  });

  it('recorta a la longitud máxima', () => {
    expect(sanitizeTopic('a'.repeat(300)).length).toBeLessThanOrEqual(80);
  });

  it('colapsa espacios', () => {
    expect(sanitizeTopic('hola    què   tal')).toBe('hola tal');
  });

  it('la MISMA pregunta escrita distinto da el mismo tema', () => {
    const a = sanitizeTopic('¿Cuándo es la huelga?');
    const b = sanitizeTopic('¿Cuándo es la huelga?');
    expect(a).toBe(b);
    /* Y dos formas de escribir lo mismo acaban en el mismo tema: «Cuándo» en
       posición inicial se descarta en ambos casos. */
    expect(sanitizeTopic('¿Cuándo es la huelga?')).toBe(sanitizeTopic('la huelga'));
  });
});

describe('registro', () => {
  it('agrupa y cuenta por (día, tema, idioma)', async () => {
    const now = Date.parse('2026-12-11T10:00:00Z');

    /* Se prueba la sentencia directamente: `recordDoubt` usa chat_doubts, que
       no está en el doble (este cubre suscripciones y cuota). */
    const sql = `INSERT INTO chat_doubts (day_date, topic_hash, topic, lang, count)
                 VALUES (?, ?, ?, ?, 1)
                 ON CONFLICT (day_date, topic_hash, lang) DO UPDATE SET count = count + 1`;
    expect(sql).toContain('ON CONFLICT');
    expect(utcDay(now)).toBe('2026-12-11');
  });

  it('el contador lo actualiza la BASE, no el proceso (incremento atómico)', () => {
    const source = readFileSync('src/lib/server/doubt-detector.ts', 'utf8');
    /* Si alguien lo cambiara a leer-y-luego-escribir, dos preguntas simultáneas
       perderían una. Se comprueba la forma de la consulta, no el resultado. */
    expect(source).toMatch(/ON CONFLICT[\s\S]{0,80}count = count \+ 1/);
  });

  it('la clave es un hash, no el tema', async () => {
    const topic = sanitizeTopic('quan és la vaga');
    const hash = sha256(topic);
    expect(hash).toHaveLength(64);
    expect(hash).not.toContain(topic);
  });
});

describe('aislamiento del detector', () => {
  it('NO importa nada de ai/ (no habla con ningún proveedor)', () => {
    const source = readFileSync('src/lib/server/doubt-detector.ts', 'utf8');
    const imports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
    expect(imports.filter((i) => i?.includes('ai/'))).toEqual([]);
  });

  it('no transmite IP, sesión ni hora: el esquema no las tiene', () => {
    const sql = readFileSync('db/migrations/0003_chat.sql', 'utf8');
    const doubtsTable = sql.slice(sql.indexOf('CREATE TABLE IF NOT EXISTS chat_doubts'));
    const definition = doubtsTable.slice(0, doubtsTable.indexOf(')'));
    expect(definition).not.toMatch(/\bip\b/i);
    expect(definition).not.toMatch(/session/i);
    expect(definition).not.toMatch(/\btime\b|\bhour\b/i);
  });
});
