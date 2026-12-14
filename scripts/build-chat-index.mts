/**
 * build-chat-index.mts — genera el índice que alimenta al asistente.
 *
 * POR QUÉ NO USA `getCollection`
 * `astro:content` solo existe dentro del bundle de Astro. Ya se intentó con una
 * integración y Node falla con «Received protocol 'astro:'». Ese error está
 * documentado en astro.config.mjs; no se reintenta. Aquí se lee el frontmatter
 * con `yaml` (dependencia que ya trae el proyecto) y la forma de los datos se
 * verifica en `chat-index.test.ts` contra el esquema real de `content.config.ts`.
 *
 * COLECCIONES OFICIALES: `vagues` y `comunicats`, más `guia` (fichas generales revisables en Git). Nada de scraping automático.
 *
 * VERIFICABILIDAD: `sourceId` es `coleccion/slug`, donde `slug` es el nombre de
 * archivo sin extensión — el mismo id que usa Astro para la URL. El test
 * comprueba que cada `sourceId` se resuelve a una página que existe en el
 * build, así que el modelo no puede citar contenido fantasma.
 *
 * DETERMINISMO: orden por `sourceId` y `lang`, recorte por palabras. Dos builds
 * del mismo commit producen el mismo archivo.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';

const CONTENT_DIR = join('src', 'content');
const OUT_DIR = 'src/data';
const OUT_FILE = join(OUT_DIR, 'chat-index.json');

/** Suficiente para responder sin arrastrar el comunicado entero. */
const MAX_CHARS = 900;

export interface ChatEntry {
  /** `coleccion/slug` — verificable contra el repositorio. */
  readonly sourceId: string;
  readonly kind: 'vaga' | 'comunicat' | 'guia';
  readonly lang: 'ca' | 'es';
  readonly title: string;
  readonly text: string;
}

interface Frontmatter {
  readonly data: Record<string, unknown>;
  readonly body: string;
}

/** Separa el frontmatter YAML del cuerpo Markdown. */
export function splitFrontmatter(raw: string): Frontmatter {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { data: {}, body: raw };
  const parsed = parseYaml(match[1] ?? '');
  return {
    data: typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {},
    body: raw.slice(match[0].length),
  };
}

/** Markdown → texto plano. No intenta ser un parser: quita ruido. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_>#]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, ' ')
    .trim();
}

/** Recorta sin partir palabras. */
export function clamp(text: string, max = MAX_CHARS): string {
  if (text.length <= max) return text;
  const cut = text.lastIndexOf(' ', max);
  return `${text.slice(0, cut > 0 ? cut : max)}…`;
}

/*
 * YAML NO respeta comillas implícitas: `year: 2027` llega como NÚMERO, no como
 * texto. La versión anterior solo aceptaba strings y descartaba los números,
 * así que el año desaparecía en silencio y las etiquetas salían «CEFA--001»
 * (con dos guiones). Se aceptan ambos tipos; un booleano o null sigue vacío.
 */
const str = (v: unknown): string =>
  typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
const translated = (v: unknown): { ca: string; es?: string } => {
  if (typeof v === 'object' && v !== null) {
    const o = v as Record<string, unknown>;
    return { ca: str(o['ca']), es: str(o['es']) || undefined };
  }
  return { ca: '' };
};

const mdFiles = (collection: string): string[] => {
  try {
    return readdirSync(join(CONTENT_DIR, collection))
      .filter((n) => n.endsWith('.md') || n.endsWith('.mdx'))
      .sort();
  } catch {
    return [];
  }
};

/**
 * Los ejemplos NO entran en el índice del chat salvo en una demo deliberada.
 * Si entraran, el asistente respondería con una convocatoria inventada como si
 * fuera un hecho de la web.
 */
const includeExamples = (): boolean => process.env['DEMO_CONTENT'] === '1';

