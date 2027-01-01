/**
 * detector.ts — mira la web del sindicato y avisa de anuncios nuevos.
 *
 * Lee el canal de noticias (RSS) de la web y se queda con las que hablan de
 * vaga o huelga en el título o en el resumen: una convocatoria no siempre lo
 * dice en el título. Algún aviso de más es el precio; lo lee una persona.
 *
 * REGLAS
 *  · NO PUBLICA NADA y no usa IA. Guarda los enlaces nuevos y manda un correo a
 *    la comisión; la convocatoria la escribe y la aprueban personas.
 *  · Lo que viene de fuera es un DATO: solo se guardan título y enlace, y solo
 *    enlaces del mismo dominio que la fuente.
 *  · La primera vez que se mira una fuente se anota lo que hay SIN avisar: si
 *    no, el primer día llegaría un correo con todo lo antiguo.
 *
 * Corre en Vercel (`/api/cron/detector`, una vez al día) y desde el panel.
 */
import { CORREO_COMISION } from '../correo';
import { plantillaCorreo } from './correo-plantilla';
import type { Db } from './db';
import { reserveQuota, sendEmail, type SendDeps } from './email';
import { safeFetchPublic } from './safe-fetch';
import { siteUrl } from './site-url';

export const FUENTE_POR_DEFECTO = 'https://sindicatdestudiants.net/index.php?format=feed&type=rss';
/** Entre dos revisiones: quien llame de más no consigue que se pida nada. */
export const PAUSA_MS = 10 * 60 * 1000;
const MAX_BYTES = 3 * 1024 * 1024;
/** Una noticia más vieja que esto no es una convocatoria nueva. */
const ANTIGUA_MS = 45 * 24 * 60 * 60 * 1000;
/** Revisiones fallidas seguidas antes de avisar de que el detector no va. */
export const FALLOS_PARA_AVISAR = 3;

/** Palabras que hacen que una noticia parezca una convocatoria. */
export const CONVOCATORIA =
  /(?<![\p{L}])(vaga|vagues|huelga|huelgas|aturada|aturades|paro estudiantil)(?![\p{L}])/iu;

export interface Anuncio {
  readonly url: string;
  readonly titulo: string;
}

export function fuentes(): string[] {
  const propias = (process.env['SINDICAT_SOURCES'] ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.startsWith('https://'));
  return propias.length > 0 ? propias : [FUENTE_POR_DEFECTO];
}

const ENTIDADES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  aacute: 'á',
  agrave: 'à',
  eacute: 'é',
  egrave: 'è',
  iacute: 'í',
  oacute: 'ó',
  ograve: 'ò',
  uacute: 'ú',
  uuml: 'ü',
  ccedil: 'ç',
  ntilde: 'ñ',
  iexcl: '¡',
  iquest: '¿',
  laquo: '«',
  raquo: '»',
  rsquo: '’',
  lsquo: '‘',
  ndash: '–',
  mdash: '—',
};

function texto(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (todo, e: string) => {
      if (e[0] !== '#') return ENTIDADES[e.toLowerCase()] ?? todo;
      const n = e[1]?.toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
      return Number.isInteger(n) && n > 31 && n <= 0x10ffff ? String.fromCodePoint(n) : ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

const campo = (item: string, nombre: string): string =>
  new RegExp(`<${nombre}[^>]*>([\\s\\S]*?)</${nombre}>`)
    .exec(item)?.[1]
    ?.replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '')
    .trim() ?? '';

/**
 * Noticias del canal. `total` son todas las leídas: si es 0, la web ha cambiado
 * o no es un RSS. `anuncios`, las recientes que parecen una convocatoria.
 */
export function extraerAnuncios(
  rss: string,
  base: string,
  nowMs: number,
): { total: number; anuncios: Anuncio[] } {
  const origen = new URL(base);
  const vistos = new Map<string, string>();
  let total = 0;

  for (const m of rss.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)) {
    const item = m[1]!;
    const titulo = texto(campo(item, 'title')).slice(0, 200);
    const enlace = texto(campo(item, 'link'));
    if (!titulo || !enlace) continue;
    total += 1;

    const fecha = Date.parse(campo(item, 'pubDate'));
    if (!Number.isNaN(fecha) && nowMs - fecha > ANTIGUA_MS) continue;
    if (!CONVOCATORIA.test(`${titulo} ${texto(campo(item, 'description'))}`)) continue;

    let url: URL;
    try {
      url = new URL(enlace, origen);
    } catch {
      continue;
    }
    if (url.protocol !== 'https:' || url.hostname !== origen.hostname) continue;
    url.hash = '';
    vistos.set(url.toString(), titulo);
  }

  return { total, anuncios: [...vistos].map(([url, titulo]) => ({ url, titulo })) };
}

