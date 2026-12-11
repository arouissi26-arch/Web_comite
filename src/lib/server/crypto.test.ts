/**
 * crypto.test.ts — pruebas de las primitivas de seguridad.
 *
 * Estos tests no necesitan red ni base de datos. Cubren los fallos que de
 * verdad ocurren: tokens que se pueden reutilizar, comparaciones que lanzan
 * por longitud, firmas que no caducan y callbacks que Telegram rechaza.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import {
  byteLength,
  deriveUnsubToken,
  hashPassword,
  randomToken,
  safeEqual,
  sha256,
  signPayload,
  telegramCallbackData,
  TELEGRAM_CALLBACK_MAX_BYTES,
  unsubTokenHash,
  verifyPassword,
  verifyPayload,
  verifyUnsubToken,
  SCRYPT_PARAMS,
} from './crypto';

beforeAll(() => {
  /* Secretos falsos, solo para test. Nunca son los de producción. */
  process.env['TOKEN_HMAC_SECRET'] = 'test-token-hmac-secret-0123456789';
  process.env['SESSION_HMAC_SECRET'] = 'test-session-hmac-secret-0123456789';
  process.env['RATE_LIMIT_PEPPER'] = 'test-rate-limit-pepper-0123456789';
});

describe('randomToken', () => {
  it('genera 32 bytes de CSPRNG en base64url', () => {
    const token = randomToken();
    expect(Buffer.from(token, 'base64url')).toHaveLength(32);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('dos tokens nunca coinciden', () => {
    const set = new Set(Array.from({ length: 200 }, () => randomToken()));
    expect(set.size).toBe(200);
  });

  it('rechaza longitudes inseguras', () => {
    expect(() => randomToken(8)).toThrow(RangeError);
  });
});

describe('sha256', () => {
  it('produce 64 hex y es determinista', () => {
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('safeEqual', () => {
  it('compara iguales', () => {
    expect(safeEqual('secreto', 'secreto')).toBe(true);
  });

  it('NO lanza con longitudes distintas (la trampa de timingSafeEqual)', () => {
    expect(() => safeEqual('a', 'una-cadena-mucho-mas-larga')).not.toThrow();
    expect(safeEqual('a', 'una-cadena-mucho-mas-larga')).toBe(false);
  });

  it('distingue por contenido', () => {
    expect(safeEqual('abc', 'abd')).toBe(false);
  });
});

describe('token de baja reconstruible', () => {
  it('se deriva de forma determinista desde el public_id', () => {
    const a = deriveUnsubToken('s_abcdef');
    const b = deriveUnsubToken('s_abcdef');
    expect(a).toBe(b);
  });

  it('no se guarda en claro: solo el hash', () => {
    const raw = deriveUnsubToken('s_abcdef');
    const stored = unsubTokenHash(raw);
    expect(stored).not.toBe(raw);
    expect(stored).toHaveLength(64);
    expect(verifyUnsubToken(raw, stored)).toBe(true);
  });

  it('otro public_id produce otro token', () => {
    expect(deriveUnsubToken('s_uno')).not.toBe(deriveUnsubToken('s_dos'));
  });

  it('un token manipulado no valida', () => {
    const stored = unsubTokenHash(deriveUnsubToken('s_abcdef'));
    expect(verifyUnsubToken(deriveUnsubToken('s_otro'), stored)).toBe(false);
  });

  it('cambiar el secreto invalida los enlaces (por eso se rota con key_id)', () => {
    const stored = unsubTokenHash(deriveUnsubToken('s_abcdef'));
    const conOtroSecreto = deriveUnsubToken('s_abcdef', 'otro-secreto-distinto-0123456789');
    expect(verifyUnsubToken(conOtroSecreto, stored)).toBe(false);
  });
});

describe('firma de payloads', () => {
  it('acepta una firma válida y vigente', () => {
    const exp = Math.floor(Date.now() / 1000) + 600;
    const token = signPayload({ exp });
    const result = verifyPayload(token);
    expect(result.ok).toBe(true);
    expect(result.payload?.exp).toBe(exp);
  });

  it('rechaza una firma caducada', () => {
    const exp = Math.floor(Date.now() / 1000) - 1;
    const token = signPayload({ exp });
    expect(verifyPayload(token)).toEqual({ ok: false, reason: 'expired', payload: { exp } });
  });

  it('rechaza firma manipulada', () => {
    const token = signPayload({ exp: Math.floor(Date.now() / 1000) + 600 });
    const [body] = token.split('.') as [string];
    const falso = `${body}.${'A'.repeat(43)}`;
    expect(verifyPayload(falso).reason).toBe('bad_signature');
  });

  it('rechaza formato roto sin lanzar', () => {
    expect(verifyPayload('sin-punto')).toEqual({ ok: false, reason: 'malformed' });
    expect(verifyPayload('')).toEqual({ ok: false, reason: 'malformed' });
  });

  it('una firma de sesión no vale como de previsualización', () => {
    const token = signPayload({ exp: Math.floor(Date.now() / 1000) + 60 }, 'SESSION_HMAC_SECRET');
    expect(verifyPayload(token, Date.now(), 'TOKEN_HMAC_SECRET').reason).toBe('bad_signature');
  });
});

describe('contraseña de administración', () => {
  it('usa scrypt y verifica correctamente', async () => {
    const stored = await hashPassword('contrasena-de-prueba-larga');
    expect(stored.startsWith('scrypt$')).toBe(true);
    expect(stored).toContain(`$${SCRYPT_PARAMS.N}$`);
    await expect(verifyPassword('contrasena-de-prueba-larga', stored)).resolves.toBe(true);
  });

  it('rechaza contraseña incorrecta', async () => {
    const stored = await hashPassword('contrasena-de-prueba-larga');
    await expect(verifyPassword('otra-cosa', stored)).resolves.toBe(false);
  });

  it('dos hashes de la misma contraseña difieren (salt aleatorio)', async () => {
    const a = await hashPassword('misma-contrasena-larga');
    const b = await hashPassword('misma-contrasena-larga');
    expect(a).not.toBe(b);
  });

  it('no revienta con un hash corrupto', async () => {
    await expect(verifyPassword('x', 'basura')).resolves.toBe(false);
    await expect(verifyPassword('x', 'scrypt$1$2$3')).resolves.toBe(false);
  });
});

describe('callback_data de Telegram', () => {
  it('acepta exactamente 64 bytes', () => {
    const action = 'a';
    const draftId = 1;
    /* 64 - len('a:1:') = 60 bytes de payload */
    const payload = 'x'.repeat(64 - byteLength('a:1:'));
    const data = telegramCallbackData(action, draftId, payload);
    expect(byteLength(data)).toBe(TELEGRAM_CALLBACK_MAX_BYTES);
  });

  it('rechaza 65 bytes y lo dice', () => {
    const payload = 'x'.repeat(65 - byteLength('a:1:'));
    expect(() => telegramCallbackData('a', 1, payload)).toThrow(RangeError);
  });

  it('cuenta BYTES, no caracteres', () => {
    const emoji = '✅'; // 3 bytes en UTF-8
    expect(byteLength(emoji)).toBe(3);

    /* El caso que importa: el payload CABE en caracteres pero NO en bytes.
       22 emojis = 22 caracteres (cabría de sobra con .length) y 66 bytes
       (no cabe). Solo una comprobación por bytes lo detecta. */
    const payload = emoji.repeat(22);
    expect(payload.length).toBe(22);
    expect(byteLength(payload)).toBe(66);
    expect(() => telegramCallbackData('a', 1, payload)).toThrow(RangeError);
  });

  it('acepta un payload con acentos si cabe en bytes', () => {
    /* «acció» tiene 5 caracteres y 6 bytes (la ó ocupa 2): cabe holgado. */
    const payload = 'acció';
    expect(byteLength(payload)).toBe(6);
    expect(() => telegramCallbackData('apr', 12, payload)).not.toThrow();
  });
});