export function buildIndex(opts: { examples?: boolean } = {}): ChatEntry[] {
  const entries: ChatEntry[] = [];
  const skip = (data: Record<string, unknown>): boolean =>
    data['example'] === true && !(opts.examples ?? includeExamples());

  for (const file of mdFiles('vagues')) {
    const raw = readFileSync(join(CONTENT_DIR, 'vagues', file), 'utf8');
    const { data } = splitFrontmatter(raw);
    if (skip(data)) continue;
    const causes = translated(data['causes']);
    const points = Array.isArray(data['points'])
      ? (data['points'] as Record<string, unknown>[])
      : [];
    const pointText = points
      .map(
        (p) =>
          `${str(p['name'])} (${str(p['time'])}${p['address'] ? `, ${str(p['address'])}` : ''})`,
      )
      .join('; ');

    const ref = str(data['ref']);
    const startsAt = str(data['startsAt']);
    const endsAt = str(data['endsAt']);
    const when = `${startsAt.slice(0, 10)} → ${endsAt.slice(0, 10)}`;
    const state =
      data['cancelled'] === true
        ? 'ANUL·LADA'
        : data['confirmed'] === false
          ? 'Pendent de confirmació'
          : 'Confirmada';

    entries.push({
      sourceId: `vagues/${file.replace(/\.mdx?$/, '')}`,
      kind: 'vaga',
      lang: 'ca',
      title: `Aturada ${ref}`,
      text: clamp(
        [
          `Aturada del ${when}. ${state}.`,
          `Convocada per: ${str(data['convenedBy'])}.`,
          `Causes: ${causes.ca}`,
          pointText ? `Punts de concentració: ${pointText}.` : '',
          `Verificada el ${str(data['verifiedAt']).slice(0, 10)}.`,
        ]
          .filter(Boolean)
          .join(' '),
      ),
    });

    if (causes.es) {
      entries.push({
        sourceId: `vagues/${file.replace(/\.mdx?$/, '')}`,
        kind: 'vaga',
        lang: 'es',
        title: `Paro ${ref}`,
        text: clamp(
          [
            `Paro del ${when}. ${state}.`,
            `Convocada por: ${str(data['convenedBy'])}.`,
            `Causas: ${causes.es}`,
            pointText ? `Puntos de concentración: ${pointText}.` : '',
            `Verificada el ${str(data['verifiedAt']).slice(0, 10)}.`,
          ]
            .filter(Boolean)
            .join(' '),
        ),
      });
    }
  }

  for (const file of mdFiles('comunicats')) {
    const raw = readFileSync(join(CONTENT_DIR, 'comunicats', file), 'utf8');
    const { data } = splitFrontmatter(raw);
    if (skip(data)) continue;
    const title = translated(data['title']);
    const label = `CEFA-${str(data['year'])}-${String(Number(data['number'] ?? 0)).padStart(3, '0')}`;
    const body = translated(data['body']);
    const slug = file.replace(/\.mdx?$/, '');

    /*
     * EL CUERPO VA EN EL IDIOMA DE LA ENTRADA, NO SIEMPRE EL MISMO.
     *
     * Antes el cuerpo era el Markdown del archivo (uno solo, en catalán) y se
     * pegaba a las dos entradas: la del castellano respondía con texto en
     * catalán. Ahora se usa `body.ca` para la catalana y `body.es` para la
     * española. Si falta la traducción, se cae al catalán a propósito: es
     * mejor responder con el texto original que con un hueco.
     */
    entries.push({
      sourceId: `comunicats/${slug}`,
      kind: 'comunicat',
      lang: 'ca',
      title: `${label} · ${title.ca}`,
      text: clamp(`${title.ca}. ${plainText(body.ca)}`),
    });

    if (title.es) {
      entries.push({
        sourceId: `comunicats/${slug}`,
        kind: 'comunicat',
        lang: 'es',
        title: `${label} · ${title.es}`,
        text: clamp(`${title.es}. ${plainText(body.es ?? body.ca)}`),
      });
    }
  }

  /* GUIA: fichas generales (justificar faltas, qué es la CEFA, cómo funciona la web…).
     Solo alimentan al asistente; no son comunicados ni se publican como página. */
  for (const file of mdFiles('guia')) {
    if (file.toLowerCase() === 'readme.md') continue;
    const { data } = splitFrontmatter(readFileSync(join(CONTENT_DIR, 'guia', file), 'utf8'));
    const title = translated(data['title']);
    const body = translated(data['body']);
    const slug = file.replace(/\.mdx?$/, '');
    for (const lang of ['ca', 'es'] as const) {
      const t = lang === 'ca' ? title.ca : (title.es ?? title.ca);
      const b = lang === 'ca' ? body.ca : (body.es ?? body.ca);
      if (!t || !b) continue;
      entries.push({
        sourceId: `guia/${slug}`,
        kind: 'guia',
        lang,
        title: t,
        text: clamp(`${t}. ${b}`, 1100),
      });
    }
  }

  return entries.sort(
    (a, b) =>
      a.sourceId.localeCompare(b.sourceId) ||
      a.lang.localeCompare(b.lang) ||
      a.title.localeCompare(b.title),
  );
}

/* ── CLI ──────────────────────────────────────────────────────────────────── */
const isMain = process.argv[1]?.endsWith('build-chat-index.mts');
if (isMain) {
  const entries = buildIndex();

  if (entries.length === 0) {
    /* Un índice vacío haría que el asistente respondiera «no consta» a todo sin
       que nadie se diera cuenta. Mejor fallar el build. */
    console.error('[chat-index] índice vacío: el asistente no tendría nada que citar.');
    process.exit(1);
  }

  const sourceIds = [...new Set(entries.map((e) => e.sourceId))].sort();
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(
    OUT_FILE,
    `${JSON.stringify({ version: 1, sourceIds, entries }, null, 1)}\n`,
    'utf8',
  );

  const bytes = readFileSync(OUT_FILE).length;
  console.log(
    `[chat-index] ${entries.length} entradas · ${sourceIds.length} fuentes · ${(bytes / 1024).toFixed(1)} KB`,
  );
}
