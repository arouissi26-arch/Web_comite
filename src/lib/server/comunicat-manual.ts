/**
 * lib/server/comunicat-manual.ts — comunicados escritos A MANO desde el panel.
 *
 * POR QUÉ EXISTE
 * `/api/admin/comunicat/generate` solo sabe montar un borrador a partir de una
 * fuente pública externa. No había forma de que la comisión escribiera su
 * propio comunicado. Esto añade esa vía SIN abrir ningún atajo:
 *
 *   · Crea un borrador `pending_approval`, igual que el generador. NO publica.
 *   · Publicar sigue exigiendo los tres síes de miembros distintos
 *     (`publishDraft` → `assertPublishable`). Este módulo ni lo importa.
 *   · Ninguna IA interviene: el texto lo escribe una persona.
 *   · El número correlativo lo decide el servidor (Git + borradores vivos),
 *     nunca el formulario.
 *   · El bloque «Requisitos del centro» NO se escribe a mano: si se pide, se
 *     añade el texto determinista de `CENTER_REQUIREMENTS`.
 *
 * Markdown, no HTML: un `<script>` en el cuerpo se rechaza en la entrada. Lo
 * aprueban tres personas, pero un error de pegado no debe llegar a Git.
 */
import { z } from 'zod';
import type { Db } from './db';
import { sha256 } from './crypto';
import { listComunicatFiles, nextNumber, numbersFromFiles, type GitHubDeps } from './publishing';
import { CENTER_REQUIREMENTS, formatNumber, requirementsBlocked } from './comunicat-assembler';

/** Un borrador caduca a las 48 h (igual que el generado). */
export const MANUAL_DRAFT_TTL_MS = 48 * 60 * 60 * 1000;

export const MAX_TITLE = 140;
export const MIN_BODY = 40;
export const MAX_BODY = 12_000;

/** Etiqueta o comentario HTML: `<p`, `</a`, `<!--`. `a < b` no cuenta. */
const HTML = /<\s*(?:\/?[a-zA-Z]|!)/;

const titulo = z
  .string()
  .trim()
  .min(3, 'title_short')
  .max(MAX_TITLE, 'title_long')
  .refine((v) => !HTML.test(v) && !/[\r\n]/.test(v), 'title_format');

const cuerpo = z
  .string()
  .transform((v) => v.replace(/\r\n/g, '\n').trim())
  .pipe(
    z
      .string()
      .min(MIN_BODY, 'body_short')
      .max(MAX_BODY, 'body_long')
      .refine((v) => !HTML.test(v), 'body_html'),
  );

/** Texto corto de una línea o varias, sin HTML; vacío = no rellenado. */
const opcional = (max: number) =>
  z
    .string()
    .transform((v) => v.replace(/\r\n/g, '\n').trim())
    .pipe(
      z
        .string()
        .max(max, 'strike_long')
        .refine((v) => !HTML.test(v), 'body_html'),
    )
    .default('');

export const manualInput = z.object({
  titleCa: titulo,
  titleEs: titulo,
  bodyCa: cuerpo,
  bodyEs: cuerpo,
  /** Convocatoria a la que se refiere (YYYY-MM-DD), si aplica. */
  strikeRef: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'strike_format')
    /* Un 30 de febrero acabaría publicado en el calendario. */
    .refine((v) => {
      const t = Date.parse(`${v}T12:00:00Z`);
      return !Number.isNaN(t) && new Date(t).toISOString().startsWith(v);
    }, 'strike_format')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  /** Añadir al final el bloque determinista de requisitos del centro. */
  includeRequirements: z.boolean().default(true),
  /* Los tres juntos crean la ficha del calendario; los tres vacíos, no. */
  convenedBy: opcional(160),
  causesCa: opcional(600),
  causesEs: opcional(600),
});

/** La ficha en frases, para que quien aprueba la lea sin ver el archivo. */
export function resumenVaga(md: string): string[] {
  const valor = (clave: string): string => {
    const v = new RegExp(`^ *${clave}: (.*)$`, 'm').exec(md)?.[1] ?? '';
    return v.startsWith('"') ? (JSON.parse(v) as string) : v.replaceAll("'", '');
  };
  const [dia = '', hora = ''] = valor('startsAt').split('T');
  return [
    `Dia: ${dia.split('-').reverse().join('/')}, de ${hora.slice(0, 5)} a ${valor('endsAt').split('T')[1]?.slice(0, 5)}`,
    `Convoca: ${valor('convenedBy')}`,
    `Motius: ${valor('ca')}`,
    `Motivos: ${valor('es')}`,
  ];
}

/** ¿Está la ficha a medias, o sin fecha? */
export function fichaIncompleta(i: {
  readonly strikeRef?: string | undefined;
  readonly convenedBy: string;
  readonly causesCa: string;
  readonly causesEs: string;
}): 'strike_incomplete' | 'strike_nodate' | null {
  const llenos = [i.convenedBy, i.causesCa, i.causesEs].filter((v) => v !== '').length;
  if (llenos === 0) return null;
  if (!i.strikeRef) return 'strike_nodate';
  return llenos === 3 ? null : 'strike_incomplete';
}

/** Desfase de Europe/Madrid ese día: +01:00 en invierno, +02:00 en verano. */
function desfaseMadrid(dia: string): string {
  const parte = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Madrid',
    timeZoneName: 'longOffset',
  })
    .formatToParts(new Date(`${dia}T12:00:00Z`))
    .find((p) => p.type === 'timeZoneName')!.value;
  return parte.replace('GMT', '') || '+00:00';
}

