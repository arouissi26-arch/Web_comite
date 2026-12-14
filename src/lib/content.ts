/**
 * lib/content.ts — Puente entre Content Collections y la máquina de estados.
 *
 * POR QUÉ HAY UNA CAPA AQUÍ
 * Las páginas no deberían saber si un dato viene de una colección, de un JSON o
 * de una API futura: piden «la próxima convocatoria» y reciben un objeto con el
 * estado ya calculado. Así, cuando el contenido pase a un CMS, la máquina de
 * estados y el hero no cambian ni una línea.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { computeHeroState, getStrikeState, type HeroState, type StrikeEdict } from './strike';
import { ALLOW_EXAMPLES, DEMO_CONTENT } from './site';
import { route } from './routes';

/**
 * ¿Se ocultan los datos marcados `example:true`?
 * · En dev NO: hay que poder ver el diseño con datos.
 * · En build SÍ, salvo ALLOW_EXAMPLES=1 (demos deliberadas).
 * Se usa `import.meta.env.DEV` en vez de comparar NODE_ENV: Astro lo inyecta
 * en el bundle y el modo dev funciona sin variables de entorno.
 */
const HIDE_EXAMPLES = import.meta.env.PROD && !ALLOW_EXAMPLES;

/**
 * AL DESPLEGAR LA PRIMERA VEZ TODAVÍA NO HAY CONTENIDO REAL.
 *
 * El contenido de `src/content/` son datos de EJEMPLO: comunicados y
 * convocatorias inventadas que existen para diseñar y para que los tests
 * tengan algo. En producción `HIDE_EXAMPLES` los oculta… y entonces la web se
 * queda vacía: portada sin cartel, calendario sin fechas, archivo sin
 * comunicados.
 *
 * `demoMode()` dice si hay que rellenar esos huecos con los ejemplos MARCADOS
 * como tales. Es lo que ya hacen las páginas: pintan el aviso «DADES
 * D'EXEMPLE» encima. Así la web es navegable desde el primer despliegue sin
 * afirmar nunca una fecha real.
 *
 * NO se usa `ALLOW_EXAMPLES` para esto: esa variable PUBLICARÍA los ejemplos
 * como si fueran datos reales, sin aviso. Son cosas distintas.
 */
export function demoMode(realCount: number): boolean {
  return DEMO_CONTENT && realCount === 0;
}

/**
 * Contenido REAL en CUALQUIERA de las dos colecciones.
 *
 * `demoMode` se decidía por colección: con un comunicado real y ninguna vaga,
 * la portada seguía enseñando la convocatoria inventada del 11 de marzo junto
 * a un comunicado verdadero. Los ejemplos rellenan huecos solo cuando NO hay
 * nada real en ningún sitio.
 */
async function realTotal(): Promise<number> {
  const [v, c] = await Promise.all([getCollection('vagues'), getCollection('comunicats')]);
  return v.filter((e) => !e.data.example).length + c.filter((e) => !e.data.example).length;
}

/**
 * ¿Lo que acaba de cargarse son TODO ejemplos?
 *
 * Las páginas lo usan para pintar el aviso. No basta con mirar
 * `entry.data.example` de un documento suelto: en modo demostración no hay
 * ninguno real, y el aviso tiene que estar en TODAS las páginas que muestran
 * fechas, no sólo en los índices.
 */
export function allExamples(entries: readonly { data: { example: boolean } }[]): boolean {
  return entries.length > 0 && entries.every((e) => e.data.example);
}

export type VagaEntry = CollectionEntry<'vagues'>;
export type ComunicatEntry = CollectionEntry<'comunicats'>;

/** Convierte una entrada de contenido en el tipo que entiende `strike.ts`. */
export function toEdict(entry: VagaEntry): StrikeEdict {
  return {
    startsAt: entry.data.startsAt,
    endsAt: entry.data.endsAt,
    convenedBy: entry.data.convenedBy,
    verifiedAt: entry.data.verifiedAt,
    confirmed: entry.data.confirmed,
    cancelled: entry.data.cancelled,
    cancelledSource: entry.data.cancelledSource,
  };
}

