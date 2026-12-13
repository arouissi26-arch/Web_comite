/**
 * visitas.test.ts — el contador de visitas, contra SQLite DE VERDAD.
 *
 * Lo que se protege:
 *  · Que la huella guardada NO sea reversible (HMAC con clave, no SHA-256 pelado).
 *  · Que no se guarde basura: solo páginas /ca/ y /es/, nunca el panel.
 *  · Que robots y peticiones sin clave no escriban nada ni den error.
 *  · Que el panel sume bien y no muestre nada identificable.
 *  · Que la baliza del cliente respete DNT/GPC y la política lo cuente.
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createClient, type Client } from '@libsql/client';
import { splitStatements } from './db';
import { MIGRATIONS } from './migrations.generated';
import { comprobarPrivacidadVisitas, RETENCION_DIAS } from './analitica';

let client: Client;

vi.mock('./db', async (original) => {
  const real = await original<Record<string, unknown>>();
  return { ...real, getDb: () => client };
});

beforeAll(async () => {
  client = createClient({ url: ':memory:' });
  await client.execute(
    'CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TEXT NOT NULL)',
  );
  for (const m of MIGRATIONS) {
    for (const s of splitStatements(m.sql)) await client.execute(s);
  }
});

beforeEach(async () => {
  await client.execute('DELETE FROM page_views');
  await client.execute('DELETE FROM rate_limits').catch(() => undefined);
  process.env['RATE_LIMIT_PEPPER'] = 'pimienta-de-prueba-de-32-caracteres!!';
});

const IP = '203.0.113.7';
const hoy = new Date().toISOString().slice(0, 10);

async function enviar(cuerpo: unknown, cabeceras: Record<string, string> = {}): Promise<Response> {
  const { POST } = await import('../../pages/api/track');
  const request = new Request('https://cefa.cat/api/track', {
    method: 'POST',
    body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
    headers: { 'x-real-ip': IP, 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64)', ...cabeceras },
  });
  return (await POST({ request } as never)) as Response;
}
const filas = async () => (await client.execute('SELECT * FROM page_views')).rows;

describe('/api/track', () => {
  it('cuenta una visita y responde 204', async () => {
    const res = await enviar({ page: '/ca/calendari/', kind: 'view' });
    expect(res.status).toBe(204);
    const f = await filas();
    expect(f).toHaveLength(1);
    expect(f[0]?.['page']).toBe('/ca/calendari/');
    expect(f[0]?.['day_date']).toBe(hoy);
  });

  it('la huella NO es reversible: ni contiene la IP ni es un SHA-256 sin clave', async () => {
    await enviar({ page: '/es/', kind: 'view' });
    const hash = String((await filas())[0]?.['visitor_hash']);
    expect(hash).toMatch(/^[0-9a-f]{32}$/);
    expect(hash).not.toContain(IP);
    /* El formato antiguo: sha256(`${día}:${ip}`). Con 2^32 IPv4 se rompía por
       fuerza bruta. Con clave secreta, ya no. */
    const antiguo = createHash('sha256').update(`${hoy}:${IP}`).digest('hex').slice(0, 32);
    expect(hash).not.toBe(antiguo);
  });

  it('la huella cambia con la clave secreta', async () => {
    await enviar({ page: '/es/', kind: 'view' });
    const a = String((await filas())[0]?.['visitor_hash']);
    await client.execute('DELETE FROM page_views');
    await client.execute('DELETE FROM rate_limits').catch(() => undefined);
    process.env['RATE_LIMIT_PEPPER'] = 'otra-pimienta-distinta-de-32-caracteres';
    await enviar({ page: '/es/', kind: 'view' });
    const b = String((await filas())[0]?.['visitor_hash']);
    expect(a).not.toBe(b);
  });

  it('dos visitas de la misma persona: 2 vistas, 1 único', async () => {
    await enviar({ page: '/ca/', kind: 'view' });
    await enviar({ page: '/ca/', kind: 'view' });
    const f = await filas();
    expect(f).toHaveLength(1);
    expect(Number(f[0]?.['count'])).toBe(2);
  });

  describe('con cookie aceptada (vid)', () => {
    const VID = 'AbCdEfGhIjKlMnOpQrStUv'; // 22 caracteres, base64url

    it('guarda un HMAC con prefijo «k», no el id', async () => {
      await enviar({ page: '/ca/', kind: 'view', vid: VID });
      const hash = String((await filas())[0]?.['visitor_hash']);
      expect(hash).toMatch(/^k[0-9a-f]{31}$/);
      expect(JSON.stringify(await filas())).not.toContain(VID);
    });

    it('es estable aunque cambie la IP (es la persona, no la conexión)', async () => {
      await enviar({ page: '/ca/', kind: 'view', vid: VID }, { 'x-real-ip': '198.51.100.1' });
      await client.execute('DELETE FROM rate_limits').catch(() => undefined);
      await enviar({ page: '/es/', kind: 'view', vid: VID }, { 'x-real-ip': '198.51.100.2' });
      const hashes = new Set((await filas()).map((f) => String(f['visitor_hash'])));
      expect(hashes.size).toBe(1);
    });

    it('sin vid, la huella NUNCA empieza por «k» (no se confunden)', async () => {
      await enviar({ page: '/ca/', kind: 'view' });
      expect(String((await filas())[0]?.['visitor_hash'])).toMatch(/^[0-9a-f]{32}$/);
    });

    it('un vid mal formado no guarda nada y no da error', async () => {
      const res = await enviar({ page: '/ca/', kind: 'view', vid: '<script>' });
      expect(res.status).toBe(204);
      expect(await filas()).toHaveLength(0);
    });
  });

  it.each([
    ['el panel', { page: '/ca/admin/', kind: 'view' }],
    ['una subruta del panel', { page: '/ca/admin/visites/', kind: 'view' }],
    ['una página que no es de este sitio', { page: 'https://malo.example/', kind: 'view' }],
    ['una ruta sin idioma', { page: '/secret', kind: 'view' }],
    ['texto con caracteres raros', { page: '/ca/<script>', kind: 'view' }],
    ['un tipo de evento inventado', { page: '/ca/', kind: 'hack' }],
    ['JSON roto', '{no es json'],
  ])('no guarda %s, y responde 204 igualmente', async (_n, cuerpo) => {
    const res = await enviar(cuerpo);
    expect(res.status).toBe(204);
    expect(await filas()).toHaveLength(0);
  });

  it.each(['Googlebot/2.1', 'HeadlessChrome/120', 'curl/8.0', 'python-requests/2'])(
    'no cuenta al robot «%s»',
    async (ua) => {
      const res = await enviar({ page: '/ca/', kind: 'view' }, { 'user-agent': ua });
      expect(res.status).toBe(204);
      expect(await filas()).toHaveLength(0);
    },
  );

  it('sin RATE_LIMIT_PEPPER no guarda nada y NO da error', async () => {
    delete process.env['RATE_LIMIT_PEPPER'];
    const res = await enviar({ page: '/ca/', kind: 'view' });
    expect(res.status).toBe(204);
    expect(await filas()).toHaveLength(0);
  });

  it('no guarda la IP ni el user-agent en ninguna columna', async () => {
    await enviar({ page: '/ca/', kind: 'view' });
    const volcado = JSON.stringify(await filas());
    expect(volcado).not.toContain(IP);
    expect(volcado).not.toContain('Mozilla');
  });
});

