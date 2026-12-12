/**
 * hero-contraste.test.ts — que la letra pequeña del cartel no se vuelva gris.
 *
 * QUÉ PASÓ
 * La unidad «dies» y las etiquetas «Convoca / Dates / Darrera verificació»
 * estaban en `--ink-mute` (#5F5E57). Cumplían AA (5,86:1), pero al lado de una
 * cifra negra a 300 px parecían desactivadas: la primera impresión fue «esto
 * está en gris y no se lee». Se pasaron a `--ink-soft` (10,3:1).
 *
 * Este test fija el mínimo, no el color exacto: si alguien las vuelve a
 * aclarar, falla aquí antes de que lo vea un visitante.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** Luminancia relativa, fórmula de WCAG 2.1. */
function luminancia(hex: string): number {
  const h = hex.replace('#', '');
  const canales = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lineal = canales.map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * lineal[0]! + 0.7152 * lineal[1]! + 0.0722 * lineal[2]!;
}

function contraste(a: string, b: string): number {
  const [la, lb] = [luminancia(a), luminancia(b)];
  const [alto, bajo] = la > lb ? [la, lb] : [lb, la];
  return (alto + 0.05) / (bajo + 0.05);
}

const PAPER = '#F4F3EE';
const INK_SOFT = '#3A3A34';

/** Lee un token de `tokens.css` para no duplicar el valor aquí. */
function token(nombre: string): string {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  const m = new RegExp(`--${nombre}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (!m?.[1]) throw new Error(`token --${nombre} no encontrado`);
  return m[1];
}

describe('contraste del cartel', () => {
  it('la fórmula da lo esperado con dos colores conocidos', () => {
    /* Negro sobre blanco = 21:1. Si esto falla, el test no mide lo que cree. */
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 0);
  });

  it('--ink-soft pasa AAA (7:1) sobre el papel', () => {
    expect(contraste(token('ink-soft'), token('paper'))).toBeGreaterThanOrEqual(7);
  });

  it('la unidad y las etiquetas del hero usan --ink-soft, no --ink-mute', () => {
    const hero = readFileSync('src/components/hero/HeroCartell.astro', 'utf8');
    /* Se comprueban las dos reglas, no el archivo entero: --ink-mute sigue
       siendo válido en otros sitios (notas al pie, metadatos). */
    const unidad = /\.hero__unit\s*\{[^}]*\}/.exec(hero)?.[0] ?? '';
    const etiqueta = /\.hero__fact-k\s*\{[^}]*\}/.exec(hero)?.[0] ?? '';
    expect(unidad).toContain('var(--ink-soft)');
    expect(etiqueta).toContain('var(--ink-soft)');
    expect(unidad).not.toContain('var(--ink-mute)');
    expect(etiqueta).not.toContain('var(--ink-mute)');
  });

  it('el valor calculado coincide con el que se documentó (10,3:1)', () => {
    expect(contraste(INK_SOFT, PAPER)).toBeGreaterThan(10);
  });
});
