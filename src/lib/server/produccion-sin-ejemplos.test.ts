/**
 * produccion-sin-ejemplos.test.ts — una web pública no anuncia huelgas inventadas.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildIndex } from '../../../scripts/build-chat-index.mts';

describe('el chat no responde con ejemplos', () => {
  it('por defecto el índice NO contiene vagues ni comunicats de ejemplo', () => {
    const ids = buildIndex().map((e) => e.sourceId);
    expect(ids.some((i) => i.startsWith('vagues/'))).toBe(false);
    expect(ids.some((i) => i.startsWith('comunicats/'))).toBe(false);
    expect(ids.some((i) => i.startsWith('guia/'))).toBe(true);
  });

  it('solo con examples:true (banco de pruebas / demo) aparecen', () => {
    const ids = buildIndex({ examples: true }).map((e) => e.sourceId);
    expect(ids.some((i) => i.startsWith('vagues/'))).toBe(true);
  });

  it('el índice generado y commiteado tampoco los lleva', () => {
    const raw = readFileSync('src/data/chat-index.json', 'utf8');
    expect(raw).not.toMatch(/"sourceId":\s*"(vagues|comunicats)\//);
  });
});

describe('los ejemplos solo rellenan una web vacía si se pide', () => {
  const src = readFileSync('src/lib/content.ts', 'utf8');
  it('demoMode exige DEMO_CONTENT', () => {
    expect(src).toMatch(/return DEMO_CONTENT && realCount === 0/);
  });
  it('se decide sobre las DOS colecciones, no por separado', () => {
    expect(src).toContain('demoMode(await realTotal())');
    expect(src).not.toMatch(/demoMode\(list\.length\)/);
  });
});