/** Convierte en `Date`. Acepta el «ahora» simulado de dev/preview. */
export function nowFrom(iso: string | null): Date {
  if (!iso) return new Date();
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export async function loadVagues(): Promise<VagaEntry[]> {
  const all = await getCollection('vagues');
  /* En producción, los ejemplos sólo se publican con permiso explícito. El
     guardia del build ya lo comprueba; aquí se filtran para que ni siquiera
     aparezcan si alguien levantó el permiso. */
  const list = HIDE_EXAMPLES ? all.filter((v) => !v.data.example) : all;
  /* Sin nada real, la web se queda sin fechas. Se muestran los ejemplos, que
     las páginas ya señalan con el aviso «DADES D'EXEMPLE». */
  const shown = demoMode(await realTotal()) && HIDE_EXAMPLES ? all : list;
  return shown.sort((a, b) => Date.parse(a.data.startsAt) - Date.parse(b.data.startsAt));
}

/**
 * Markdown → HTML, con el MISMO procesador que el resto del sitio.
 *
 * POR QUÉ HACE FALTA
 * El cuerpo de un comunicado vive en el frontmatter (`body.ca` / `body.es`)
 * para que el esquema pueda exigir los dos idiomas; el Markdown del archivo es
 * una sola versión sin idioma, y la ficha en castellano acababa enseñando el
 * catalán. `<Content />` solo renderiza el cuerpo del archivo, así que el texto
 * del frontmatter se convierte aquí.
 *
 * De dónde sale el procesador: de `markdown.processor` en `astro.config.mjs`
 * (el mismo con el que se compilan las colecciones). `createRenderer` se crea
 * una vez por proceso, no por documento.
 */
interface MarkdownRenderer {
  render: (md: string) => Promise<{ code: string }>;
}
let renderer: MarkdownRenderer | null = null;

async function getMarkdownRenderer(): Promise<MarkdownRenderer> {
  if (!renderer) {
    const { satteri } = await import('@astrojs/markdown-satteri');
    renderer = (await satteri().createRenderer({})) as unknown as MarkdownRenderer;
  }
  return renderer;
}

export async function markdownToHtml(md: string): Promise<string> {
  const r = await getMarkdownRenderer();
  const out = await r.render(md);
  return out.code;
}

export async function loadComunicats(): Promise<ComunicatEntry[]> {
  const all = await getCollection('comunicats');
  const list = HIDE_EXAMPLES ? all.filter((c) => !c.data.example) : all;
  const shown = demoMode(await realTotal()) && HIDE_EXAMPLES ? all : list;
  /* Orden descendente: el índice muestra primero el más reciente. */
  return shown.sort((a, b) => b.data.year - a.data.year || b.data.number - a.data.number);
}

export interface VagaWithState {
  readonly entry: VagaEntry;
  readonly state: ReturnType<typeof getStrikeState>;
}

/** Todas las convocatorias con su estado calculado en `now`. */
export function withStates(vagues: VagaEntry[], now: Date): VagaWithState[] {
  return vagues.map((entry) => ({ entry, state: getStrikeState(toEdict(entry), now) }));
}

/**
 * La convocatoria que manda en el hero: la próxima que no ha terminado y no
 * está cancelada. Si no hay ninguna, se usa la última finalizada para que el
 * hero conserve su verificación (nunca se inventa una fecha).
 */
export function pickHeroVaga(vagues: VagaEntry[], now: Date): VagaEntry | null {
  const t = now.getTime();
  const live = vagues.filter((v) => {
    const state = getStrikeState(toEdict(v), now);
    return state !== 'finished' && state !== 'cancelled' && state !== 'none';
  });
  if (live.length > 0) {
    /* La más próxima primero; si hay una en curso, manda. */
    return (
      live.sort((a, b) => Date.parse(a.data.startsAt) - Date.parse(b.data.startsAt))[0] ?? null
    );
  }
  const past = vagues
    .filter((v) => Date.parse(v.data.endsAt) < t)
    .sort((a, b) => Date.parse(b.data.endsAt) - Date.parse(a.data.endsAt));
  return past[0] ?? null;
}

/** Estado del hero listo para renderizar. */
export function heroFor(vagues: VagaEntry[], now: Date): HeroState {
  const chosen = pickHeroVaga(vagues, now);
  const hero = computeHeroState(chosen ? toEdict(chosen) : null, now);
  /* Si la elegida ya terminó —o no hay ninguna— el hero no debe mostrar una
     cuenta atrás: se convierte en `none` conservando la fecha de verificación
     más reciente, que es el único dato temporal honesto que se puede dar. */
  if (!chosen) {
    const lastVerified =
      vagues.map((v) => v.data.verifiedAt).sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;
    return { kind: 'none', verifiedAt: lastVerified };
  }
  if (Date.parse(chosen.data.endsAt) < now.getTime() && hero.kind !== 'cancelled') {
    return { kind: 'none', verifiedAt: chosen.data.verifiedAt };
  }
  return hero;
}

/** ¿Hay alguna convocatoria en urgencia? Activa el aviso global. */
export function urgentVaga(vagues: VagaEntry[], now: Date): VagaEntry | null {
  return vagues.find((v) => getStrikeState(toEdict(v), now) === 'urgent') ?? null;
}

/** Próxima convocatoria futura, para los accesos rápidos y el calendario. */
export function nextVaga(vagues: VagaEntry[], now: Date): VagaEntry | null {
  const t = now.getTime();
  return (
    vagues
      .filter((v) => Date.parse(v.data.startsAt) > t && !v.data.cancelled)
      .sort((a, b) => Date.parse(a.data.startsAt) - Date.parse(b.data.startsAt))[0] ?? null
  );
}

/** Número oficial formateado: 3 → CEFA-2027-003 */
export function statementRef(year: number, number: number): string {
  return `CEFA-${year}-${String(number).padStart(3, '0')}`;
}

/** Enlace interno al detalle de un comunicado. */
/* Prefijo de subdirectorio (GitHub Pages); vacío cuando el sitio va en la raíz. */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export function statementHref(locale: 'ca' | 'es', year: number, number: number): string {
  return `${BASE}/${locale}/${locale === 'ca' ? 'comunicats' : 'comunicados'}/${year}-${String(
    number,
  ).padStart(3, '0')}/`;
}

/** Todos los puntos de concentración de una convocatoria. */
export function pointsOf(entry: VagaEntry | null) {
  return entry?.data.points ?? [];
}

/* ── Registro de cambios global ────────────────────────────────────────────
 * «Nunca se edita en silencio»: el registro no es una página que alguien
 * mantiene a mano — se DERIVA de los `changes` de cada comunicado y de la
 * fecha de verificación de cada convocatoria. Si alguien edita un documento y
 * olvida anotarlo, no aparece aquí; por eso el esquema exige `changes` con la
 * numeración contigua desde 1 y el guardia de build lo comprueba.
 */
export interface ChangeEntry {
  /** Fecha del cambio, en ISO con desfase. */
  readonly at: string;
  readonly kind: 'statement' | 'strike';
  /** Referencia legible: CEFA-2027-003 o «Convocatòria 2027-03-11». */
  readonly doc: string;
  readonly href: string;
  readonly version?: number;
  readonly note: string;
}

export function collectChanges(
  comunicats: ComunicatEntry[],
  vagues: VagaEntry[],
  locale: 'ca' | 'es',
): ChangeEntry[] {
  const out: ChangeEntry[] = [];

  for (const c of comunicats) {
    const ref = statementRef(c.data.year, c.data.number);
    for (const ch of c.data.changes) {
      out.push({
        at: ch.at,
        kind: 'statement',
        doc: ref,
        href: statementHref(locale, c.data.year, c.data.number),
        version: ch.version,
        /* El motivo del cambio viaja en los dos idiomas: cada página enseña el
           suyo, igual que el documento. */
        note: ch.note[locale],
      });
    }
  }

  for (const v of vagues) {
    out.push({
      at: v.data.verifiedAt,
      kind: 'strike',
      doc: `Convocatòria ${v.data.ref}`,
      href: `${route(locale, 'calendar')}#vaga-${v.id}`,
      note:
        locale === 'ca'
          ? `Verificació de la convocatòria convocada per ${v.data.convenedBy}.`
          : `Verificación de la convocatoria convocada por ${v.data.convenedBy}.`,
    });
  }

  return out.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
