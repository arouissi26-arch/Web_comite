/**
 * POST /api/admin/members — añadir, revocar y reactivar miembros del comité.
 *
 * POR QUÉ NO HAY «CREAR CUENTA CON CONTRASEÑA»
 * No existen contraseñas. Un miembro se añade con su NOMBRE y su CORREO, y
 * entra con un enlace. Para quitarlo se marca `revoked_at`: deja de poder
 * entrar al instante, aunque tenga un enlace en la bandeja de entrada.
 *
 * QUIÉN PUEDE HACER ESTO
 * Solo un miembro con rol `admin`. Un miembro normal aprueba, pero no gestiona
 * el censo: si cualquiera pudiera añadirse compañeros, los «tres síes» serían
 * fáciles de fabricar.
 *
 * POR QUÉ HACE FALTA EXISTIR UN ADMIN
 * Al principio no hay nadie. El primer admin se crea con `npm run admin:seed`
 * o, si no hay terminal, insertando una fila a mano desde el panel de Turso.
 * Está documentado en la guía.
 */
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { getDb } from '../../../lib/server/db';
import { verifySession, verifyCsrf, originAllowed } from '../../../lib/server/admin-auth';
import { findMemberById, listMembers, normalizeEmail } from '../../../lib/server/members';
import { sha256 } from '../../../lib/server/crypto';

export const prerender = false;

const MAX_BODY_BYTES = 8 * 1024;

const forbidden = (): Response =>
  new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });

const redirect = (location: string): Response =>
  new Response(null, {
    status: 303,
    headers: { location, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' },
  });

const ACCIONES = ['add', 'revoke', 'reactivate'] as const;

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!originAllowed(request)) return forbidden();

  const db = getDb();
  const session = await verifySession(cookies, db);
  if (!session.ok)
    return new Response(null, { status: 401, headers: { 'cache-control': 'no-store' } });

  if (!session.memberId) return redirect('/ca/admin/membres/?members=no_member');
  const actor = await findMemberById(db, session.memberId);
  if (!actor || actor.role !== 'admin') return redirect('/ca/admin/membres/?members=not_admin');

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return new Response(null, { status: 413, headers: { 'cache-control': 'no-store' } });
  }

  /*
   * CUERPO → OBJETO, SIN ASIGNACIÓN QUE NADIE LEE.
   * Antes: `let raw = {}; try { raw = ... } catch { return ... }`. El linter
   * tiene razón: la asignación inicial nunca se usa. Quitarla rompe el tipo
   * (raw podría ser undefined). Una función que devuelve el valor de una vez
   * resuelve las dos cosas, y de paso queda claro que el cuerpo se lee AQUÍ y
   * en ningún otro sitio.
   */
  const body = await (async (): Promise<Record<string, string> | 'too_large' | 'unreadable'> => {
    try {
      const text = await request.text();
      if (text.length > MAX_BODY_BYTES) return 'too_large';
      return Object.fromEntries(new URLSearchParams(text));
    } catch {
      return 'unreadable';
    }
  })();
  if (body === 'too_large') {
    return new Response(null, { status: 413, headers: { 'cache-control': 'no-store' } });
  }
  if (body === 'unreadable') return forbidden();
  const raw = body;

  const parsed = z
    .object({
      action: z.enum(ACCIONES),
      csrf: z.string().min(1).max(200),
      /* Para 'add'. */
      name: z.string().trim().min(2).max(80).optional(),
      email: z.string().trim().max(200).optional(),
      role: z.enum(['member', 'admin']).optional(),
      /* Para 'revoke' y 'reactivate'. */
      id: z.string().trim().max(120).optional(),
    })
    .safeParse(raw);
  if (!parsed.success) return forbidden();

  if (!(await verifyCsrf(db, session.value, parsed.data.csrf))) return forbidden();

  const now = new Date().toISOString();

  if (parsed.data.action === 'add') {
    const name = parsed.data.name ?? '';
    const email = normalizeEmail(parsed.data.email ?? '');
    if (name.length < 2 || !email.includes('@'))
      return redirect('/ca/admin/membres/?members=invalid');

    /* Un miembro que se fue y vuelve: se REACTIVA en vez de duplicarse. Si no,
       el UNIQUE del correo daría error y el panel no sabría explicarlo. */
    const existing = await db.execute({
      sql: 'SELECT id, revoked_at FROM committee_members WHERE email = ?',
      args: [email],
    });
    if (existing.rows.length > 0) {
      const row = existing.rows[0];
      if (row?.['revoked_at'] === null || row?.['revoked_at'] === undefined) {
        return redirect('/ca/admin/membres/?members=exists');
      }
      await db.execute({
        sql: 'UPDATE committee_members SET revoked_at = NULL, name = ?, role = ? WHERE email = ?',
        args: [name, parsed.data.role ?? 'member', email],
      });
      return redirect('/ca/admin/membres/?members=reactivated');
    }

    /* El id es aleatorio y no reversible: no lleva el correo dentro. */
    const id = `m_${sha256(`${email}:${now}`).slice(0, 16)}`;
    await db.execute({
      sql: `INSERT INTO committee_members (id, email, name, role, created_at)
            VALUES (?, ?, ?, ?, ?)`,
      args: [id, email, name, parsed.data.role ?? 'member', now],
    });
    return redirect('/ca/admin/membres/?members=added');
  }

  const id = parsed.data.id ?? '';
  if (!id) return redirect('/ca/admin/membres/?members=invalid');

  /* NADIE SE REVOCA A SÍ MISMO. Es la forma más fácil de dejar el panel sin
     ningún administrador y tener que entrar a la base a mano. */
  if (parsed.data.action === 'revoke' && id === actor.id) {
    return redirect('/ca/admin/membres/?members=self');
  }

  /* Tampoco se puede revocar al último admin: el panel quedaría sin nadie que
     pueda añadir miembros, y no habría vuelta atrás desde la web. */
  if (parsed.data.action === 'revoke') {
    const admins = await db.execute({
      sql: "SELECT COUNT(*) AS n FROM committee_members WHERE role = 'admin' AND revoked_at IS NULL",
    });
    const objetivo = await db.execute({
      sql: 'SELECT role FROM committee_members WHERE id = ?',
      args: [id],
    });
    const n = Number(admins.rows[0]?.['n'] ?? 0);
    if (n <= 1 && objetivo.rows[0]?.['role'] === 'admin') {
      return redirect('/ca/admin/membres/?members=last_admin');
    }
  }

  await db.execute({
    sql:
      parsed.data.action === 'revoke'
        ? 'UPDATE committee_members SET revoked_at = ? WHERE id = ?'
        : 'UPDATE committee_members SET revoked_at = NULL WHERE id = ?',
    args: parsed.data.action === 'revoke' ? [now, id] : [id],
  });

  /*
   * Al revocar se cierran TAMBIÉN sus sesiones abiertas. Sin esto, el miembro
   * seguiría dentro hasta que caducara la cookie (12 horas). `verifySession` ya
   * lo comprueba en cada petición, así que esto es la segunda barrera.
   */
  if (parsed.data.action === 'revoke') {
    await db.execute({
      sql: 'UPDATE admin_sessions SET revoked_at = ? WHERE member_id = ? AND revoked_at IS NULL',
      args: [now, id],
    });
  }

  return redirect(
    `/ca/admin/membres/?members=${parsed.data.action === 'revoke' ? 'revoked' : 'reactivated'}`,
  );
};

/** GET devuelve el listado en JSON. Solo lectura: no muta nada. */
export const GET: APIRoute = async ({ cookies }) => {
  const db = getDb();
  const session = await verifySession(cookies, db);
  if (!session.ok)
    return new Response(null, { status: 401, headers: { 'cache-control': 'no-store' } });

  const lista = await listMembers(db);
  return new Response(JSON.stringify({ ok: true, members: lista }), {
    status: 200,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
};
