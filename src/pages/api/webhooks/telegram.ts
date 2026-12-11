/**
 * POST /api/webhooks/telegram — aprobación de borradores desde Telegram.
 *
 * AUTENTICACIÓN, EN TRES CAPAS
 *  1. `X-Telegram-Bot-Api-Secret-Token` comparado con `TELEGRAM_WEBHOOK_SECRET`
 *     en tiempo constante. Sin esto, cualquiera que conozca la URL puede
 *     aprobar un comunicado.
 *  2. El chat debe ser PRIVADO y el `from.id` debe estar en la allowlist. Un
 *     grupo no vale: en un grupo, «quien aprueba» es ambiguo.
 *  3. El borrador debe estar en `pending_approval`. La reclamación es atómica,
 *     así que dos aprobaciones simultáneas publican una sola vez.
 *
 * SIEMPRE 200. Telegram reintenta los webhooks que no responden 200, y un
 * reintento de una aprobación no puede convertirse en una segunda publicación.
 * Se responde 200 aunque el evento se ignore, y el motivo queda en el cuerpo.
 */
import type { APIRoute } from 'astro';
import { getDb } from '../../../lib/server/db';
import { safeEqual, sha256, telegramCallbackData } from '../../../lib/server/crypto';
import { publishDraft } from '../../../lib/server/publishing';

export const prerender = false;

const MAX_BODY_BYTES = 32 * 1024;

const ok = (body: unknown = { ok: true }): Response =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

interface TelegramUpdate {
  readonly update_id?: number;
  readonly callback_query?: {
    readonly id: string;
    readonly from?: { readonly id?: number };
    readonly message?: { readonly chat?: { readonly id?: number; readonly type?: string } };
    readonly data?: string;
  };
}

/** Allowlist de usuarios autorizados a aprobar. */
function authorizedUserIds(): Set<string> {
  return new Set(
    (process.env['TELEGRAM_ALLOWED_USER_IDS'] ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
}

/**
 * Los tres botones.
 *
 * El `callback_data` va firmado en el sentido de que lleva el id del borrador:
 * si alguien lo modifica a mano, el borrador no coincidirá con ninguno en
 * `pending_approval` y no pasará nada. No se firma criptográficamente porque
 * Telegram ya garantiza que el `callback_query` llega sin modificar y el
 * secreto del webhook impide inyectar eventos.
 */
export const CALLBACK_ACTIONS = { preview: 'v', approve: 'a', reject: 'x' } as const;

export const POST: APIRoute = async ({ request }) => {
  const secret = process.env['TELEGRAM_WEBHOOK_SECRET']?.trim();
  /* Sin secreto configurado, NADA es válido: falla cerrado. */
  if (!secret) return ok({ ok: false, ignored: 'not_configured' });

  const provided = request.headers.get('x-telegram-bot-api-secret-token') ?? '';
  if (!safeEqual(provided, secret)) {
    /* 401 aquí es correcto: es una petición no autenticada, no un reintento
       legítimo de Telegram. */
    return new Response(JSON.stringify({ ok: false }), {
      status: 401,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
    });
  }

  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > MAX_BODY_BYTES) return ok({ ok: false, ignored: 'too_large' });

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return ok({ ok: false, ignored: 'bad_json' });
  }

  const cq = update.callback_query;
  if (!cq?.data) return ok({ ok: true, ignored: 'not_a_callback' });

  /* Capa 2: chat privado + usuario autorizado. */
  const chatType = cq.message?.chat?.type;
  const userId = String(cq.from?.id ?? '');
  if (chatType !== 'private' || !authorizedUserIds().has(userId)) {
    return ok({ ok: false, ignored: 'not_authorized' });
  }

  const [action, draftId] = cq.data.split(':');
  if (!action || !draftId) return ok({ ok: false, ignored: 'bad_data' });

  /*
   * IDEMPOTENCIA POR UPDATE.
   *
   * Telegram reintenta el MISMO update si no recibe 200. Se reclama el
   * `update_id` con ON CONFLICT: si ya estaba, este proceso no hace nada. Es
   * la misma técnica que en el webhook de Brevo, y por la misma razón: un
   * SELECT previo deja una ventana entre la comprobación y la acción.
   */
  const updateId = String(update.update_id ?? sha256(`${cq.id}:${draftId}`));
  const db = getDb();

  const claim = await db.execute({
    sql: 'INSERT INTO processed_webhooks (provider, event_id) VALUES (?, ?) ON CONFLICT DO NOTHING',
    args: ['telegram', updateId],
  });
  if ((claim.rowsAffected ?? 0) === 0) return ok({ ok: true, ignored: 'duplicate' });

  /* Vista previa: no muta nada. */
  if (action === CALLBACK_ACTIONS.preview) {
    return ok({ ok: true, action: 'preview', draftId });
  }

  if (action === CALLBACK_ACTIONS.reject) {
    /*
     * Rechazar SÍ muta, y solo si el borrador seguía esperando. Si otro canal
     * ya lo reclamó, el UPDATE no afecta a ninguna fila y no pasa nada: nunca
     * se «despublica» algo que ya salió.
     */
    const res = await db.execute({
      sql: `UPDATE comunicat_drafts SET status = 'rejected' WHERE id = ? AND status = 'pending_approval'`,
      args: [draftId],
    });
    return ok({ ok: true, action: 'reject', changed: (res.rowsAffected ?? 0) > 0 });
  }

  if (action !== CALLBACK_ACTIONS.approve) return ok({ ok: false, ignored: 'unknown_action' });

  /* Capa 3: la reclamación atómica vive dentro de `publishDraft`. */
  const result = await publishDraft({
    db,
    draftId,
    github: {
      repo: process.env['GITHUB_REPO'] ?? '',
      branch: process.env['GITHUB_BRANCH'] ?? 'main',
      token: process.env['GITHUB_CONTENT_TOKEN'] ?? '',
    },
  });

  return ok({ ok: true, action: 'approve', result: result.kind });
};

/**
 * Envía los tres botones a Telegram. Se usa desde el generador de borradores.
 * No se llama desde el webhook: aquí solo se RECIBEN decisiones.
 */
export async function sendApprovalButtons(opts: {
  readonly chatId: string;
  readonly draftId: string;
  readonly previewUrl: string;
  readonly title: string;
  readonly fetchImpl?: typeof fetch;
}): Promise<boolean> {
  const token = process.env['TELEGRAM_BOT_TOKEN']?.trim();
  if (!token) return false;

  const mk = (action: string): string =>
    telegramCallbackData(action, 0, opts.draftId).replace('0:', '');

  const res = await (opts.fetchImpl ?? fetch)(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      chat_id: opts.chatId,
      text: `Esborrany pendent d'aprovació:\n${opts.title}\n\n${opts.previewUrl}`,
      /* Enlace, no botón de URL: el botón de URL no puede llevar firma larga. */
      reply_markup: {
        inline_keyboard: [
          [
            { text: '👁️ Veure', callback_data: mk(CALLBACK_ACTIONS.preview) },
            { text: '✅ Publicar', callback_data: mk(CALLBACK_ACTIONS.approve) },
            { text: '❌ Rebutjar', callback_data: mk(CALLBACK_ACTIONS.reject) },
          ],
        ],
      },
    }),
  });

  return res.ok;
}
