/**
 * detector.test.ts — sobre las migraciones reales, sin red.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createClient } from '@libsql/client';
import { splitStatements, type Db } from './db';
import { MIGRATIONS } from './migrations.generated';
import { extraerAnuncios, PAUSA_MS, revisar, ultimosAnuncios } from './detector';
import { safeFetchPublic } from './safe-fetch';
import { fichaIncompleta, manualInput, renderVaga, resumenVaga } from './comunicat-manual';

const BASE = 'https://sindicatdestudiants.net/index.php?format=feed&type=rss';
const HOY = Date.parse('2027-01-10T08:00:00Z');

/** Como el canal real (Joomla): resumen en CDATA con HTML. */
const item = (titulo: string, resumen = 'Text.', fecha = 'Fri, 08 Jan 2027 10:00:00 +0000') =>
  `<item><title>${titulo}</title>
   <link>https://sindicatdestudiants.net/index.php/noticies/${encodeURIComponent(titulo)}</link>
   <description><![CDATA[<div><p>${resumen}</p></div>]]></description>
   <pubDate>${fecha}</pubDate></item>`;
const canal = (...items: string[]) =>
  `<?xml version="1.0"?><rss><channel><title>Inici</title>${items.join('')}</channel></rss>`;
const pagina = (...titulos: string[]) =>
  canal(...titulos.map((t) => item(t)), item('5 motius per afiliar-te al sindicat'));
const UNO = 'Vaga estudiantil el 12 de març';
const DOS = '¡Huelga general el 8 de marzo! Todas a las calles';

async function base(): Promise<Db> {
  const db = createClient({ url: ':memory:' });
  for (const m of MIGRATIONS) {
    for (const s of splitStatements(m.sql)) await db.execute(s);
  }
  return db as unknown as Db;
}

function correo(estado = 201) {
  const enviados: Array<{ to: Array<{ email: string }>; textContent: string }> = [];
  const fetchImpl = (async (_u: string, init: RequestInit) => {
    enviados.push(JSON.parse(String(init.body)) as (typeof enviados)[number]);
    return new Response('{"messageId":"x"}', { status: estado });
  }) as typeof fetch;
  return { enviados, fetchImpl, apiKey: 'clave-de-prueba' };
}
const con = (html: string) => async () => ({ ok: true, text: html });

