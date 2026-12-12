/**
 * approvals.ts — tres miembros distintos tienen que decir que sí.
 *
 * LA REGLA
 * Un comunicado que convoca una huelga no lo publica una persona: lo publican
 * tres, y cada una deja su nombre. Antes de esto, `publishDraft()` solo miraba
 * el estado del borrador: UNA sesión de admin bastaba para publicar.
 *
 * POR QUÉ LA HUELLA DEL CONTENIDO
 * Si alguien aprueba y después se cambia el texto, las aprobaciones dejan de
 * valer. Sin esto, tres personas podrían aprobar «la vaga es el día 3» y
 * publicarse «la vaga es el día 10». Cada aprobación guarda el hash del
 * contenido que se aprobó; al contar, solo cuentan las que coinciden con el
 * contenido actual del borrador.
 *
 * QUIÉN ES CADA QUIÉN
 * `member_name` se copia en la fila al aprobar. Si el miembro cambia de nombre
 * o se le borra la ficha, el registro sigue diciendo quién aprobó. Para un
 * comunicado oficial eso es lo correcto: el registro no se reescribe.
 */
import type { Db } from './db';
import type { Member } from './members';

/** Cuántas aprobaciones hacen falta por defecto. */
export const DEFAULT_REQUIRED_APPROVALS = 3;

/** Lee el número exigido de `settings`; si no está o no es válido, 3. */
export async function requiredApprovals(db: Db): Promise<number> {
  try {
    const res = await db.execute({
      sql: "SELECT value FROM settings WHERE key = 'required_approvals'",
    });
    const raw = res.rows[0]?.['value'];
    const n = Number(raw);
    /* Un valor absurdo (0, negativo, texto) NO rebaja la exigencia: se usa 3.
       Bajar el listón por un error de configuración sería el peor fallo
       posible en este mecanismo. */
    if (!Number.isInteger(n) || n < 1 || n > 10) return DEFAULT_REQUIRED_APPROVALS;
    return n;
  } catch {
    return DEFAULT_REQUIRED_APPROVALS;
  }
}

export interface ApprovalState {
  /** Aprobaciones válidas (misma huella de contenido, miembros distintos). */
  readonly valid: number;
  /** Aprobaciones que quedaron obsoletas porque el contenido cambió. */
  readonly stale: number;
  readonly required: number;
  readonly canPublish: boolean;
  /** Quién ha aprobado el contenido actual, para mostrarlo en el panel. */
  readonly approvers: ReadonlyArray<{
    readonly memberId: string;
    readonly name: string;
    readonly at: string;
  }>;
}

/**
 * Estado de aprobación de un borrador.
 *
 * `contentHash` es el del contenido ACTUAL del borrador. Las aprobaciones con
 * otra huella no cuentan como válidas, pero tampoco se borran: se informan como
 * `stale` para que el panel pueda decir «dos aprobaron una versión anterior».
 */
export async function approvalState(
  db: Db,
  draftId: string,
  contentHash: string,
): Promise<ApprovalState> {
  const required = await requiredApprovals(db);

  const res = await db.execute({
    sql: `SELECT member_id, member_name, approved_at, content_hash
          FROM comunicat_approvals WHERE draft_id = ? ORDER BY approved_at`,
    args: [draftId],
  });

  const approvers: Array<{ memberId: string; name: string; at: string }> = [];
  let stale = 0;

  for (const row of res.rows) {
    if (String(row['content_hash']) !== contentHash) {
      stale++;
      continue;
    }
    approvers.push({
      memberId: String(row['member_id']),
      name: String(row['member_name']),
      at: String(row['approved_at']),
    });
  }

  return {
    valid: approvers.length,
    stale,
    required,
    /* `>=` y no `===`: si alguien aprueba después de llegar al mínimo, sigue
       pudiendo publicarse. */
    canPublish: approvers.length >= required,
    approvers,
  };
}

export type ApproveResult =
  | { readonly ok: true; readonly state: ApprovalState }
  | { readonly ok: false; readonly reason: 'already' | 'not_found' | 'rejected' };

/**
 * Registra la aprobación de un miembro.
 *
 * IDEMPOTENTE POR PERSONA: si el mismo miembro vuelve a pulsar, no se cuenta
 * dos veces. La clave primaria (draft_id, member_id) lo impide en la base; aquí
 * se detecta antes para poder responder «ya habías aprobado» en vez de un error
 * de SQL.
 */
export async function approveDraft(
  db: Db,
  opts: {
    readonly draftId: string;
    readonly member: Member;
    readonly nowMs?: number;
  },
): Promise<ApproveResult> {
  const now = opts.nowMs ?? Date.now();

  const draft = await db.execute({
    sql: 'SELECT content_hash, status FROM comunicat_drafts WHERE id = ?',
    args: [opts.draftId],
  });
  const row = draft.rows[0];
  if (!row) return { ok: false, reason: 'not_found' };

  /* Un borrador rechazado o ya publicado no se aprueba: no tendría efecto y
     ensuciaría el registro. */
  const status = String(row['status']);
  if (status !== 'pending_approval') return { ok: false, reason: 'rejected' };

  const contentHash = String(row['content_hash'] ?? '');

  const existing = await db.execute({
    sql: 'SELECT 1 FROM comunicat_approvals WHERE draft_id = ? AND member_id = ?',
    args: [opts.draftId, opts.member.id],
  });
  if (existing.rows.length > 0) {
    return { ok: false, reason: 'already' };
  }

  await db.execute({
    sql: `INSERT INTO comunicat_approvals (draft_id, member_id, member_name, approved_at, content_hash)
          VALUES (?, ?, ?, ?, ?)`,
    args: [
      opts.draftId,
      opts.member.id,
      opts.member.name,
      new Date(now).toISOString(),
      contentHash,
    ],
  });

  return { ok: true, state: await approvalState(db, opts.draftId, contentHash) };
}

/**
 * ¿Se puede publicar este borrador AHORA?
 *
 * Se comprueba justo antes de publicar, no solo al pintar el panel: entre que
 * el panel dice «hay 3» y alguien pulsa publicar, otro puede haber retirado su
 * aprobación o haber cambiado el contenido.
 */
export async function assertPublishable(
  db: Db,
  draftId: string,
): Promise<
  | { readonly ok: true; readonly state: ApprovalState }
  | { readonly ok: false; readonly state: ApprovalState }
> {
  const draft = await db.execute({
    sql: 'SELECT content_hash FROM comunicat_drafts WHERE id = ?',
    args: [draftId],
  });
  const contentHash = String(draft.rows[0]?.['content_hash'] ?? '');
  const state = await approvalState(db, draftId, contentHash);
  /* Se devuelve el estado en LOS DOS casos: quien llama necesita saber cuántos
     faltan para poder decirlo, no solo que no se puede. */
  return { ok: state.canPublish, state };
}
