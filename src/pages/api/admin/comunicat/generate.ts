/**
 * POST /api/admin/comunicat/generate — prepara un borrador. NO publica.
 *
 * ORDEN
 *  1. Sesión de administrador + CSRF + Origin. Antes de leer el cuerpo.
 *  2. Zod.
 *  3. Descarga de la fuente con `safeFetchPublic` (HTTPS, allowlist, sin red
 *     interna, límites).
 *  4. Groq. DeepSeek SOLO si está habilitado, verificado y la fuente es
 *     pública. Apagado por defecto.
 *  5. Evidencia LITERAL: cada dato extraído debe aparecer en el texto de la
 *     fuente. Si no aparece, se descarta. No se «confía» en el modelo.
 *  6. Assembler determinista → borrador `pending_approval` con caducidad.
 *
 * QUIÉN APRUEBA: una persona, por el panel o por Telegram. Este endpoint no
 * tiene forma de publicar: de `publishing.ts` solo importa utilidades de LECTURA
 * (listar números ya usados), nunca `publishDraft`.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../../../lib/server/db';
import { verifySession, verifyCsrf, originAllowed } from '../../../../lib/server/admin-auth';
import { safeFetchPublic } from '../../../../lib/server/safe-fetch';
import { extractFacts } from '../../../../lib/server/ai/redactor';
import {
  assembleComunicat,
  MissingRequirementsError,
} from '../../../../lib/server/comunicat-assembler';
import { sha256 } from '../../../../lib/server/crypto';
import {
  listComunicatFiles,
  nextNumber,
  numbersFromFiles,
  type GitHubDeps,
} from '../../../../lib/server/publishing';
import { sendApprovalButtons } from '../../webhooks/telegram';

export const prerender = false;

/** Un borrador caduca a las 48 h: si nadie lo aprueba, no se publica nunca. */
export const DRAFT_TTL_MS = 48 * 60 * 60 * 1000;

/** Petición: una URL, un idioma y un token CSRF. 8 KB es holgado. */
const MAX_BODY_BYTES = 8 * 1024;