export interface EstadoDetector {
  readonly cuando: string;
  readonly ok: boolean;
  /** Explicación corta en catalán, para el panel. */
  readonly detalle: string;
  readonly nuevos: number;
  /** Revisiones fallidas seguidas. */
  readonly fallos: number;
}

async function leerAjuste(db: Db, key: string): Promise<string | null> {
  const res = await db.execute({ sql: 'SELECT value FROM settings WHERE key = ?', args: [key] });
  const v = res.rows[0]?.['value'];
  return typeof v === 'string' ? v : null;
}

async function escribirAjuste(db: Db, key: string, value: string, nowMs: number): Promise<void> {
  await db.execute({
    sql: `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
          ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [key, value, new Date(nowMs).toISOString()],
  });
}

export async function estadoDetector(db: Db): Promise<EstadoDetector | null> {
  const raw = await leerAjuste(db, 'detector:estado');
  return raw ? (JSON.parse(raw) as EstadoDetector) : null;
}

export async function ultimosAnuncios(
  db: Db,
  limite = 20,
): Promise<Array<Anuncio & { visto: string }>> {
  const res = await db.execute({
    sql: `SELECT canonical_url, title, first_seen_at FROM sindicat_seen_urls
          ORDER BY first_seen_at DESC, rowid ASC LIMIT ?`,
    args: [limite],
  });
  return res.rows.map((r: Record<string, unknown>) => ({
    url: String(r['canonical_url']),
    titulo: String(r['title'] ?? r['canonical_url']),
    visto: String(r['first_seen_at']),
  }));
}

interface Aviso {
  readonly asunto: string;
  readonly titulo: string;
  readonly parrafos: readonly string[];
  readonly nota: string;
}

async function avisar(db: Db, aviso: Aviso, deps: SendDeps): Promise<boolean> {
  if (!(await reserveQuota(db))) return false;
  const site = siteUrl();
  const panel = site ? `${site}/ca/admin/vagues/` : null;
  const res = await sendEmail(
    {
      to: { email: process.env['CEFA_CONTACT_INBOX_EMAIL']?.trim() || CORREO_COMISION },
      subject: `[CEFA web] ${aviso.titulo}`,
      text: [...aviso.parrafos, panel ?? '', aviso.nota].filter(Boolean).join('\n\n'),
      html: plantillaCorreo({
        lang: 'ca',
        titulo: aviso.titulo,
        resumen: aviso.asunto,
        parrafos: [...aviso.parrafos],
        ...(panel ? { boton: { texto: 'Veure-ho al panell', url: panel } } : {}),
        nota: aviso.nota,
      }),
      tag: 'detector',
    },
    deps,
  );
  return res.ok;
}

const avisoConvocatoria = (nuevos: readonly Anuncio[]): Aviso => ({
  asunto: nuevos[0]!.titulo,
  titulo: 'Possible convocatòria nova',
  parrafos: [
    'Hi ha notícies noves a la web del sindicat que parlen de vaga.',
    ...nuevos.map((a) => `${a.titulo}\n${a.url}`),
  ],
  nota: 'No s’ha publicat res. Obriu l’enllaç i comproveu-ho abans de fer res.',
});

const avisoAveria = (detalle: string): Aviso => ({
  asunto: detalle,
  titulo: 'El detector no funciona',
  parrafos: [
    `Fa ${FALLOS_PARA_AVISAR} revisions seguides que el detector de vagues falla.`,
    detalle,
  ],
  nota: 'Mentre falli, mireu la web del sindicat a mà.',
});

export interface RevisarDeps extends SendDeps {
  /** Para las pruebas: la descarga de la fuente. */
  readonly bajar?: (url: string) => Promise<{ ok: boolean; text?: string; reason?: string }>;
  readonly nowMs?: number;
}

const bajarFuente = (url: string) =>
  safeFetchPublic(url, { hosts: new Set([new URL(url).hostname]), maxBytes: MAX_BYTES });

/** Revisa las fuentes. Devuelve `null` si hace demasiado poco de la última vez. */
export async function revisar(db: Db, deps: RevisarDeps = {}): Promise<EstadoDetector | null> {
  const nowMs = deps.nowMs ?? Date.now();
  const previo = await estadoDetector(db);
  if (previo && nowMs - Date.parse(previo.cuando) < PAUSA_MS) return null;

  const problemas: string[] = [];
  const nuevos: Anuncio[] = [];
  const bases: string[] = [];

  for (const fuente of fuentes()) {
    const bajar: NonNullable<RevisarDeps['bajar']> = deps.bajar ?? bajarFuente;
    const res = await bajar(fuente);
    if (!res.ok || res.text === undefined) {
      problemas.push(`No s’ha pogut llegir ${fuente} (${res.reason ?? 'error'}).`);
      continue;
    }
    const { total, anuncios } = extraerAnuncios(res.text, fuente, nowMs);
    if (total === 0) {
      problemas.push(`A ${fuente} no s’hi ha trobat cap notícia: potser la web ha canviat.`);
      continue;
    }
    const marca = `detector:base:${new URL(fuente).hostname}`;
    const primeraVez = (await leerAjuste(db, marca)) === null;
    for (const a of anuncios) {
      const alta = await db.execute({
        sql: `INSERT INTO sindicat_seen_urls (canonical_url, title, first_seen_at) VALUES (?, ?, ?)
              ON CONFLICT (canonical_url) DO NOTHING`,
        args: [a.url, a.titulo, new Date(nowMs).toISOString()],
      });
      if (!primeraVez && (alta.rowsAffected ?? 0) > 0) nuevos.push(a);
    }
    if (primeraVez) {
      await escribirAjuste(db, marca, '1', nowMs);
      bases.push(fuente);
    }
  }

  if (nuevos.length > 0 && !(await avisar(db, avisoConvocatoria(nuevos), deps))) {
    /* Sin aviso no cuentan como vistos: mañana se vuelve a intentar. */
    for (const a of nuevos) {
      await db.execute({
        sql: 'DELETE FROM sindicat_seen_urls WHERE canonical_url = ?',
        args: [a.url],
      });
    }
    problemas.push('Hi ha anuncis nous però el correu d’avís no ha sortit.');
    nuevos.length = 0;
  }

  const detalle =
    problemas.join(' ') ||
    (bases.length > 0
      ? 'Primera revisió: s’ha anotat el que ja hi havia, sense enviar cap correu.'
      : nuevos.length > 0
        ? 'S’ha avisat la comissió per correu.'
        : 'Res de nou.');
  const fallos = problemas.length > 0 ? (previo?.fallos ?? 0) + 1 : 0;
  if (fallos === FALLOS_PARA_AVISAR) await avisar(db, avisoAveria(detalle), deps);
  const estado: EstadoDetector = {
    cuando: new Date(nowMs).toISOString(),
    ok: problemas.length === 0,
    detalle,
    nuevos: nuevos.length,
    fallos,
  };
  await escribirAjuste(db, 'detector:estado', JSON.stringify(estado), nowMs);
  return estado;
}
