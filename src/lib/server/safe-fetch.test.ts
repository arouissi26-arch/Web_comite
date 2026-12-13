/**
 * safe-fetch.test.ts — que una URL elegida por una persona no abra la red
 * interna.
 *
 * Las IPs de los tests son las que de verdad se usan para atacar: metadatos de
 * nube (169.254.169.254), loopback, y rangos privados.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

/* Sin red: el DNS se simula. `rebinding.example` resuelve a una pública Y a una
   interna a la vez (DNS rebinding); el resto, a una dirección pública. Antes
   estos tests resolvían `example.com` de verdad y fallaban sin conexión. */
vi.mock('node:dns/promises', () => ({
  lookup: vi.fn(async (host: string) =>
    host === 'rebinding.example'
      ? [
          { address: '93.184.216.34', family: 4 },
          { address: '10.0.0.5', family: 4 },
        ]
      : [{ address: '93.184.216.34', family: 4 }],
  ),
}));

import { isPrivateAddress, safeFetchPublic } from './safe-fetch';

beforeEach(() => {
  process.env['SOURCE_ALLOWED_HOSTS'] = 'sindicat.example,www.sindicat.example';
});

describe('clasificación de direcciones', () => {
  const privadas = [
    '127.0.0.1',
    '127.1.2.3',
    '10.0.0.1',
    '10.255.255.255',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '169.254.169.254', // metadatos de nube: el objetivo clásico
    '100.64.0.1', // CGNAT
    '0.0.0.0',
    '224.0.0.1',
    '::1',
    'fe80::1',
    'fc00::1',
    'fd12:3456::1',
    '::ffff:127.0.0.1',
  ];
  for (const ip of privadas) {
    it(`rechaza ${ip}`, () => expect(isPrivateAddress(ip)).toBe(true));
  }

  const publicas = ['8.8.8.8', '1.1.1.1', '93.184.216.34', '2606:4700::1111'];
  for (const ip of publicas) {
    it(`acepta ${ip}`, () => expect(isPrivateAddress(ip)).toBe(false));
  }

  it('un texto que no es IP se trata como no fiable', () => {
    expect(isPrivateAddress('no-es-una-ip')).toBe(true);
  });
});

describe('antes de salir a la red', () => {
  it('sin allowlist configurada no descarga NADA', async () => {
    delete process.env['SOURCE_ALLOWED_HOSTS'];
    const res = await safeFetchPublic('https://sindicat.example/a');
    expect(res).toEqual({ ok: false, reason: 'not_allowed' });
  });

  it('http:// se rechaza aunque el host esté permitido', async () => {
    const res = await safeFetchPublic('http://sindicat.example/a');
    expect(res).toEqual({ ok: false, reason: 'not_https' });
  });

  it('file:// se rechaza', async () => {
    const res = await safeFetchPublic('file:///etc/passwd');
    expect(res).toEqual({ ok: false, reason: 'not_https' });
  });

  it('un host fuera de la allowlist se rechaza', async () => {
    const res = await safeFetchPublic('https://malo.example/a');
    expect(res).toEqual({ ok: false, reason: 'not_allowed' });
  });

  it('una IP privada dentro de la allowlist se rechaza igual', async () => {
    process.env['SOURCE_ALLOWED_HOSTS'] = '127.0.0.1,169.254.169.254,sindicat.example';
    expect(await safeFetchPublic('https://127.0.0.1/a')).toEqual({
      ok: false,
      reason: 'private_address',
    });
    expect(await safeFetchPublic('https://169.254.169.254/latest/meta-data/')).toEqual({
      ok: false,
      reason: 'private_address',
    });
  });
});

describe('DNS rebinding', () => {
  it('un host que resuelve también a una IP interna se rechaza', async () => {
    process.env['SOURCE_ALLOWED_HOSTS'] = 'rebinding.example';
    expect(await safeFetchPublic('https://rebinding.example/a')).toEqual({
      ok: false,
      reason: 'private_address',
    });
  });
});

describe('descarga', () => {
  /** Un host permitido que resuelve a una IP pública. */
  const okFetch = (body: string) =>
    vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/html; charset=utf-8' }),
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(body));
          controller.close();
        },
      }),
    })) as unknown as typeof fetch;

  it('descarga una fuente permitida', async () => {
    /* `sindicat.example` no resuelve por DNS: se inyecta el fetch, pero la
       comprobación de IP ocurre ANTES. Para probar la descarga se usa un host
       que resuelve de verdad. */
    process.env['SOURCE_ALLOWED_HOSTS'] = 'example.com';
    const res = await safeFetchPublic('https://example.com/a', {
      fetchImpl: okFetch('<p>Hola</p>'),
    });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.text).toBe('<p>Hola</p>');
  });

  it('un redirect a un host NO permitido se corta', async () => {
    process.env['SOURCE_ALLOWED_HOSTS'] = 'example.com';
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 302,
      headers: new Headers({ location: 'https://malo.example/a' }),
      body: null,
    })) as unknown as typeof fetch;

    const res = await safeFetchPublic('https://example.com/a', { fetchImpl });
    expect(res).toEqual({ ok: false, reason: 'not_allowed' });
  });

  it('un redirect a una IP de metadatos se corta', async () => {
    process.env['SOURCE_ALLOWED_HOSTS'] = 'example.com,169.254.169.254';
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 302,
      headers: new Headers({ location: 'https://169.254.169.254/latest/meta-data/' }),
      body: null,
    })) as unknown as typeof fetch;

    const res = await safeFetchPublic('https://example.com/a', { fetchImpl });
    expect(res).toEqual({ ok: false, reason: 'private_address' });
  });

  it('no sigue redirects en bucle infinito', async () => {
    process.env['SOURCE_ALLOWED_HOSTS'] = 'example.com';
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 302,
      headers: new Headers({ location: 'https://example.com/otra' }),
      body: null,
    })) as unknown as typeof fetch;

    const res = await safeFetchPublic('https://example.com/a', { fetchImpl });
    expect(res).toEqual({ ok: false, reason: 'redirect_limit' });
  });

  it('una respuesta enorme se corta por tamaño', async () => {
    process.env['SOURCE_ALLOWED_HOSTS'] = 'example.com';
    const big = 'x'.repeat(2000);
    const res = await safeFetchPublic('https://example.com/a', {
      fetchImpl: okFetch(big),
      maxBytes: 100,
    });
    expect(res).toEqual({ ok: false, reason: 'too_large' });
  });

  it('un binario se rechaza (no es una fuente citables)', async () => {
    process.env['SOURCE_ALLOWED_HOSTS'] = 'example.com';
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'image/png' }),
      body: new ReadableStream({ start: (c) => c.close() }),
    })) as unknown as typeof fetch;

    const res = await safeFetchPublic('https://example.com/a.png', { fetchImpl });
    expect(res).toEqual({ ok: false, reason: 'bad_response' });
  });

  it('un timeout se reporta como timeout, no como network', async () => {
    process.env['SOURCE_ALLOWED_HOSTS'] = 'example.com';
    const fetchImpl = vi.fn(async () => {
      const e = new Error('abort');
      e.name = 'AbortError';
      throw e;
    }) as unknown as typeof fetch;
    expect(await safeFetchPublic('https://example.com/a', { fetchImpl })).toEqual({
      ok: false,
      reason: 'timeout',
    });
  });
});
