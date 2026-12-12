/**
 * pii-audit.test.ts — batería de la auditoría del Mensaje 3 (§4C).
 *
 * Casos exigidos por el contrato, con datos SINTÉTICOS. El objetivo no es
 * demostrar que la anonimización es universal (no lo es, y afirmarlo sería
 * mentir): es comprobar que estos identificadores concretos NO salen del
 * servidor, y que cuando queda algo sospechoso la duda NO se guarda.
 */
import { describe, expect, it } from 'vitest';
import { sanitize } from './pii-sanitizer';
import { sanitizeTopic } from './doubt-detector';

const redact = (s: string): string => sanitize(s, { redactNames: true }).text;

describe('correos', () => {
  const casos = [
    'mi correo es alumno@example.com',
    'escribe a maria.lopez+colegio@sub.example.org por favor',
    'contacto: A@B.CO',
  ];
  for (const c of casos) {
    it(`redacta: ${c}`, () => {
      const out = redact(c);
      expect(out).not.toMatch(/[\w.+-]+@[\w-]+\.\w+/);
    });
  }
});

describe('teléfonos nacionales y con prefijo', () => {
  const casos = [
    'mi teléfono es 612345678',
    'llamadme al 612 34 56 78',
    'es el 612-345-678',
    'mi móvil 612.345.678',
    '+34 612345678',
    '+34612345678',
    '0034 612 345 678',
    '93 123 45 67',
  ];
  for (const c of casos) {
    it(`redacta: ${c}`, () => {
      const out = redact(c);
      expect(out).not.toMatch(/(\+?34[\s.-]?)?\d{3}[\s.-]?\d{3}[\s.-]?\d{3}/);
    });
  }
});

describe('DNI y NIE', () => {
  it('redacta DNI 12345678Z', () => {
    expect(redact('mi dni es 12345678Z')).not.toMatch(/12345678Z/i);
  });
  it('redacta NIE X1234567L', () => {
    expect(redact('el nie X1234567L')).not.toMatch(/X1234567L/i);
  });
  it('redacta aunque la letra sea incorrecta (no se valida, se tapa)', () => {
    /* No hace falta saber si la letra es válida: si parece un DNI, se tapa. */
    expect(redact('dni 12345678A')).not.toMatch(/12345678A/i);
  });
});

describe('URLs y redes sociales', () => {
  const casos = [
    'mira https://example.com/perfil/juan',
    'mi instagram es @juan_perez_2009',
    'búscame en twitter: @alumno123',
  ];
  for (const c of casos) {
    it(`redacta: ${c}`, () => {
      const out = redact(c);
      expect(out).not.toContain('example.com');
      expect(out).not.toMatch(/@[a-z0-9_]{3,}/i);
    });
  }
});

describe('nombres presentados por el patrón «em dic / soc / me llamo / soy»', () => {
  const casos = [
    'em dic Jordi i vull saber si hi ha vaga',
    'soc la Marta, de segon de batxillerat',
    'sóc la Júlia',
    'me llamo Andrés',
    'soy Lucía y pregunto por el horario',
  ];
  for (const c of casos) {
    it(`quita el nombre: ${c}`, () => {
      const out = redact(c).toLowerCase();
      for (const n of ['jordi', 'marta', 'júlia', 'julia', 'andrés', 'andres', 'lucía', 'lucia']) {
        expect(out).not.toContain(n);
      }
    });
  }
});

describe('varios identificadores en la misma frase', () => {
  it('los quita todos', () => {
    const out = redact(
      "Soc l'Anna, el meu correu és anna@example.com i el telèfon 612345678, DNI 12345678Z",
    );
    expect(out).not.toContain('anna@example.com');
    expect(out).not.toMatch(/612345678/);
    expect(out).not.toMatch(/12345678Z/i);
    expect(out.toLowerCase()).not.toContain('anna');
  });
});

describe('el detector de dudas descarta los temas sospechosos', () => {
  it('no guarda nada si el tema conserva un nombre', () => {
    const tema = sanitizeTopic('La Júlia pregunta si la vaga és el dia 11');
    expect(tema).not.toContain('julia');
  });

  it('no guarda correos ni dígitos', () => {
    const tema = sanitizeTopic('escriu a alumne@example.com o al 612345678');
    expect(tema).not.toContain('@');
    expect(tema).not.toMatch(/\d/);
  });
});

describe('límite honesto: esto NO es anonimización universal', () => {
  it('un nombre en minúsculas dentro de una frase NO se detecta', () => {
    /* Documentado a propósito: la heurística se apoya en la mayúscula inicial.
       «mi amigo jordi» pasa. Reconocerlo es parte de la auditoría; fingir lo
       contrario sería el fallo. */
    const out = redact('mi amigo jordi me dijo que habrá huelga');
    expect(out).toContain('jordi');
  });
});