describe('cargarVisitas (lo que ve el panel)', () => {
  it('suma visitas y únicos por día, por página y por idioma', async () => {
    const ayer = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const ins = (dia: string, page: string, kind: string, v: string, n: number) =>
      client.execute({
        sql: 'INSERT INTO page_views (day_date, page, kind, visitor_hash, count) VALUES (?,?,?,?,?)',
        args: [dia, page, kind, v, n],
      });
    await ins(hoy, '/ca/', 'view', 'a', 3);
    await ins(hoy, '/ca/', 'view', 'b', 1);
    await ins(hoy, '/es/', 'view', 'a', 2);
    await ins(ayer, '/ca/', 'view', 'a', 4);
    await ins(hoy, '/ca/pdf/x', 'pdf', 'a', 5);
    /* Dos personas con cookie: «k1» vino hoy y ayer; «k2» solo hoy. */
    await ins(hoy, '/ca/', 'view', 'k1', 1);
    await ins(ayer, '/es/', 'view', 'k1', 1);
    await ins(hoy, '/ca/', 'view', 'k2', 1);

    const { cargarVisitas } = await import('../../components/admin/panel-datos');
    const d = await cargarVisitas(client);

    expect(d.error).toBeNull();
    expect(d.hoy).toBe(8); // 3 + 1 + 2 + 1 + 1
    expect(d.unicosHoy).toBe(4); // a, b, k1, k2
    expect(d.treintaDias).toBe(13);
    expect(d.conCookie).toBe(2); // k1 y k2
    expect(d.conCookieVuelven).toBe(1); // solo k1 volvió otro día
    expect(d.dias).toHaveLength(30);
    expect(d.paginas[0]).toEqual({ page: '/ca/', visitas: 10, unicos: 4 });
    expect(d.porIdioma.find((l) => l.lang === 'ca')?.total).toBe(10);
    expect(d.porIdioma.find((l) => l.lang === 'es')?.total).toBe(3);
    expect(d.eventos).toEqual([{ kind: 'pdf', total: 5 }]);
    /* Los PDF no inflan las visitas. */
    expect(d.paginas.some((p) => p.page.includes('pdf'))).toBe(false);
  });

  it('nada identificable llega al panel', async () => {
    await client.execute({
      sql: 'INSERT INTO page_views (day_date, page, kind, visitor_hash, count) VALUES (?,?,?,?,?)',
      args: [hoy, '/ca/', 'view', 'HUELLA-SECRETA-XYZ', 1],
    });
    const { cargarVisitas } = await import('../../components/admin/panel-datos');
    expect(JSON.stringify(await cargarVisitas(client))).not.toContain('HUELLA-SECRETA-XYZ');
  });

  it('sin tabla devuelve un error en llano, no revienta', async () => {
    const vacia = createClient({ url: ':memory:' });
    const { cargarVisitas } = await import('../../components/admin/panel-datos');
    const d = await cargarVisitas(vacia);
    expect(d.error).toMatch(/migracions/i);
    expect(d.treintaDias).toBe(0);
  });
});

