/**
 * avisos.test.ts — el envío EJECUTADO sobre las migraciones reales en SQLite.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createClient } from '@libsql/client';
import { readFileSync } from 'node:fs';
import { splitStatements, type Db } from './db';
import { MIGRATIONS } from './migrations.generated';
import {
  aprobarAviso,
  avisoInput,
  correoDeAviso,
  destinatarios,
  enviarAviso,
  estadoEnvio,
  guardarAviso,
  leerAviso,
  reintentarFallidos,
  siesDeAviso,
} from './avisos';

const TEXTO = {
  asuntoCa: 'Convocatòria del divendres',
  textoCa: 'Divendres hi ha convocatòria.\n\nMés informació a la web.',
  asuntoEs: 'Convocatoria del viernes',
  textoEs: 'El viernes hay convocatoria.\n\nMás información en la web.',
};

async function base(cuantos: number): Promise<Db> {
  const db = createClient({ url: ':memory:' });
  for (const m of MIGRATIONS) {
    for (const s of splitStatements(m.sql)) await db.execute(s);
  }
  for (let i = 0; i < cuantos; i++) {
    await db.execute({
      sql: `INSERT INTO subscribers (public_id, email, email_hash, lang, status,
              consent_age_confirmed, unsub_token_hash, created_at, confirmed_at)
            VALUES (?, ?, ?, ?, 'confirmed', 1, ?, ?, '2027-01-01')`,
      args: [`s_${i}`, `p${i}@example.com`, `h${i}`, i % 2 ? 'es' : 'ca', `u${i}`, '2027-01-01'],
    });
  }
  return db as unknown as Db;
}

const miembro = (n: number) => ({ id: `m${n}`, name: `Membre ${n}` });

/** Borrador que ya tiene los tres síes. */
async function aprobado(db: Db) {
  const aviso = (await guardarAviso(db, TEXTO, 'Jordi'))!;
  for (const n of [1, 2, 3]) await aprobarAviso(db, aviso, miembro(n));
  return aviso;
}

function brevo(estado = 201) {
  const enviados: Array<{ to: Array<{ email: string }>; subject: string; htmlContent: string }> =
    [];
  const fetchImpl = (async (_u: string, init: RequestInit) => {
    enviados.push(JSON.parse(String(init.body)) as (typeof enviados)[number]);
    return new Response(JSON.stringify({ messageId: 'x' }), { status: estado });
  }) as typeof fetch;
  return { enviados, fetchImpl };
}

