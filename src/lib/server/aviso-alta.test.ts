import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { avisarAltaConfirmada } from './aviso-alta';
import { createMemoryDb } from './testing/memory-db';

beforeEach(() => {
  delete process.env['CEFA_CONTACT_INBOX_EMAIL'];
  delete process.env['BREVO_SENDER_EMAIL'];
});
afterEach(() => vi.restoreAllMocks());

describe('aviso de alta confirmada', () => {
  it('llega a info@cefa.cat y no lleva la dirección de quien se suscribe', async () => {
    const bodies: string[] = [];
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      bodies.push(String(init.body));
      return new Response(JSON.stringify({ messageId: 'x' }), { status: 201 });
    }) as typeof fetch;

    await avisarAltaConfirmada(createMemoryDb(), { fetchImpl, apiKey: 'clave-de-prueba' });

    expect(bodies).toHaveLength(1);
    const sent = JSON.parse(bodies[0]!) as { to: Array<{ email: string }> };
    expect(sent.to).toEqual([{ email: 'info@cefa.cat' }]);
    expect(bodies[0]!.match(/[\w.+-]+@[\w-]+\.\w+/g)).toEqual(['info@cefa.cat', 'info@cefa.cat']);
  });

  it('un fallo del correo no rompe la confirmación', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetchImpl = (async () => new Response('{}', { status: 401 })) as typeof fetch;
    await expect(
      avisarAltaConfirmada(createMemoryDb(), { fetchImpl, apiKey: 'clave-de-prueba' }),
    ).resolves.toBeUndefined();
  });

  it('solo se avisa en la primera confirmación', () => {
    const src = readFileSync('src/pages/api/confirm.ts', 'utf8');
    expect(src).toMatch(/if \(outcome === 'confirmed'\) await avisarAltaConfirmada/);
  });
});