describe('comprobaciones de privacidad', () => {
  const base = {
    pepper: 'x'.repeat(32),
    correoContacto: 'info@cefa.cat',
    primerDia: '2027-01-01',
    ultimoDia: '2027-01-10',
    hoy: '2027-01-10',
  };
  const por = (e: typeof base, id: string) =>
    comprobarPrivacidadVisitas(e).find((c) => c.id === id)?.estado;

  it('todo correcto', () => {
    expect(comprobarPrivacidadVisitas(base).every((c) => c.estado === 'ok')).toBe(true);
  });
  it('sin clave → error, y no se muestra la clave', () => {
    expect(por({ ...base, pepper: undefined as never }, 'clau')).toBe('ko');
    expect(por({ ...base, pepper: 'corta' }, 'clau')).toBe('ko');
    expect(JSON.stringify(comprobarPrivacidadVisitas(base))).not.toContain('xxxxxxxx');
  });
  it('sin correo de contacto → aviso', () => {
    expect(por({ ...base, correoContacto: null as never }, 'correu')).toBe('aviso');
  });
  it('datos más viejos que la retención → aviso', () => {
    expect(por({ ...base, primerDia: '2025-01-01', hoy: '2027-01-10' }, 'retencio')).toBe('aviso');
    expect(RETENCION_DIAS).toBe(400);
  });
  it('sin visitas → aviso con pistas; visitas viejas → aviso', () => {
    expect(por({ ...base, primerDia: null as never, ultimoDia: null as never }, 'rep')).toBe(
      'aviso',
    );
    expect(por({ ...base, ultimoDia: '2027-01-01' }, 'rep')).toBe('aviso');
  });
});

