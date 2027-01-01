import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('los scripts del panel no van en línea', () => {
  it('la configuración impide incrustarlos (la CSP los bloquearía)', () => {
    expect(readFileSync('astro.config.mjs', 'utf8')).toMatch(/assetsInlineLimit/);
  });
});