beforeEach(() => {
  process.env['BREVO_API_KEY'] = 'clave-de-prueba';
  process.env['SITE_URL'] = 'https://www.cefa.cat';
  process.env['TOKEN_HMAC_SECRET'] = 'x'.repeat(48);
  delete process.env['BREVO_DAILY_CAP'];
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('avisos a suscriptores', () => {
  it('llega una vez a cada confirmado, en su idioma y con su baja', async () => {
    const db = await base(25);
    const aviso = await aprobado(db);
    const { enviados, fetchImpl } = brevo();

    expect(await enviarAviso(db, aviso, { fetchImpl })).toBe('completo');
    await enviarAviso(db, (await leerAviso(db, aviso.id))!, { fetchImpl });

    expect(enviados).toHaveLength(25);
    expect(new Set(enviados.map((e) => e.to[0]!.email)).size).toBe(25);
    const es = enviados.find((e) => e.to[0]!.email === 'p1@example.com')!;
    expect(es.subject).toBe(TEXTO.asuntoEs);
    expect(es.htmlContent).toContain('/api/unsubscribe?token=');
    expect((await estadoEnvio(db, aviso.id)).enviados).toBe(25);
  });

  it('sin tres síes de miembros distintos no sale nada', async () => {
    const db = await base(3);
    const aviso = (await guardarAviso(db, TEXTO, 'Jordi'))!;
    const { enviados, fetchImpl } = brevo();
    for (const n of [1, 1, 1, 2]) await aprobarAviso(db, aviso, miembro(n));

    expect(await enviarAviso(db, aviso, { fetchImpl })).toBe('sin_sies');
    expect(enviados).toHaveLength(0);
    expect((await siesDeAviso(db, aviso)).valid).toBe(2);
    expect((await leerAviso(db, aviso.id))!.enviado).toBeNull();
  });

  it('si cambia el texto, los síes anteriores dejan de contar', async () => {
    const db = await base(1);
    const aviso = await aprobado(db);
    const otro = (await guardarAviso(db, TEXTO, 'Jordi', aviso.id))!;
    expect((await siesDeAviso(db, otro)).valid).toBe(0);
    await aprobarAviso(db, otro, miembro(1));
    expect((await siesDeAviso(db, otro)).valid).toBe(1);
  });

  it('una vez empezado, el texto no se puede cambiar', async () => {
    const db = await base(1);
    const aviso = await aprobado(db);
    await enviarAviso(db, aviso, { fetchImpl: brevo().fetchImpl });
    expect(await guardarAviso(db, TEXTO, 'Jordi', aviso.id)).toBeNull();
  });

  it('deja cuota libre y se puede continuar otro día', async () => {
    process.env['BREVO_DAILY_CAP'] = '10';
    const db = await base(12);
    const aviso = await aprobado(db);
    const { enviados, fetchImpl } = brevo();

    expect(await enviarAviso(db, aviso, { fetchImpl })).toBe('cuota');
    expect(enviados).toHaveLength(8);
    expect((await estadoEnvio(db, aviso.id)).pendientes).toBe(4);
  });

  it('continuar no añade a quien se suscribió después', async () => {
    process.env['BREVO_DAILY_CAP'] = '10';
    const db = await base(9);
    const aviso = await aprobado(db);
    const primera = brevo();
    await enviarAviso(db, aviso, { fetchImpl: primera.fetchImpl });
    await db.execute({
      sql: `INSERT INTO subscribers (public_id, email, email_hash, lang, status,
              consent_age_confirmed, unsub_token_hash, created_at, confirmed_at)
            VALUES ('s_new', 'new@example.com', 'hn', 'ca', 'confirmed', 1, 'un', '2027-01-02', '2027-01-02')`,
      args: [],
    });
    process.env['BREVO_DAILY_CAP'] = '300';
    const { enviados, fetchImpl } = brevo();
    await enviarAviso(db, (await leerAviso(db, aviso.id))!, { fetchImpl });
    expect(enviados).toHaveLength(1);
    const despues = enviados[0]!.to[0]!.email;
    expect(despues).not.toBe('new@example.com');
    expect(primera.enviados.map((e) => e.to[0]!.email)).not.toContain(despues);
  });

  it('quien se da de baja a medias no se queda pendiente', async () => {
    process.env['BREVO_DAILY_CAP'] = '10';
    const db = await base(9);
    const aviso = await aprobado(db);
    await enviarAviso(db, aviso, { fetchImpl: brevo().fetchImpl });
    await db.execute({
      sql: `DELETE FROM subscribers WHERE public_id IN
              (SELECT subscriber_public_id FROM broadcast_queue WHERE status = 'pending')`,
      args: [],
    });
    process.env['BREVO_DAILY_CAP'] = '300';

    expect(
      await enviarAviso(db, (await leerAviso(db, aviso.id))!, { fetchImpl: brevo().fetchImpl }),
    ).toBe('completo');
    expect((await estadoEnvio(db, aviso.id)).bajas).toBe(1);
  });

  it('si el proveedor rechaza, se para y luego se puede reintentar', async () => {
    const db = await base(45);
    const aviso = await aprobado(db);
    const mal = brevo(401);
    expect(await enviarAviso(db, aviso, { fetchImpl: mal.fetchImpl })).toBe('fallos');
    expect(mal.enviados).toHaveLength(20);

    await reintentarFallidos(db, aviso.id);
    const bien = brevo();
    expect(
      await enviarAviso(db, (await leerAviso(db, aviso.id))!, { fetchImpl: bien.fetchImpl }),
    ).toBe('completo');
    expect(bien.enviados).toHaveLength(45);
  });

  it('el HTML del texto se escapa y los saltos de línea se respetan', () => {
    const html = correoDeAviso(
      {
        ...TEXTO,
        textoCa: '<script>x</script>\nsegona línia',
        id: 'av_0000000000000000',
        autor: 'a',
        version: 'v',
        enviado: null,
      },
      'ca',
      'https://example.org/baixa',
    ).html;
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;/script&gt;<br>segona línia');
  });

  it('valida lo escrito y cuenta por idioma', async () => {
    expect(avisoInput.safeParse({ ...TEXTO, asuntoCa: 'x' }).success).toBe(false);
    expect(await destinatarios(await base(3))).toEqual({ total: 3, ca: 2, es: 1 });
  });

  it('la página solo envía por POST, con CSRF, administrador y casilla', () => {
    const src = readFileSync('src/pages/ca/admin/avisos.astro', 'utf8');
    const post = src.slice(
      src.indexOf("Astro.request.method === 'POST'"),
      src.indexOf('const abierto'),
    );
    for (const pieza of ['originAllowed', 'verifyCsrf', '!puede', 'confirmo', 'enviarAviso']) {
      expect(post).toContain(pieza);
    }
    expect(src.replace(post, '')).not.toMatch(/enviarAviso\(|enviarPrueba\(|guardarAviso\(/);
  });
});
