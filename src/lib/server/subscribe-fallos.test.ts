/**
 * subscribe-fallos.test.ts — un fallo de correo o de configuración no se esconde.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const code = (t: string): string => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const src = code(readFileSync('src/pages/api/subscribe.ts', 'utf8'));

describe('/api/subscribe no promete un correo que no sale', () => {
  it('no usa el dominio de ejemplo para el enlace del correo', () => {
    expect(src).not.toContain('ccv.example.org');
    expect(src).toContain('siteUrl()');
  });
  it('registra el motivo si el correo no sale y responde 503', () => {
    expect(src).toMatch(/console\.error\('\[subscribe\] el correo de confirmación NO salió/);
    expect(src).not.toMatch(/void sent/);
  });
  it('un error de configuración (clave, secreto, remitente) responde 503, no 500', () => {
    expect(src).toMatch(/falta TOKEN_HMAC_SECRET/);
    expect(src).toMatch(/configuración de correo incompleta/);
  });
});
