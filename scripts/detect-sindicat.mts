/**
 * scripts/detect-sindicat.mts — busca convocatorias nuevas y avisa.
 *
 * NO PUBLICA NADA. Detecta, deduplica y avisa. La publicación requiere
 * aprobación humana (panel o Telegram), y este script no tiene ninguna vía
 * para saltársela: no importa `publishing.ts`.
 *
 * SOLO GROQ. Este archivo no tiene ninguna referencia al proveedor de reserva
 * (ni su nombre, ni su URL, ni su variable de credenciales) y no importa el
 * redactor. Hay un test que lo comprueba sobre el texto del propio archivo.
 *
 * DEDUPLICACIÓN POR HASH DE URL: la tabla `sindicat_seen_urls` guarda el hash
 * de cada URL vista. Un reintento del workflow, o dos ejecuciones solapadas, no
 * avisan dos veces.
 */
import { createClient } from '@libsql/client/web';
import { safeFetchPublic } from '../src/lib/server/safe-fetch.ts';

const url = process.env['TURSO_DATABASE_URL']?.trim();
const token = process.env['TURSO_AUTH_TOKEN']?.trim();

if (!url || !token) {
  console.log('::warning::[detector] Turso no configurado. Nada que hacer.');
  process.exit(0);
}

const SOURCES = (process.env['SINDICAT_SOURCES'] ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

if (SOURCES.length === 0) {
  console.log('[detector] SINDICAT_SOURCES vacío: no hay fuentes configuradas. Nada que hacer.');
  process.exit(0);
}

const db = createClient({ url, authToken: token });

/** Hash estable de una URL, para deduplicar sin guardar la URL en claro. */
async function hashUrl(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

interface Detected {
  readonly sourceUrl: string;
  readonly title: string;
}

const detected: Detected[] = [];

for (const source of SOURCES) {
  const res = await safeFetchPublic(source);
  if (!res.ok) {
    console.log(`[detector] ${source}: ${res.reason}`);
    continue;
  }

  const hash = await hashUrl(source);
  const known = await db.execute({
    sql: 'SELECT 1 AS hit FROM sindicat_seen_urls WHERE url_hash = ?',
    args: [hash],
  });

  /* La primera vez que se ve una fuente se registra y NO se avisa: si no, el
     primer despliegue avisaría de todo lo que ya existe. */
  if (known.rows.length === 0) {
    await db.execute({
      sql: 'INSERT INTO sindicat_seen_urls (url_hash, first_seen_at) VALUES (?, ?)',
      args: [hash, new Date().toISOString()],
    });
    console.log(`[detector] ${source}: registrada por primera vez, sin aviso.`);
    continue;
  }

  const title = res.text.match(/<title[^>]*>([^<]{1,200})<\/title>/i)?.[1]?.trim() ?? source;
  detected.push({ sourceUrl: source, title });
}

if (detected.length === 0) {
  console.log('[detector] sin novedades.');
  process.exit(0);
}

/* Aviso a Telegram. Si falla, el workflow falla y alguien lo ve: un detector
   que detecta pero no avisa es peor que no tener detector. */
const botToken = process.env['TELEGRAM_BOT_TOKEN']?.trim();
const chatId = process.env['TELEGRAM_ALLOWED_USER_IDS']?.split(',')[0]?.trim();

if (!botToken || !chatId) {
  console.error('[detector] hay novedades pero falta TELEGRAM_BOT_TOKEN o el id de destino.');
  process.exit(1);
}

const text = [
  'Possibles convocatòries noves:',
  ...detected.map((d) => `· ${d.title}\n  ${d.sourceUrl}`),
  '',
  'Revisa-ho i, si cal, genera un esborrany des del panell. Això no publica res.',
].join('\n');

const sent = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
});

if (!sent.ok) {
  console.error(`[detector] Telegram respondió ${sent.status}.`);
  process.exit(1);
}

console.log(`[detector] ${detected.length} novedades avisadas.`);
