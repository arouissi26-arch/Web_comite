/**
 * schemas.test.ts — casos positivos y negativos de los contratos.
 *
 * Un contrato que solo se prueba con datos buenos no protege de nada: estos
 * tests insisten en lo que DEBE rechazarse.
 */
import { describe, expect, it } from 'vitest';
import {
  adminLoginInput,
  chatInput,
  confirmInput,
  contactInput,
  emailSchema,
  extractionSchema,
  subscribeInput,
  tokenSchema,
  unsubscribeInput,
} from './schemas';

describe('email', () => {
  it('normaliza a minúsculas y sin espacios', () => {
    expect(emailSchema.parse('  Laura.Martinez@Gmail.COM ')).toBe('laura.martinez@gmail.com');
  });

  it('rechaza lo que no es un correo', () => {
    for (const bad of ['sin-arroba', '@dominio.com', 'a@b', 'a b@c.com', '']) {
      expect(emailSchema.safeParse(bad).success, bad).toBe(false);
    }
  });

  it('rechaza correos absurdamente largos', () => {
    const long = `${'a'.repeat(250)}@x.com`;
    expect(emailSchema.safeParse(long).success).toBe(false);
  });
});

describe('tokens', () => {
  it('acepta base64url', () => {
    expect(tokenSchema.safeParse('A'.repeat(43)).success).toBe(true);
    expect(tokenSchema.safeParse('abc-DEF_123').success).toBe(false); // demasiado corto
  });

  it('rechaza caracteres peligrosos en URL', () => {
    expect(tokenSchema.safeParse('../../etc/passwd-aaaaaaaaaaaaaa').success).toBe(false);
    expect(tokenSchema.safeParse('<script>alert(1)</script>xxxxxxxx').success).toBe(false);
  });
});

describe('suscripción', () => {
  const valid = {
    email: 'a@b.com',
    lang: 'ca',
    ageConfirmed: true,
    turnstileToken: 'token-de-turnstile-largo',
  };

  it('acepta un alta válida', () => {
    expect(subscribeInput.safeParse(valid).success).toBe(true);
  });

  it('exige la declaración de edad (literal true)', () => {
    expect(subscribeInput.safeParse({ ...valid, ageConfirmed: false }).success).toBe(false);
    expect(subscribeInput.safeParse({ ...valid, ageConfirmed: 'true' }).success).toBe(false);
    expect(subscribeInput.safeParse({ ...valid, ageConfirmed: undefined }).success).toBe(false);
  });

  it('exige el token de Turnstile', () => {
    expect(subscribeInput.safeParse({ ...valid, turnstileToken: '' }).success).toBe(false);
  });

  it('idioma por defecto: ca', () => {
    const parsed = subscribeInput.parse({ ...valid, lang: undefined });
    expect(parsed.lang).toBe('ca');
  });

  it('rechaza idiomas no soportados', () => {
    expect(subscribeInput.safeParse({ ...valid, lang: 'en' }).success).toBe(false);
  });
});

describe('contacto', () => {
  const valid = {
    name: 'Laia',
    email: 'laia@exemple.org',
    subject: 'Dubte',
    message: 'Com puc justificar una absència per vaga?',
    turnstileToken: 'token-de-turnstile-largo',
  };

  it('acepta un mensaje válido', () => {
    expect(contactInput.safeParse(valid).success).toBe(true);
  });

  it('rechaza mensajes demasiado cortos', () => {
    expect(contactInput.safeParse({ ...valid, message: 'hola' }).success).toBe(false);
    expect(contactInput.safeParse({ ...valid, name: 'a' }).success).toBe(false);
  });

  it('rechaza un mensaje desmesurado (no se acepta un libro por formulario)', () => {
    expect(contactInput.safeParse({ ...valid, message: 'x'.repeat(4001) }).success).toBe(false);
  });
});

describe('chat', () => {
  it('limita el historial a 6 turnos', () => {
    const history = Array.from({ length: 7 }, () => ({ role: 'user' as const, text: 'hola' }));
    expect(
      chatInput.safeParse({ message: 'hola', turnstileToken: 't'.repeat(20), history }).success,
    ).toBe(false);
  });

  it('historial por defecto vacío', () => {
    const parsed = chatInput.parse({ message: 'hola', turnstileToken: 't'.repeat(20) });
    expect(parsed.history).toEqual([]);
    expect(parsed.lang).toBe('ca');
  });

  it('rechaza mensajes vacíos o gigantes', () => {
    expect(chatInput.safeParse({ message: '  ', turnstileToken: 't'.repeat(20) }).success).toBe(
      false,
    );
    expect(
      chatInput.safeParse({ message: 'x'.repeat(601), turnstileToken: 't'.repeat(20) }).success,
    ).toBe(false);
  });
});

describe('confirmación y baja', () => {
  it('acepta un token válido', () => {
    expect(confirmInput.safeParse({ token: 'A'.repeat(43) }).success).toBe(true);
  });

  it('la baja distingue enlace y one-click', () => {
    const r = unsubscribeInput.parse({ token: 'A'.repeat(43) });
    expect(r.source).toBe('link');
    expect(unsubscribeInput.parse({ token: 'A'.repeat(43), source: 'one_click' }).source).toBe(
      'one_click',
    );
  });
});

describe('administración', () => {
  it('exige contraseña larga', () => {
    expect(
      adminLoginInput.safeParse({ password: 'corta', turnstileToken: 't'.repeat(20) }).success,
    ).toBe(false);
    expect(
      adminLoginInput.safeParse({ password: 'x'.repeat(12), turnstileToken: 't'.repeat(20) })
        .success,
    ).toBe(true);
  });
});

describe('extracción de la IA', () => {
  const valid = {
    convenedBy: { value: 'Sindicat', quote: 'convocada pel Sindicat' },
    convenedAt: { value: '2027-03-11', quote: '11 de març de 2027' },
    strikeDates: [],
    strikeType: null,
    scope: null,
    causes: [],
    objectives: [],
    demands: [],
    mobilizations: [],
    source: { url: 'https://sindicat.net/a', title: 'Font' },
    lang: 'ca',
  };

  it('acepta una extracción vacía (todo null)', () => {
    expect(extractionSchema.safeParse(valid).success).toBe(true);
  });

  it('exige formato de fecha ISO en las citas de fecha', () => {
    expect(
      extractionSchema.safeParse({
        ...valid,
        convenedAt: { value: '11 de marzo', quote: '11 de març' },
      }).success,
    ).toBe(false);
  });

  it('rechaza una cita vacía', () => {
    expect(
      extractionSchema.safeParse({
        ...valid,
        convenenedBy: undefined,
        convenedBy: { value: 'Sindicat', quote: '' },
      }).success,
    ).toBe(false);
  });

  it('exige URL válida en la fuente', () => {
    expect(
      extractionSchema.safeParse({ ...valid, source: { url: 'no-es-una-url', title: 'x' } })
        .success,
    ).toBe(false);
  });

  it('el esquema NO tiene campos para lo que la IA no puede decidir', () => {
    const shape = extractionSchema.shape;
    for (const forbidden of ['number', 'year', 'requirements', 'changes', 'members', 'approved']) {
      expect(Object.keys(shape), forbidden).not.toContain(forbidden);
    }
  });
});