beforeEach(() => {
  process.env['SITE_URL'] = 'https://www.cefa.cat';
  delete process.env['SINDICAT_SOURCES'];
  delete process.env['CEFA_CONTACT_INBOX_EMAIL'];
  delete process.env['BREVO_SENDER_EMAIL'];
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('detector de convocatorias', () => {
  it('coge las recientes que hablan de vaga en el título o en el resumen', () => {
    const rss = canal(
      item(UNO),
      item('29N | La joventut als carrers', 'Convoquem vaga a tots els instituts.'),
      item('Vaga de fa mig any', 'Text.', 'Wed, 01 Jul 2026 10:00:00 +0000'),
      item('La divagació sobre vagabunds', 'Res.'),
      `<item><title>Vaga en una web d’uns altres</title><link>https://otro.example/x</link></item>`,
    );
    const r = extraerAnuncios(rss, BASE, HOY);
    expect(r.total).toBe(5);
    expect(r.anuncios.map((a) => a.titulo)).toEqual([UNO, '29N | La joventut als carrers']);
  });

  it('sin huelgas a la vista no es un error', async () => {
    const r = await revisar(await base(), { bajar: con(pagina()), nowMs: HOY });
    expect(r?.ok).toBe(true);
  });

  it('a los tres fallos seguidos avisa de que no va, una sola vez', async () => {
    const db = await base();
    const mail = correo();
    const bajar = async () => ({ ok: false, reason: 'bad_response' });
    for (let i = 0; i < 5; i++) {
      await revisar(db, { ...mail, bajar, nowMs: HOY + i * 86_400_000 });
    }
    expect(mail.enviados).toHaveLength(1);
    expect(mail.enviados[0]!.textContent).toContain('bad_response');
  });

  it('la primera vez anota sin avisar; después avisa solo de lo nuevo, a info@', async () => {
    const db = await base();
    const mail = correo();
    const t = Date.parse('2027-01-10T08:00:00Z');

    await revisar(db, { ...mail, bajar: con(pagina(UNO)), nowMs: t });
    expect(mail.enviados).toHaveLength(0);

    await revisar(db, { ...mail, bajar: con(pagina(UNO)), nowMs: t + 86_400_000 });
    expect(mail.enviados).toHaveLength(0);

    const r = await revisar(db, {
      ...mail,
      bajar: con(pagina(DOS, UNO)),
      nowMs: t + 2 * 86_400_000,
    });
    expect(r?.nuevos).toBe(1);
    expect(mail.enviados).toHaveLength(1);
    expect(mail.enviados[0]!.to).toEqual([{ email: 'info@cefa.cat' }]);
    expect(mail.enviados[0]!.textContent).toContain(DOS);
    expect(mail.enviados[0]!.textContent).not.toContain(UNO);
  });

  it('si el correo falla, se vuelve a intentar al día siguiente', async () => {
    const db = await base();
    const t = Date.parse('2027-01-10T08:00:00Z');
    await revisar(db, { ...correo(), bajar: con(pagina(UNO)), nowMs: t });
    const mal = await revisar(db, {
      ...correo(401),
      bajar: con(pagina(UNO, DOS)),
      nowMs: t + PAUSA_MS,
    });
    expect(mal?.ok).toBe(false);
    expect(await ultimosAnuncios(db)).toHaveLength(1);

    const bien = correo();
    await revisar(db, { ...bien, bajar: con(pagina(UNO, DOS)), nowMs: t + 2 * PAUSA_MS });
    expect(bien.enviados).toHaveLength(1);
  });

  it('dos llamadas seguidas no piden la web dos veces', async () => {
    const db = await base();
    const bajar = vi.fn(con(pagina(UNO)));
    const t = Date.parse('2027-01-10T08:00:00Z');
    await revisar(db, { bajar, nowMs: t });
    expect(await revisar(db, { bajar, nowMs: t + 1000 })).toBeNull();
    expect(bajar).toHaveBeenCalledTimes(1);
  });

  it('una web que no se lee o sin anuncios se dice, no se calla', async () => {
    const t = Date.parse('2027-01-10T08:00:00Z');
    const caida = await revisar(await base(), {
      bajar: async () => ({ ok: false, reason: 'timeout' }),
      nowMs: t,
    });
    const vacia = await revisar(await base(), { bajar: con('<p>nada</p>'), nowMs: t });
    expect([caida?.ok, vacia?.ok]).toEqual([false, false]);
    expect(caida?.detalle).toContain('timeout');
  });
});

describe('ficha de la vaga para el calendario', () => {
  const datos = {
    strikeRef: '2027-03-12',
    convenedBy: 'Sindicat d’Estudiants "PPCC"',
    causesCa: 'Motius: ràtios.\nSegona línia',
    causesEs: 'Motivos: ratios.',
  };

  it('usa el horario de Madrid de ese día', () => {
    expect(renderVaga(datos, 4, 0)).toContain("startsAt: '2027-03-12T08:00:00+01:00'");
    expect(renderVaga({ ...datos, strikeRef: '2027-05-06' }, 4, 0)).toContain('T23:59:00+02:00');
  });

  it('se resume en frases para quien aprueba', () => {
    expect(resumenVaga(renderVaga(datos, 4, 0))).toEqual([
      'Dia: 12/03/2027, de 08:00 a 23:59',
      'Convoca: Sindicat d’Estudiants "PPCC"',
      'Motius: Motius: ràtios.\nSegona línia',
      'Motivos: Motivos: ratios.',
    ]);
  });

  it('a medias o sin fecha no se acepta', () => {
    const vacio = { convenedBy: '', causesCa: '', causesEs: '' };
    expect(fichaIncompleta(vacio)).toBeNull();
    expect(fichaIncompleta({ ...datos, causesEs: '' })).toBe('strike_incomplete');
    expect(fichaIncompleta({ ...datos, strikeRef: undefined })).toBe('strike_nodate');
    expect(fichaIncompleta(datos)).toBeNull();
  });

  it('un día que no existe no se acepta', () => {
    const b = {
      titleCa: 'Titol',
      titleEs: 'Titulo',
      bodyCa: 'x'.repeat(200),
      bodyEs: 'y'.repeat(200),
    };
    expect(manualInput.safeParse({ ...b, strikeRef: '2027-02-28' }).success).toBe(true);
    expect(manualInput.safeParse({ ...b, strikeRef: '2027-02-30' }).success).toBe(false);
    expect(manualInput.safeParse({ ...b, strikeRef: '2027-13-01' }).success).toBe(false);
  });
});

describe('descarga del canal', () => {
  it('acepta el tipo application/rss+xml del canal real', async () => {
    const r = await safeFetchPublic('https://93.184.216.34/feed', {
      hosts: new Set(['93.184.216.34']),
      fetchImpl: async () =>
        new Response('<rss/>', {
          headers: { 'content-type': 'application/rss+xml; charset=utf-8' },
        }),
    });
    expect(r.ok).toBe(true);
  });
});
