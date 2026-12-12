import { describe, expect, it } from 'vitest';
import { CLAVES_DE_PRUEBA, diagnosticarTurnstile } from './turnstile-estado';

/*
 * El captcha es lo que más tiempo hizo perder: la clave estaba puesta y seguía
 * sin funcionar. Cada caso de aquí es una situación real; el cuarto («puesta
 * pero sin redesplegar») es el que ocurrió de verdad.
 */
describe('diagnosticarTurnstile', () => {
  it('sin nada, avisa de que no hay captcha y manda a Cloudflare', () => {
    const d = diagnosticarTurnstile(undefined, false);
    expect(d.estado).toBe('nada');
    expect(d.pasos).toHaveLength(3);
    expect(d.pasos.join(' ')).toContain('Redeploy');
  });

  it('con la sitekey pero sin secreto, dice exactamente cuál falta', () => {
    const d = diagnosticarTurnstile('0x4AAAAAAGrgh8gFVgZoJVUf', false);
    expect(d.estado).toBe('sin-secreto');
    expect(d.titulo).toContain('clave secreta');
  });

  it('con el secreto pero sin sitekey, el formulario no puede ni pintarse', () => {
    const d = diagnosticarTurnstile('', true);
    expect(d.estado).toBe('sin-publica');
    expect(d.titulo).toContain('clave pública');
  });

  it('reconoce TODAS las claves de prueba de Cloudflare', () => {
    for (const clave of CLAVES_DE_PRUEBA) {
      const d = diagnosticarTurnstile(clave, true);
      expect(d.estado, `la clave ${clave} debería detectarse como de prueba`).toBe('prueba');
    }
  });

  it('una clave copiada a medias se detecta por su forma', () => {
    const d = diagnosticarTurnstile('PEGADA-MAL', true);
    expect(d.estado).toBe('rara');
    expect(d.pasos.length).toBeGreaterThan(0);
  });

  it('la clave real del proyecto se acepta como buena', () => {
    const d = diagnosticarTurnstile('0x4AAAAAAGrgh8gFVgZoJVUf', true);
    expect(d.estado).toBe('ok');
    expect(d.pasos).toEqual([]);
  });

  it('los espacios de más no convierten una clave buena en rara', () => {
    /* Al pegar en el formulario de Vercel se cuelan espacios a menudo. */
    const d = diagnosticarTurnstile('  0x4AAAAAAGrgh8gFVgZoJVUf  ', true);
    expect(d.estado).toBe('ok');
  });

  it('siempre explica el paso de Redeploy salvo cuando ya está bien', () => {
    const casos: Array<[string | undefined, boolean]> = [
      [undefined, false],
      ['0x4AAAAAAGrgh8gFVgZoJVUf', false],
      ['', true],
      ['1x00000000000000000000AA', true],
      ['PEGADA-MAL', true],
    ];
    for (const [clave, secreto] of casos) {
      const d = diagnosticarTurnstile(clave, secreto);
      expect(
        d.pasos.join(' '),
        `el caso «${d.estado}» debería mencionar el redespliegue`,
      ).toContain('Redeploy');
    }
    expect(diagnosticarTurnstile('0x4AAAAAAGrgh8gFVgZoJVUf', true).pasos.join(' ')).not.toContain(
      'Redeploy',
    );
  });

  it('nunca repite la clave entera en el mensaje', () => {
    /* La página es pública para quien tenga sesión, pero no hace falta soltarla. */
    const larga = 'CLAVE-SECRETA-QUE-NO-DEBE-SALIR-ENTERA';
    const d = diagnosticarTurnstile(larga, true);
    expect(d.detalle).not.toContain(larga);
    expect(d.detalle).toContain('CLAV');
  });
});
