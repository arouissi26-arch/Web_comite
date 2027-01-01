/**
 * src/lib/server/email.ts — Brevo (API v3) con cuota atómica.
 *
 * REGLAS
 *  · Único proveedor de correo. `fetch` nativo, sin SDK.
 *  · La cuota diaria se RESERVA antes de llamar al proveedor, en una sola
 *    sentencia atómica. Si el envío falla, la cuota NO se devuelve: es mejor
 *    quedarse corto que pasarse del plan (que puede generar cargos).
 *  · Un timeout después de transmitir es un resultado AMBIGUO: el correo puede
 *    haber salido. Se marca `unknown` y NO se reintenta a ciegas.
 *  · Cada destinatario lleva su propio enlace de baja (RFC 8058), nunca
 *    compartido entre suscriptores.
 *
 * NO PROBADO: el comportamiento real de Brevo (límites por plan, conservación
 * de cabeceras List-Unsubscribe) requiere credenciales. Aquí se implementa el
 * contrato documentado y se marca lo que no se puede verificar.
 */
import { CORREO_COMISION } from '../correo';
import type { Db } from './db';

/*
 * COLORES DEL CORREO — literales a propósito.
 *
 * Un cliente de correo (Gmail, Outlook) no resuelve `var(--token)` ni carga
 * tokens.css: los estilos tienen que ir inline. Estos cuatro valores son la
 * pareja tipográfica del sistema visual, no colores nuevos. La exención del
 * guardián de tokens está declarada archivo por archivo en
 * scripts/check-tokens.mjs.
 */
export const MAIL_PALETTE = {
  ink: '#1a1a1a',
  paper: '#ffffff',
  muted: '#555555',
} as const;

export const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

export type SendResult =
  | { readonly ok: true; readonly messageId: string }
  | {
      readonly ok: false;
      readonly reason: 'quota_exhausted' | 'ambiguous' | 'rejected' | 'network';
    };

export interface EmailAddress {
  readonly email: string;
  readonly name?: string;
}

export interface SendInput {
  readonly to: EmailAddress;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  /** Reply-To controlado por el servidor; nunca el del usuario sin validar. */
  readonly replyTo?: EmailAddress;
  /** Enlace de baja individual (RFC 8058). */
  readonly unsubscribeUrl?: string;
  readonly tag?: string;
}

/* ── Cuota diaria ────────────────────────────────────────────────────────── */

export function dailyCap(): number {
  const fromEnv = Number(process.env['BREVO_DAILY_CAP'] ?? '300');
  return Number.isFinite(fromEnv) && fromEnv > 0 ? Math.floor(fromEnv) : 300;
}

