/**
 * comunicat-manual.test.ts — redactar a mano no abre ningún atajo.
 */
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  composeBody,
  createManualDraft,
  manualInput,
  nextFreeNumber,
  requirementsSection,
} from './comunicat-manual';
import { CENTER_REQUIREMENTS } from './comunicat-assembler';
import type { Db } from './db';

const TEXTO = 'Aquest és un comunicat escrit a mà amb prou text per passar la validació mínima.';
const TEXTO_ES = 'Este es un comunicado escrito a mano con texto suficiente para la validación.';

const base = {
  titleCa: 'Sobre la convocatòria',
  titleEs: 'Sobre la convocatoria',
  bodyCa: TEXTO,
  bodyEs: TEXTO_ES,
  includeRequirements: true,
};

function fakeDb(rows: Array<Record<string, unknown>> = []) {
  const calls: Array<{ sql: string; args: readonly unknown[] }> = [];
  const db: Db = {
    execute: vi.fn(async (stmt: { sql: string; args?: readonly unknown[] }) => {
      calls.push({ sql: stmt.sql.replace(/\s+/g, ' ').trim(), args: stmt.args ?? [] });
      return { rows, rowsAffected: 1 };
    }),
  } as unknown as Db;
  return { db, calls };
}

describe('validación', () => {
  it('acepta un comunicado normal', () => {
    expect(manualInput.safeParse(base).success).toBe(true);
  });

  it('rechaza HTML en el cuerpo y en el título', () => {
    const r = manualInput.safeParse({ ...base, bodyCa: `${TEXTO} <script>alert(1)</script>` });
    expect(r.success).toBe(false);
    const t = manualInput.safeParse({ ...base, titleEs: 'Hola <b>x</b>' });
    expect(t.success).toBe(false);
  });

  it('un «a < b» suelto no es HTML', () => {
    expect(manualInput.safeParse({ ...base, bodyCa: `${TEXTO} 3 < 5 y 7 > 2.` }).success).toBe(
      true,
    );
  });

  it('exige texto en los DOS idiomas', () => {
    expect(manualInput.safeParse({ ...base, bodyEs: '' }).success).toBe(false);
    expect(manualInput.safeParse({ ...base, bodyCa: 'curt' }).success).toBe(false);
  });

  it('la fecha de convocatoria, si va, es aaaa-mm-dd; vacía es «sin fecha»', () => {
    expect(manualInput.safeParse({ ...base, strikeRef: '11/03/2027' }).success).toBe(false);
    const ok = manualInput.safeParse({ ...base, strikeRef: '2027-03-11' });
    expect(ok.success && ok.data.strikeRef).toBe('2027-03-11');
    const vacio = manualInput.safeParse({ ...base, strikeRef: '' });
    expect(vacio.success && vacio.data.strikeRef).toBeUndefined();
  });

  it('el título no admite saltos de línea', () => {
    expect(manualInput.safeParse({ ...base, titleCa: 'a\nb c' }).success).toBe(false);
  });
});

describe('cuerpo', () => {
  it('añade el bloque del centro tal cual, en cada idioma', () => {
    const ca = composeBody('ca', TEXTO, true);
    expect(ca.startsWith(TEXTO)).toBe(true);
    expect(ca).toContain(requirementsSection('ca'));
    for (const r of CENTER_REQUIREMENTS.es) expect(composeBody('es', TEXTO_ES, true)).toContain(r);
  });
  it('sin la casilla, el texto queda como se escribió', () => {
    expect(composeBody('ca', TEXTO, false)).toBe(TEXTO);
  });
});

describe('createManualDraft', () => {
  it('crea un borrador pending_approval, sin número elegido por el formulario', async () => {
    const parsed = manualInput.parse(base);
    const { db, calls } = fakeDb([]);
    const res = await createManualDraft({
      db,
      input: parsed,
      year: 2027,
      number: 4,
      nowMs: 1_800_000_000_000,
    });
    expect(res.ok && res.displayNumber).toBe('CEFA-2027-004');
    const insert = calls.find((c) => c.sql.startsWith('INSERT INTO comunicat_drafts'));
    expect(insert).toBeDefined();
    expect(insert!.sql).toContain("'pending_approval'");
    expect(insert!.sql).not.toMatch(/'published'|'publishing'/);
    /* content_hash presente: sin él, los síes no se podrían ligar al texto. */
    expect(String(insert!.args[8]).length).toBeGreaterThan(20);
  });

  it('no reutiliza un número ya ocupado', async () => {
    const { db, calls } = fakeDb([{ '1': 1 }]);
    const res = await createManualDraft({
      db,
      input: manualInput.parse(base),
      year: 2027,
      number: 3,
      nowMs: 1_800_000_000_000,
    });
    expect(res).toEqual({ ok: false, code: 'number_taken' });
    expect(calls.some((c) => c.sql.startsWith('INSERT'))).toBe(false);
  });

  it('el hash cambia si cambia el texto (los síes viejos dejan de contar)', async () => {
    const a = fakeDb([]);
    const b = fakeDb([]);
    const common = { year: 2027, number: 5, nowMs: 1_800_000_000_000 };
    await createManualDraft({ db: a.db, input: manualInput.parse(base), ...common });
    await createManualDraft({
      db: b.db,
      input: manualInput.parse({ ...base, bodyCa: `${TEXTO} Una frase más.` }),
      ...common,
    });
    const h = (x: typeof a) => x.calls.find((c) => c.sql.startsWith('INSERT'))!.args[8];
    expect(h(a)).not.toBe(h(b));
  });
});

describe('nextFreeNumber', () => {
  const gh = { repo: 'o/r', branch: 'main', token: 't' };
  it('es el máximo entre Git y borradores vivos, más uno', async () => {
    const { db } = fakeDb([{ number: 5 }]);
    const r = await nextFreeNumber(db, 2027, gh, async () => [
      'ccv-2027-001.md',
      'ccv-2027-003.md',
    ]);
    expect(r).toEqual({ ok: true, number: 6 });
  });
  it('sin GitHub no adivina', async () => {
    const { db } = fakeDb([]);
    expect(await nextFreeNumber(db, 2027, null)).toEqual({
      ok: false,
      code: 'github_not_configured',
    });
    const r = await nextFreeNumber(db, 2027, gh, async () => {
      throw new Error('x');
    });
    expect(r).toEqual({ ok: false, code: 'github_unavailable' });
  });
});

describe('la página que lo atiende', () => {
  const src = readFileSync('src/pages/ca/admin/nou-comunicat.astro', 'utf8');
  it('es dinámica y comprueba origen, sesión, CSRF y miembro ANTES de crear', () => {
    expect(src).toContain('export const prerender = false');
    const iO = src.indexOf('originAllowed(');
    const iC = src.indexOf('verifyCsrf(');
    const iM = src.indexOf('datos.session.memberId');
    const iCreate = src.indexOf('createManualDraft(');
    expect(iO).toBeGreaterThan(-1);
    expect(iC).toBeGreaterThan(iO);
    expect(iM).toBeGreaterThan(-1);
    expect(iCreate).toBeGreaterThan(iC);
  });
  it('no puede publicar ni llamar a la IA', () => {
    /* Sin comentarios: la documentación puede nombrar lo que NO hace. */
    const code = (t: string): string =>
      t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    expect(code(src)).not.toMatch(/publishDraft|commitFiles|extractFacts|groq|deepseek/i);
    expect(code(readFileSync('src/lib/server/comunicat-manual.ts', 'utf8'))).not.toMatch(
      /publishDraft|commitFiles|extractFacts/,
    );
  });
});
