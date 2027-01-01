import { describe, expect, it } from 'vitest';
import { MAIL_PALETTE, plantillaCorreo } from './correo-plantilla';
import { palette } from './palette';

const base = {
  lang: 'ca',
  titulo: '<img src=x onerror=alert(1)>',
  resumen: 'r',
  parrafos: ['<b>hola</b>'],
  cita: { de: 'Anna <a@b.cat>', texto: 'uno\n<script>dos</script>' },
  boton: { texto: 'Anar', url: 'https://x/?a=1&b=2', copiable: true },
} as const;

describe('plantilla de correo', () => {
  it('escapa todo el texto que recibe', () => {
    const html = plantillaCorreo(base);
    expect(html).not.toMatch(/<script|<img|<b>/);
    expect(html).toContain('a=1&amp;b=2');
    expect(html).toContain('uno<br>&lt;script&gt;');
  });

  it('no carga nada de fuera: ni imágenes, ni fuentes, ni seguimiento', () => {
    expect(plantillaCorreo(base)).not.toMatch(/<img|<link|@import|url\(/);
  });

  it('los colores son los de tokens.css', () => {
    const t = palette();
    expect(MAIL_PALETTE).toEqual({
      paper: t['--paper'],
      sunk: t['--paper-sunk'],
      ink: t['--ink'],
      soft: t['--ink-soft'],
      muted: t['--ink-mute'],
      mark: t['--mark'],
    });
  });
});
