/**
 * avisos.ts — avisos escritos a mano para los suscriptores confirmados.
 *
 * REGLAS
 *  · Los escribe un administrador. Sin IA.
 *  · No salen hasta que tienen los mismos síes que un comunicado (tres miembros
 *    distintos). Si el texto cambia, los síes anteriores dejan de contar.
 *  · Se guarda como borrador, se revisa y solo entonces se envía. Una vez
 *    empezado el envío el texto NO cambia: quien lo reciba mañana tiene que
 *    leer lo mismo que quien lo recibió hoy.
 *  · La lista de destinatarios se fija al empezar. Continuar un envío no añade
 *    a quien se suscribió después.
 *  · El envío deja un margen de la cuota diaria libre, para que un aviso no
 *    impida entrar al panel ni confirmar una suscripción ese día.
 *
 * Se guardan en `settings` (clave `aviso:<id>`): no necesita migración.
 */
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import type { Db } from './db';
import { approvalState } from './approvals';
import { enqueueCampaign, processBatch } from './broadcast';
import { dailyCap, reserveQuota, sendEmail, type SendDeps } from './email';
import { plantillaCorreo } from './correo-plantilla';
import { unsubscribeUrl } from './subscriptions';
import { siteUrl } from './site-url';

export type Lang = 'ca' | 'es';

const PREFIJO = 'aviso:';
export const ID_AVISO = /^av_[0-9a-f]{16}$/;

/** Correos que un aviso deja sin gastar cada día. */
export const MARGEN_CUOTA = 30;
/** Tras este tiempo no se empieza ningún correo más (la función corta a 45 s). */
export const PRESUPUESTO_MS = 25_000;

const asunto = z
  .string()
  .trim()
  .min(5, 'asunto_corto')
  .max(120, 'asunto_largo')
  .regex(/^[^\r\n]*$/, 'asunto_salto');
const texto = z
  .string()
  .transform((s) => s.replace(/\r\n?/g, '\n').trim())
  .pipe(z.string().min(20, 'texto_corto').max(4000, 'texto_largo'));

export const avisoInput = z.object({
  asuntoCa: asunto,
  textoCa: texto,
  asuntoEs: asunto,
  textoEs: texto,
});
export type AvisoInput = z.infer<typeof avisoInput>;

export interface Aviso extends AvisoInput {
  readonly id: string;
  /** Nombre de quien lo escribió. */
  readonly autor: string;
  /** Cambia con cada guardado: lo que se confirma es lo que se envía. */
  readonly version: string;
  /** Cuándo empezó el envío; `null` mientras es borrador. */
  readonly enviado: string | null;
}

export interface EstadoEnvio {
  readonly enviados: number;
  readonly pendientes: number;
  readonly fallidos: number;
  /** Puede que salieran o no: no se reintentan a ciegas. */
  readonly sinConfirmar: number;
  /** Se dieron de baja antes de que les tocara. */
  readonly bajas: number;
}

export async function leerAviso(db: Db, id: string): Promise<Aviso | null> {
  if (!ID_AVISO.test(id)) return null;
  const res = await db.execute({
    sql: 'SELECT value FROM settings WHERE key = ?',
    args: [PREFIJO + id],
  });
  const raw = res.rows[0]?.['value'];
  return typeof raw === 'string' ? (JSON.parse(raw) as Aviso) : null;
}