/** El archivo `src/content/vagues/<fecha>.md` que se publicará. */
export function renderVaga(
  i: {
    readonly strikeRef: string;
    readonly convenedBy: string;
    readonly causesCa: string;
    readonly causesEs: string;
  },
  comunicat: number,
  nowMs: number,
): string {
  const z = desfaseMadrid(i.strikeRef);
  return [
    '---',
    `ref: '${i.strikeRef}'`,
    `startsAt: '${i.strikeRef}T08:00:00${z}'`,
    `endsAt: '${i.strikeRef}T23:59:00${z}'`,
    `convenedBy: ${JSON.stringify(i.convenedBy)}`,
    `verifiedAt: '${new Date(nowMs).toISOString().replace(/\.\d{3}Z$/, 'Z')}'`,
    'causes:',
    `  ca: ${JSON.stringify(i.causesCa)}`,
    `  es: ${JSON.stringify(i.causesEs)}`,
    `statStatement: ${comunicat}`,
    '---',
    '',
  ].join('\n');
}

export type ManualInput = z.infer<typeof manualInput>;

const HEADING = {
  ca: 'Requisits i procediment del centre',
  es: 'Requisitos y procedimiento del centro',
} as const;

/** El bloque del centro tal y como lo monta el assembler, por idioma. */
export function requirementsSection(lang: 'ca' | 'es'): string {
  const items = lang === 'ca' ? CENTER_REQUIREMENTS.ca : CENTER_REQUIREMENTS.es;
  return `## ${HEADING[lang]}\n\n${items.map((r) => `- ${r}`).join('\n')}`;
}

/** Cuerpo final: el texto escrito + (opcional) el bloque del centro. */
export function composeBody(lang: 'ca' | 'es', text: string, includeRequirements: boolean): string {
  if (!includeRequirements || requirementsBlocked()) return text;
  return `${text}\n\n${requirementsSection(lang)}`;
}

export type CreateManualResult =
  | { readonly ok: true; readonly draftId: string; readonly displayNumber: string }
  | { readonly ok: false; readonly code: 'number_taken' };

export interface CreateManualOptions {
  readonly db: Db;
  readonly input: ManualInput;
  readonly year: number;
  /** Número ya calculado (máximo de Git y de borradores vivos, +1). */
  readonly number: number;
  readonly nowMs: number;
  /** Ya hay ficha para esa fecha: no se pisa. */
  readonly vagaExistente?: boolean;
}

/**
 * Inserta el borrador. `content_hash` cubre título y cuerpo en los dos
 * idiomas: si algo cambiara después, los síes anteriores dejarían de contar.
 */
export async function createManualDraft(opts: CreateManualOptions): Promise<CreateManualResult> {
  const { db, input, year, number, nowMs } = opts;
  const bodyCa = composeBody('ca', input.bodyCa, input.includeRequirements);
  const bodyEs = composeBody('es', input.bodyEs, input.includeRequirements);
  const createdAt = new Date(nowMs).toISOString();
  const ficha =
    input.strikeRef && input.convenedBy && !opts.vagaExistente
      ? renderVaga({ ...input, strikeRef: input.strikeRef }, number, nowMs)
      : null;
  const id = `d_${sha256(`manual:${year}:${number}:${nowMs}:${input.titleCa}`).slice(0, 16)}`;
  const contentHash = sha256(
    JSON.stringify({
      t: [input.titleCa, input.titleEs],
      b: [bodyCa, bodyEs],
      s: input.strikeRef ?? null,
      v: ficha,
    }),
  );

  /* ¿Otro borrador vivo con el mismo número? Se rechaza: el número no se reutiliza. */
  const clash = await db.execute({
    sql: `SELECT 1 FROM comunicat_drafts
          WHERE year = ? AND number = ? AND status IN ('pending_approval', 'publishing', 'published')`,
    args: [year, number],
  });
  if (clash.rows.length > 0) return { ok: false, code: 'number_taken' };

  await db.execute({
    sql: `INSERT INTO comunicat_drafts
            (id, status, lang_ca, lang_es, title_ca, title_es, body_ca, body_es,
             strike_ref, number, year, base_sha, content_hash, created_at, expires_at, strike_patched)
          VALUES (?, 'pending_approval', 'ca', 'es', ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?)`,
    args: [
      id,
      input.titleCa,
      input.titleEs,
      bodyCa,
      bodyEs,
      input.strikeRef ?? null,
      number,
      year,
      contentHash,
      createdAt,
      new Date(nowMs + MANUAL_DRAFT_TTL_MS).toISOString(),
      ficha,
    ],
  });

  return { ok: true, draftId: id, displayNumber: formatNumber(year, number) };
}

export type FreeNumberResult =
  | { readonly ok: true; readonly number: number }
  | { readonly ok: false; readonly code: 'github_not_configured' | 'github_unavailable' };

/**
 * Siguiente número libre: máximo entre lo que hay en Git y los borradores
 * vivos, más uno. Git es la verdad: sin acceso a Git no se adivina.
 */
export async function nextFreeNumber(
  db: Db,
  year: number,
  github: GitHubDeps | null,
  listFiles: (deps: GitHubDeps) => Promise<string[]> = listComunicatFiles,
): Promise<FreeNumberResult> {
  if (!github) return { ok: false, code: 'github_not_configured' };
  let gitNumbers: number[];
  try {
    gitNumbers = numbersFromFiles(await listFiles(github), year);
  } catch {
    return { ok: false, code: 'github_unavailable' };
  }
  const live = await db.execute({
    sql: `SELECT number FROM comunicat_drafts
          WHERE year = ? AND status IN ('pending_approval', 'publishing', 'published')`,
    args: [year],
  });
  const dbNumbers = live.rows.map((r) => Number(r['number'])).filter((n) => Number.isInteger(n));
  return { ok: true, number: nextNumber([...gitNumbers, ...dbNumbers]) };
}