const input = z.object({
  sourceUrl: z.url().startsWith('https://').max(500),
  lang: z.enum(['ca', 'es']).default('ca'),
  strikeRef: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  csrf: z.string().min(16).max(200),
});

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export const POST: APIRoute = async ({ request, cookies }) => {
  /* 1 · Auth ANTES de leer nada del cuerpo. */
  if (!originAllowed(request)) return json({ ok: false, code: 'bad_origin' }, 403);

  const session = await verifySession(cookies, getDb());
  if (!session.ok) return json({ ok: false, code: 'unauthorized' }, 401);

  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > MAX_BODY_BYTES) return json({ ok: false, code: 'invalid_input' }, 413);

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ ok: false, code: 'invalid_input' }, 400);
  }

  const parsed = input.safeParse(raw);
  if (!parsed.success) return json({ ok: false, code: 'invalid_input' }, 400);
  if (!(await verifyCsrf(getDb(), session.value, parsed.data.csrf))) {
    return json({ ok: false, code: 'bad_csrf' }, 403);
  }

  /* 3 · Fuente pública. */
  const source = await safeFetchPublic(parsed.data.sourceUrl);
  if (!source.ok)
    return json({ ok: false, code: 'source_unavailable', reason: source.reason }, 422);

  /* 4 · Extracción. DeepSeek solo si `ALLOW_DEEPSEEK_REDACTOR=true` Y hay
     clave Y modelo: `extractFacts` lo decide leyendo el entorno. */
  const extraction = await extractFacts({
    sourceText: source.text,
    sourceUrl: source.finalUrl,
    sourceTitle: parsed.data.sourceUrl,
    lang: parsed.data.lang,
    allowFallback: process.env['ALLOW_DEEPSEEK_REDACTOR'] === 'true',
  });

  if (!extraction.ok) {
    return json({ ok: false, code: 'extraction_failed', reason: extraction.reason }, 422);
  }

  /* 5 · Assembler. La comprobación de que cada dato está LITERALMENTE en la
     fuente la hace `dropUnsupportedFields` dentro del redactor; el assembler
     solo compone. */
  const now = Date.now();
  const year = Number(parsed.data.strikeRef?.slice(0, 4) ?? new Date(now).getUTCFullYear());

  const db = getDb();

  /*
   * NÚMERO CORRELATIVO: Git es la verdad.
   *
   * Antes salía de `count(*)` de borradores publicados en la base: en una base
   * nueva daba 1 aunque en Git ya existieran ccv-2027-001..003, y el comunicado
   * habría pisado el archivo existente. Ahora es el máximo +1 entre lo que hay
   * en la rama y los borradores vivos (pendientes, en publicación o publicados),
   * para que dos borradores a la vez no compartan número. Un borrador caducado
   * deja un hueco: es preferible a reutilizar un número.
   *
   * Si GitHub no está configurado o no responde, se rechaza: adivinar el número
   * sin mirar Git es exactamente el fallo que esto corrige.
   */
  const token = process.env['GITHUB_CONTENT_TOKEN']?.trim();
  const repo = process.env['GITHUB_REPO']?.trim();
  if (!token || !repo) return json({ ok: false, code: 'github_not_configured' }, 503);
  const github: GitHubDeps = {
    repo,
    branch: process.env['GITHUB_BRANCH']?.trim() || 'main',
    token,
  };

  let gitNumbers: number[];
  try {
    gitNumbers = numbersFromFiles(await listComunicatFiles(github), year);
  } catch {
    return json({ ok: false, code: 'github_unavailable' }, 502);
  }
  const live = await db.execute({
    sql: `SELECT number FROM comunicat_drafts
          WHERE year = ? AND status IN ('pending_approval', 'publishing', 'published')`,
    args: [year],
  });
  const dbNumbers = live.rows.map((r) => Number(r['number'])).filter((n) => Number.isInteger(n));
  const number = nextNumber([...gitNumbers, ...dbNumbers]);

  let assembled;
  try {
    assembled = assembleComunicat({
      extraction: extraction.extraction,
      year,
      number,
      publishedAt: new Date(now).toISOString(),
    });
  } catch (error) {
    /*
     * BLOQUEANTE-1 (ARCHITECTURE.md § 17): no hay procedimiento oficial del
     * centro sobre huelga, así que el bloque de requisitos está vacío y el
     * assembler se niega a montar el comunicado. Este es el comportamiento
     * correcto: NO se rellena el hueco con texto inventado. Se informa a quien
     * administra qué falta exactamente.
     */
    if (error instanceof MissingRequirementsError) {
      return json(
        {
          ok: false,
          code: 'missing_center_requirements',
          text: 'Falta el bloc de requisits del centre (procediment oficial). No es pot generar el comunicat sense aquesta font.',
        },
        409,
      );
    }
    throw error;
  }

  const id = `d_${sha256(`${source.finalUrl}:${now}`).slice(0, 16)}`;
  const contentHash = sha256(JSON.stringify(assembled.frontmatter));

  await db.execute({
    sql: `INSERT INTO comunicat_drafts
            (id, status, lang_ca, lang_es, title_ca, title_es, body_ca, body_es,
             strike_ref, number, year, base_sha, content_hash, created_at, expires_at)
          VALUES (?, 'pending_approval', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      'ca',
      'es',
      assembled.displayNumber,
      assembled.displayNumber,
      assembled.markdownCa,
      assembled.markdownEs,
      parsed.data.strikeRef ?? null,
      number,
      year,
      '',
      contentHash,
      new Date(now).toISOString(),
      new Date(now + DRAFT_TTL_MS).toISOString(),
    ],
  });

  /*
   * AVISO A TELEGRAM.
   *
   * Este paso FALTABA: `sendApprovalButtons` existía y estaba probada, pero
   * nadie la llamaba. Un borrador se creaba y se quedaba ahí: el aprobador no
   * se enteraba de que había algo que aprobar salvo que entrara al panel por
   * su cuenta. La revisión humana es la única barrera antes de publicar, así
   * que si el aviso no llega, esa barrera se convierte en un paso que hay que
   * recordar mirar.
   *
   * SI FALLA, NO SE PIERDE EL BORRADOR: el borrador ya está en la base y
   * sigue siendo aprobable desde el panel. Solo se devuelve `notified: false`
   * para que el panel pueda avisar de que hay que aprobarlo a mano.
   */
  const chatId = process.env['TELEGRAM_CHAT_ID']?.trim();
  let notified = false;
  if (chatId) {
    const site = (process.env['SITE_URL'] ?? '').replace(/\/$/, '');
    notified = await sendApprovalButtons({
      chatId,
      draftId: id,
      previewUrl: `${site}/ca/admin/#drafts`,
      title: `Comunicat ${assembled.displayNumber}`,
    }).catch(() => false);
  }

  return json({
    ok: true,
    draftId: id,
    displayNumber: assembled.displayNumber,
    provider: extraction.provider,
    status: 'pending_approval',
    notified,
    expiresAt: new Date(now + DRAFT_TTL_MS).toISOString(),
  });
};