async function escribir(db: Db, aviso: Aviso, nowMs: number): Promise<void> {
  await db.execute({
    sql: `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
          ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [PREFIJO + aviso.id, JSON.stringify(aviso), new Date(nowMs).toISOString()],
  });
}

/** Crea o corrige un borrador. `null` si ya se empezó a enviar o no existe. */
export async function guardarAviso(
  db: Db,
  datos: AvisoInput,
  autor: string,
  id: string | null = null,
  nowMs = Date.now(),
): Promise<Aviso | null> {
  if (id) {
    const previo = await leerAviso(db, id);
    if (!previo || previo.enviado) return null;
  }
  const aviso: Aviso = {
    ...datos,
    id: id ?? `av_${randomBytes(8).toString('hex')}`,
    autor,
    version: randomBytes(6).toString('hex'),
    enviado: null,
  };
  await escribir(db, aviso, nowMs);
  return aviso;
}

export async function listarAvisos(db: Db, limite = 10): Promise<Aviso[]> {
  const res = await db.execute({
    sql: "SELECT value FROM settings WHERE key LIKE 'aviso:%' ORDER BY updated_at DESC LIMIT ?",
    args: [limite],
  });
  return res.rows.map((r: Record<string, unknown>) => JSON.parse(String(r['value'])) as Aviso);
}

export async function destinatarios(db: Db): Promise<{ total: number; ca: number; es: number }> {
  const res = await db.execute({
    sql: "SELECT lang, COUNT(*) AS n FROM subscribers WHERE status = 'confirmed' GROUP BY lang",
    args: [],
  });
  let ca = 0;
  let es = 0;
  for (const r of res.rows as Array<Record<string, unknown>>) {
    if (r['lang'] === 'es') es += Number(r['n']);
    else ca += Number(r['n']);
  }
  return { total: ca + es, ca, es };
}

export async function estadoEnvio(db: Db, id: string): Promise<EstadoEnvio> {
  const res = await db.execute({
    sql: 'SELECT status, COUNT(*) AS n FROM broadcast_queue WHERE campaign = ? GROUP BY status',
    args: [id],
  });
  const n = new Map(
    (res.rows as Array<Record<string, unknown>>).map((r) => [String(r['status']), Number(r['n'])]),
  );
  return {
    enviados: n.get('sent') ?? 0,
    pendientes: n.get('pending') ?? 0,
    fallidos: n.get('failed') ?? 0,
    sinConfirmar: (n.get('unknown') ?? 0) + (n.get('sending') ?? 0),
    bajas: n.get('skipped') ?? 0,
  };
}

/** El correo tal y como llega: lo usan el envío, la prueba y la vista previa. */
export function correoDeAviso(
  aviso: Aviso,
  lang: Lang,
  unsubUrl: string,
): { subject: string; html: string; text: string } {
  const ca = lang === 'ca';
  const subject = ca ? aviso.asuntoCa : aviso.asuntoEs;
  const parrafos = (ca ? aviso.textoCa : aviso.textoEs).split(/\n{2,}/);
  const web = `${(siteUrl() ?? 'https://www.cefa.cat').replace(/\/+$/, '')}/${lang}/`;
  const verWeb = ca ? 'Veure la web' : 'Ver la web';
  const motivo = ca
    ? 'Reps aquest correu perquè et vas subscriure als avisos de la CEFA.'
    : 'Recibes este correo porque te suscribiste a los avisos de la CEFA.';
  const baja = ca ? 'Donar-me de baixa' : 'Darme de baja';

  return {
    subject,
    html: plantillaCorreo({
      lang,
      titulo: subject,
      resumen: (parrafos[0] ?? '').replace(/\n/g, ' ').slice(0, 120),
      parrafos,
      boton: { texto: verWeb, url: web },
      nota: motivo,
      baja: { texto: baja, url: unsubUrl },
    }),
    text: `${subject}\n\n${parrafos.join('\n\n')}\n\n${verWeb}: ${web}\n\n${motivo}\n${baja}: ${unsubUrl}`,
  };
}

/** ¿Falta algo para poder enviar? Se comprueba ANTES de tocar la cola. */
export function faltaParaEnviar(): string | null {
  if (!process.env['BREVO_API_KEY']?.trim()) return 'BREVO_API_KEY';
  if (!siteUrl()) return 'SITE_URL';
  try {
    unsubscribeUrl('comprovacio', 'https://example.org', 'ca');
  } catch {
    return 'TOKEN_HMAC_SECRET';
  }
  return null;
}

export const siesDeAviso = (db: Db, aviso: Aviso) => approvalState(db, aviso.id, aviso.version);

/** El sí de un miembro al texto ACTUAL. Repetirlo no lo cuenta dos veces. */
export async function aprobarAviso(
  db: Db,
  aviso: Aviso,
  miembro: { readonly id: string; readonly name: string },
  nowMs = Date.now(),
): Promise<void> {
  await db.execute({
    sql: `INSERT INTO comunicat_approvals (draft_id, member_id, member_name, approved_at, content_hash)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT (draft_id, member_id) DO UPDATE SET
            member_name = excluded.member_name,
            approved_at = excluded.approved_at,
            content_hash = excluded.content_hash`,
    args: [aviso.id, miembro.id, miembro.name, new Date(nowMs).toISOString(), aviso.version],
  });
}

export type Parada = 'completo' | 'tiempo' | 'cuota' | 'fallos' | 'sin_sies';

/**
 * Empieza o continúa un envío. Se puede llamar las veces que haga falta: a
 * nadie le llega dos veces.
 */
export async function enviarAviso(
  db: Db,
  aviso: Aviso,
  opts: { fetchImpl?: typeof fetch; presupuestoMs?: number } = {},
): Promise<Parada> {
  const base = siteUrl();
  if (!base) throw new Error('Falta SITE_URL.');

  if (!aviso.enviado) {
    /* Aquí y no solo en la página: sin los síes no hay forma de encolar. */
    if (!(await siesDeAviso(db, aviso)).canPublish) return 'sin_sies';
    await enqueueCampaign(db, aviso.id);
    await escribir(db, { ...aviso, enviado: new Date().toISOString() }, Date.now());
  }

  const tope = dailyCap() - Math.min(MARGEN_CUOTA, Math.floor(dailyCap() / 5));
  const fin = Date.now() + (opts.presupuestoMs ?? PRESUPUESTO_MS);

  for (;;) {
    const r = await processBatch({
      db,
      campaign: aviso.id,
      siteUrl: base,
      subject: (l) => correoDeAviso(aviso, l, '').subject,
      html: (l, u) => correoDeAviso(aviso, l, u).html,
      text: (l, u) => correoDeAviso(aviso, l, u).text,
      fetchImpl: opts.fetchImpl,
      cap: tope,
      deadlineMs: fin,
    });
    if ((await estadoEnvio(db, aviso.id)).pendientes === 0) return 'completo';
    if (r.quotaExhausted) return 'cuota';
    /* Un lote entero rechazado es un fallo de configuración: se para antes de
       quemar la lista. */
    if (r.sent === 0 && r.failed > 0) return 'fallos';
    if (Date.now() >= fin || r.sent + r.failed + r.ambiguous === 0) return 'tiempo';
  }
}

/** Los rechazados vuelven a la cola. Los «sin confirmar» NO. */
export async function reintentarFallidos(db: Db, id: string): Promise<void> {
  await db.execute({
    sql: `UPDATE broadcast_queue SET status = 'pending', attempts = 0, last_error = NULL
          WHERE campaign = ? AND status = 'failed'`,
    args: [id],
  });
}

/** Manda las dos versiones a quien lo está escribiendo, y a nadie más. */
export async function enviarPrueba(
  db: Db,
  aviso: Aviso,
  email: string,
  deps: SendDeps = {},
): Promise<boolean> {
  for (const lang of ['ca', 'es'] as const) {
    if (!(await reserveQuota(db))) return false;
    const correo = correoDeAviso(aviso, lang, `${siteUrl() ?? ''}/${lang}/`);
    const res = await sendEmail(
      { to: { email }, ...correo, subject: `[Prova] ${correo.subject}` },
      deps,
    );
    if (!res.ok) return false;
  }
  return true;
}