export function utcDay(nowMs: number = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

/**
 * Intenta reservar una unidad de cuota.
 *
 * ATOMICIDAD: el `ON CONFLICT DO UPDATE … WHERE used < cap` es una sola
 * sentencia. Si la condición no se cumple, no se actualiza ninguna fila y
 * `rowsAffected` es 0: otra petición simultánea acaba de consumir el último
 * hueco. Sin esta cláusula WHERE, dos funciones podrían leer el mismo valor y
 * ambas pasar del límite.
 */
export async function reserveQuota(
  db: Db,
  cap: number = dailyCap(),
  nowMs: number = Date.now(),
): Promise<boolean> {
  const day = utcDay(nowMs);
  const res = await db.execute({
    sql: `INSERT INTO email_quota (day_date, used) VALUES (?, 1)
          ON CONFLICT (day_date) DO UPDATE SET used = used + 1
          WHERE used < ?
          RETURNING used`,
    args: [day, cap],
  });
  return (res.rowsAffected ?? 0) > 0 || res.rows.length > 0;
}

/** Cuota usada hoy (para el panel). */
export async function quotaUsedToday(db: Db, nowMs: number = Date.now()): Promise<number> {
  const res = await db.execute({
    sql: 'SELECT used FROM email_quota WHERE day_date = ?',
    args: [utcDay(nowMs)],
  });
  const raw = res.rows[0]?.['used'];
  return typeof raw === 'number' ? raw : Number(raw ?? 0);
}

/* ── Cabeceras RFC 8058 ──────────────────────────────────────────────────── */

/**
 * Cabecera List-Unsubscribe con el enlace individual y su one-click.
 *
 * Brevo v3 permite pasar cabeceras personalizadas por envío con el campo
 * `headers`. Si el plan no lo permite, el enlace sigue estando en el pie del
 * correo: la baja funciona igual, solo se pierde el botón nativo del cliente
 * de correo. Marcar como NO PROBADO hasta probarlo con credenciales.
 */
export function unsubscribeHeaders(unsubscribeUrl: string): Record<string, string> {
  return {
    'List-Unsubscribe': `<${unsubscribeUrl}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  };
}

/* ── Envío ───────────────────────────────────────────────────────────────── */

interface BrevoResponse {
  messageId?: string;
  messageIds?: string[];
}

export interface SendDeps {
  readonly fetchImpl?: typeof fetch;
  readonly apiKey?: string;
  readonly timeoutMs?: number;
}

function readApiKey(deps: SendDeps): string {
  const key = deps.apiKey?.trim() ?? process.env['BREVO_API_KEY']?.trim();
  if (!key) throw new Error('Falta BREVO_API_KEY.');
  return key;
}

function sender(): EmailAddress {
  const email = process.env['BREVO_SENDER_EMAIL']?.trim() || CORREO_COMISION;
  return { email, name: process.env['BREVO_SENDER_NAME']?.trim() ?? 'CEFA' };
}

/**
 * Envía un correo. Nunca lanza por fallos del proveedor: devuelve un resultado.
 *
 * IMPORTANTE: la reserva de cuota la hace el LLAMANTE (y registra la fila en
 * `email_sends` en estado `processing`) antes de entrar aquí. Así un fallo
 * entre la reserva y el envío queda visible y recuperable.
 */
export async function sendEmail(
  input: SendInput,
  deps: SendDeps = {},
  nowMs: number = Date.now(),
): Promise<SendResult> {
  const timeoutMs = deps.timeoutMs ?? 15_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let transmitted = false;

  /*
   * La configuración se lee FUERA del try a propósito. Antes estaba dentro y
   * un BREVO_API_KEY ausente se convertía en `reason: 'network'`: el correo se
   * perdía en silencio y el log decía «problema de red». Un error de
   * configuración tiene que doler en el sitio correcto.
   */
  const key = readApiKey(deps);
  const from = sender();

  try {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (input.unsubscribeUrl) {
      Object.assign(headers, unsubscribeHeaders(input.unsubscribeUrl));
    }

    const body: Record<string, unknown> = {
      sender: from,
      to: [{ email: input.to.email, ...(input.to.name ? { name: input.to.name } : {}) }],
      subject: input.subject,
      htmlContent: input.html,
      textContent: input.text,
      headers,
      ...(input.replyTo ? { replyTo: input.replyTo } : {}),
      ...(input.tag ? { tags: [input.tag] } : {}),
    };

    const doFetch = deps.fetchImpl ?? fetch;
    transmitted = true;
    const res = await doFetch(BREVO_ENDPOINT, {
      method: 'POST',
      headers: { 'api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (res.status === 429 || res.status === 402) return { ok: false, reason: 'quota_exhausted' };
    if (!res.ok) {
      /* Estado y código de Brevo: sin ellos «rejected» no se puede arreglar.
         El texto no se registra: puede llevar direcciones. */
      const cuerpo = (await res.json().catch(() => ({}))) as { code?: unknown };
      const codigo = typeof cuerpo.code === 'string' ? cuerpo.code.slice(0, 40) : 'sin-codigo';
      console.error(`[email] Brevo rechazó el envío: HTTP ${res.status} ${codigo}`);
      return { ok: false, reason: 'rejected' };
    }

    const parsed = (await res.json().catch(() => ({}))) as BrevoResponse;
    const messageId = parsed.messageId ?? parsed.messageIds?.[0] ?? '';
    return { ok: true, messageId };
  } catch (error) {
    /*
     * Si ya se transmitió la petición y falló el timeout/red, el resultado es
     * AMBIGUO: Brevo pudo haber aceptado el correo. Se devuelve `ambiguous`
     * para que el llamante marque `unknown` y NO reintente a ciegas.
     */
    const aborted = error instanceof Error && error.name === 'AbortError';
    if (transmitted && aborted) return { ok: false, reason: 'ambiguous' };
    return { ok: false, reason: 'network' };
  } finally {
    clearTimeout(timer);
    void nowMs;
  }
}

/* ── Plantillas mínimas (texto plano + HTML sobrio) ──────────────────────── */

export interface ConfirmEmailInput {
  readonly email: string;
  readonly lang: 'ca' | 'es';
  readonly confirmUrl: string;
  readonly unsubUrl: string;
}

/** Correo de confirmación de alta. Sin imágenes, sin seguimiento. */
export function confirmEmail(input: ConfirmEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const ca = input.lang === 'ca';
  const subject = ca
    ? 'Confirma la teva subscripció als avisos de la CEFA'
    : 'Confirma tu suscripción a los avisos de la CEFA';

  const text = ca
    ? `Has demanat rebre avisos de la CEFA.\n\nPer confirmar-ho, obre aquest enllaç:\n${input.confirmUrl}\n\nCaduca en 48 hores. Si no ho has demanat tu, ignora aquest correu.\n\nBaja: ${input.unsubUrl}`
    : `Has pedido recibir avisos de la CEFA.\n\nPara confirmarlo, abre este enlace:\n${input.confirmUrl}\n\nCaduca en 48 horas. Si no lo has pedido tú, ignora este correo.\n\nBaja: ${input.unsubUrl}`;

  const html = `<!doctype html><html lang="${input.lang}"><head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>
<body style="font-family:Georgia,serif;line-height:1.5;color:#111;max-width:34rem;margin:2rem auto;padding:0 1rem">
<p>${ca ? 'Has demanat rebre avisos de la CEFA.' : 'Has pedido recibir avisos de la CEFA.'}</p>
<p><a href="${escapeHtml(input.confirmUrl)}">${ca ? 'Confirmar la subscripció' : 'Confirmar la suscripción'}</a></p>
<p style="font-size:.9em;color:${MAIL_PALETTE.muted}">${ca ? 'Caduca en 48 hores. Si no ho has demanat tu, ignora aquest correu.' : 'Caduca en 48 horas. Si no lo has pedido tú, ignora este correo.'}</p>
<p style="font-size:.85em"><a href="${escapeHtml(input.unsubUrl)}" style="color:${MAIL_PALETTE.muted}">${ca ? 'Donar-me de baixa' : 'Darme de baja'}</a></p>
</body></html>`;

  return { subject, html, text };
}

/** Escape mínimo para interpolar en HTML de correo. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
