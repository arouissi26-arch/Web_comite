/**
 * GET /api/cron/detector — la revisión diaria de la web del sindicato.
 *
 * La llama Vercel (ver `crons` en vercel.json), que solo sabe hacer GET. Es la
 * única excepción a «GET nunca muta»: no publica nada, solo anota enlaces
 * nuevos y avisa a la comisión, y `revisar` no hace nada si se ha revisado hace
 * menos de diez minutos. Si existe CRON_SECRET, además se exige.
 */
import type { APIRoute } from 'astro';
import { tryGetDb } from '../../../lib/server/db';
import { revisar } from '../../../lib/server/detector';

export const prerender = false;

const responder = (status: number, body: Record<string, unknown>): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

export const GET: APIRoute = async ({ request }) => {
  const secreto = process.env['CRON_SECRET']?.trim();
  if (secreto && request.headers.get('authorization') !== `Bearer ${secreto}`) {
    return responder(401, { ok: false });
  }
  const base = tryGetDb();
  if (!base.ok) return responder(503, { ok: false });

  try {
    const estado = await revisar(base.db);
    return responder(200, { ok: estado?.ok ?? true, omitido: estado === null });
  } catch (error) {
    console.error('[detector]', error instanceof Error ? error.message : error);
    return responder(500, { ok: false });
  }
};