describe('baliza, banner y política', () => {
  const layout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
  const consent = readFileSync('src/lib/consent.ts', 'utf8');
  const banner = readFileSync('src/components/site/CookieBanner.astro', 'utf8');
  const footer = readFileSync('src/components/site/SiteFooter.astro', 'utf8');
  const legal = readFileSync('src/components/pages/LegalPage.astro', 'utf8');
  const scriptDe = (src: string): string => src.slice(src.indexOf('<script>'));

  it('respeta DNT y Global Privacy Control, y no se lanza en el panel', () => {
    expect(consent).toMatch(/doNotTrack === '1'/);
    expect(consent).toMatch(/globalPrivacyControl/);
    expect(layout).toMatch(/senalNoRastrear\(\)/);
    expect(layout).toMatch(/admin/);
  });
  it('la baliza no escribe nada en el dispositivo', () => {
    expect(scriptDe(layout)).not.toMatch(/document\.cookie|localStorage|sessionStorage|indexedDB/);
  });
  it('el id solo viaja con consentimiento y sin DNT/GPC', () => {
    expect(consent).toMatch(/senalNoRastrear\(\) \|\| consentimiento\(\) !== 'si'/);
    expect(layout).toMatch(/vidConConsentimiento\(\)/);
  });
  it('no se crea ninguna cookie sin pulsar «Accepta»', () => {
    const js = scriptDe(banner);
    /* escribirCookie del id solo aparece dentro del manejador de aceptar. */
    const aceptar = js.slice(js.indexOf('data-cookie-accept'), js.indexOf('data-cookie-reject'));
    expect(aceptar).toMatch(/escribirCookie\(COOKIE_VID/);
    expect(js.replace(aceptar, '')).not.toMatch(/escribirCookie\(COOKIE_VID/);
  });
  it('rechazar pesa lo mismo que aceptar y borra el id', () => {
    expect(banner).toMatch(/class="btn btn--solid" data-cookie-accept/);
    expect(banner).toMatch(/class="btn btn--solid" data-cookie-reject/);
    expect(scriptDe(banner)).toMatch(/borrarCookie\(COOKIE_VID\)/);
  });
  it('se puede cambiar la decisión desde el pie', () => {
    expect(footer).toMatch(/data-cookie-settings/);
    expect(scriptDe(banner)).toMatch(/\[data-cookie-settings\]/);
  });
  it('el panel y lo interno no llevan banner ni data-track', () => {
    expect(layout).toMatch(/data-track=\{seMide \?/);
    expect(layout).toMatch(/seMide \? <CookieBanner/);
    expect(layout).toMatch(/\(admin\|_sistema\)/);
  });
  it('medir NO depende de noindex (la web entera es noindex con contenido de ejemplo)', () => {
    expect(layout).not.toMatch(/data-track=\{noindex/);
    expect(layout).not.toMatch(/noindex \? null : <CookieBanner/);
  });
  it('la política explica las dos cookies, con duración, en los dos idiomas', () => {
    for (const t of [
      'cefa_consent',
      'cefa_vid',
      '180',
      '395',
      'Configuració de cookies',
      'Configuración de cookies',
    ]) {
      expect(
        legal + readFileSync('src/i18n/ca.ts', 'utf8') + readFileSync('src/i18n/es.ts', 'utf8'),
      ).toContain(t);
    }
    expect(legal).toMatch(/Comptador de visites/);
    expect(legal).toMatch(/Contador de visitas/);
    /* Las afirmaciones falsas de antes no pueden volver. */
    expect(legal).not.toMatch(/No hi ha analytics|No hay analítica|sense cookies\./);
  });
});
