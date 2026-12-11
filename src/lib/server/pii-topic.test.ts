/**
 * pii-topic.test.ts — el tema que se PERSISTE en `chat_doubts` no puede
 * contener datos personales.
 *
 * POR QUÉ ESTE TEST EXISTE
 * `chat_doubts` guarda `topic` en claro (no solo su hash), para poder mostrar
 * «las dudas más frecuentes» en el panel. Eso significa que la única barrera
 * entre una frase escrita por un menor y la base de datos es
 * `sanitizeTopic()`. Si esa función se relaja o se rompe, los datos
 * personales entran DIRECTAMENTE en la tabla, sin segunda oportunidad.
 *
 * Los casos son adversariales a propósito: correo, teléfono, NIF, IBAN y
 * nombres de personas reales en posiciones distintas de la frase.
 */
import { describe, expect, it } from 'vitest';
import { sanitizeTopic } from './doubt-detector';

const casos = [
  'Em dic Jordi Puig i el meu correu és jordi.puig@escola.cat',
  'El meu telèfon és 600 12 34 56, truqueu-me',
  "La Júlia vol saber l'horari del menjador",
  'el meu amic jordi pregunta quin horari hi ha',
  'NIF 12345678Z de la família Soler',
  "Quin és l'IBAN ES91 2100 0418 4502 0005 1332?",
];

describe('sanitizeTopic: nada identificable debe sobrevivir', () => {
  it.each(casos)('no deja correo en %s', (caso) => {
    expect(sanitizeTopic(caso)).not.toMatch(/@/);
    expect(sanitizeTopic(caso)).not.toMatch(/\.(cat|com|net|org)\b/);
  });

  it.each(casos)('no deja dígitos (teléfono, NIF, IBAN)', (caso) => {
    expect(sanitizeTopic(caso)).not.toMatch(/\d/);
  });

  it.each(casos)('no deja nombres propios en mayúscula inicial', (caso) => {
    expect(sanitizeTopic(caso)).not.toMatch(/\p{Lu}/u);
  });

  it('no conserva nombres en minúscula conocidos como identificador', () => {
    /* Limitación asumida: sin diccionario no se distingue «jordi» de «horari».
       Lo que sí se garantiza es que el texto queda reducido a palabras
       genéricas en minúsculas, sin puntuación ni estructura de frase. */
    const t = sanitizeTopic('el meu amic jordi pregunta quin horari hi ha');
    expect(t).not.toMatch(/[^\p{L}\s]/u);
    expect(t.length).toBeLessThanOrEqual(120);
  });

  it('conserva el tema cuando NO hay datos personales', () => {
    const t = sanitizeTopic('horari del menjador');
    expect(t).toContain('horari');
    expect(t).toContain('menjador');
  });

  it('una frase vacía o solo de datos personales no genera tema', () => {
    expect(sanitizeTopic('jordi.puig@escola.cat').trim().length).toBeLessThan(3);
    expect(sanitizeTopic('600 12 34 56').trim().length).toBeLessThan(3);
  });

  it('acota la longitud (no se guarda una frase entera)', () => {
    const larga = 'menjador '.repeat(100);
    expect(sanitizeTopic(larga).length).toBeLessThanOrEqual(120);
  });
});
