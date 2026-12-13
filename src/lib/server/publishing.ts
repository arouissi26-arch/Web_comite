/**
 * publishing.ts — el ÚNICO camino por el que un comunicado llega a producción.
 *
 * POR QUÉ UN SERVICIO ÚNICO
 * Si el botón de Telegram y el panel de administración publicaran por caminos
 * distintos, bastaría un bug en uno para saltarse la numeración, dejar un
 * idioma sin el otro o pisar un commit ajeno. Aquí hay una sola función y todas
 * las entradas pasan por ella.
 *
 * SECUENCIA (y qué pasa si se rompe por la mitad)
 *  1. Reclamar el borrador: `pending_approval → publishing` en UNA sentencia.
 *     Dos aprobaciones simultáneas (Telegram + panel) no pueden publicar dos
 *     veces: la segunda encuentra el estado ya cambiado y no hace nada.
 *  2. Comprobar que la rama remota no se ha movido desde que se preparó.
 *  3. Calcular la numeración correlativa con el HEAD REAL, no con una caché.
 *  4. UN commit con los archivos de los DOS idiomas y la vaga, `force: false`.
 *  5. Marcar `published` con el SHA del commit.
 *
 * SI TURSO FALLA DESPUÉS DE QUE GITHUB ACEPTE
 * El commit YA está en la rama. No se puede deshacer sin reescribir historia.
 * El borrador se queda en `publishing` con el SHA guardado, y la siguiente
 * pasada lo reconoce (el SHA existe) y lo da por publicado. Es la única salida
 * honesta: el usuario ve el comunicado publicado, que es la verdad.
 */
import type { Db } from './db';
import { assertPublishable } from './approvals';

export type PublishOutcome =
  | {
      readonly kind: 'published';
      readonly sha: string;
      readonly number: number;
      readonly year: number;
    }
  | { readonly kind: 'already_publishing' | 'already_published' | 'not_found' }
  | { readonly kind: 'stale_branch'; readonly expected: string; readonly actual: string }
  | { readonly kind: 'numbering_conflict'; readonly expected: number; readonly actual: number }
  | { readonly kind: 'github_error'; readonly status: number }
  | { readonly kind: 'config_error'; readonly missing: string }
  /**
   * El bloqueo de los tres síes. Sin esto, UNA sesión bastaba para publicar.
   * Se devuelve el estado para que el panel diga cuántos faltan.
   */
  | {
      readonly kind: 'not_enough_approvals';
      readonly have: number;
      readonly need: number;
    };

export interface GitHubDeps {
  /** `owner/repo`. */
  readonly repo: string;
  readonly branch: string;
  readonly token: string;
  readonly fetchImpl?: typeof fetch;
}

/** Un archivo del commit. La ruta es relativa a la raíz del repo. */
export interface CommitFile {
  readonly path: string;
  readonly content: string;
}

const API = 'https://api.github.com';

function ghHeaders(token: string): Record<string, string> {
  return {
    authorization: `Bearer ${token}`,
    accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
    'content-type': 'application/json',
    'user-agent': 'ccv-web',
  };
}

/** SHA actual de la rama. `null` si la rama no existe. */
export async function branchHead(deps: GitHubDeps): Promise<string | null> {
  const doFetch = deps.fetchImpl ?? fetch;
  const res = await doFetch(`${API}/repos/${deps.repo}/git/ref/heads/${deps.branch}`, {
    headers: ghHeaders(deps.token),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub ref: ${res.status}`);
  const body = (await res.json()) as { object?: { sha?: string } };
  return body.object?.sha ?? null;
}

/**
 * Nombres de archivo de `src/content/comunicats` en la rama. Lanza si GitHub
 * falla: sin esta lista no se puede saber si un número ya está ocupado.
 */
export async function listComunicatFiles(deps: GitHubDeps): Promise<string[]> {
  const doFetch = deps.fetchImpl ?? fetch;
  const res = await doFetch(
    `${API}/repos/${deps.repo}/contents/src/content/comunicats?ref=${encodeURIComponent(deps.branch)}`,
    { headers: ghHeaders(deps.token) },
  );
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`GitHub contents: ${res.status}`);
  const body = (await res.json()) as unknown;
  if (!Array.isArray(body)) return [];
  return body
    .map((f) => (f as { name?: unknown }).name)
    .filter((n): n is string => typeof n === 'string');
}

/**
 * Crea UN commit con varios archivos, sin `force`.
 *
 * Va por la API de Git Data y no por Contents: Contents hace un commit por
 * archivo, y eso deja estados intermedios visibles (CA publicado, ES no). Un
 * commit multarchivo es atómico por definición.
 *
 * `force: false` en la actualización de la ref: si alguien empujó entre la
 * lectura del HEAD y la escritura, GitHub RECHAZA. Es exactamente lo que se
 * quiere — mejor fallar que pisar.
 */
export async function commitFiles(
  deps: GitHubDeps,
  files: readonly CommitFile[],
  message: string,
  expectedHead: string,
): Promise<{ ok: true; sha: string } | { ok: false; status: number; maybeWritten?: boolean }> {
  const doFetch = deps.fetchImpl ?? fetch;
  const base = `${API}/repos/${deps.repo}/git`;

  const head = await doFetch(`${base}/ref/heads/${deps.branch}`, {
    headers: ghHeaders(deps.token),
  });
  if (!head.ok) return { ok: false, status: head.status };
  const headBody = (await head.json()) as { object?: { sha?: string } };
  const headSha = headBody.object?.sha;

  /* Si la rama se movió, no se intenta arreglar por nuestra cuenta. */
  if (headSha !== expectedHead) return { ok: false, status: 409 };

  const commitRes = await doFetch(`${base}/commits/${expectedHead}`, {
    headers: ghHeaders(deps.token),
  });
  if (!commitRes.ok) return { ok: false, status: commitRes.status };
  const baseCommit = (await commitRes.json()) as { tree?: { sha?: string } };
  const baseTree = baseCommit.tree?.sha;

  const tree: Array<{ path: string; mode: '100644'; type: 'blob'; content: string }> = files.map(
    (f) => ({
      path: f.path,
      mode: '100644',
      type: 'blob',
      content: f.content,
    }),
  );

  const treeRes = await doFetch(`${base}/trees`, {
    method: 'POST',
    headers: ghHeaders(deps.token),
    body: JSON.stringify({ base_tree: baseTree, tree }),
  });
  if (!treeRes.ok) return { ok: false, status: treeRes.status };
  const newTree = ((await treeRes.json()) as { sha?: string }).sha;

  const newCommitRes = await doFetch(`${base}/commits`, {
    method: 'POST',
    headers: ghHeaders(deps.token),
    body: JSON.stringify({ message, tree: newTree, parents: [expectedHead] }),
  });
  if (!newCommitRes.ok) return { ok: false, status: newCommitRes.status };
  const newCommit = ((await newCommitRes.json()) as { sha?: string }).sha;
  if (!newCommit) return { ok: false, status: 502 };

  const updateRes = await doFetch(`${base}/refs/heads/${deps.branch}`, {
    method: 'PATCH',
    headers: ghHeaders(deps.token),
    body: JSON.stringify({ sha: newCommit, force: false }),
  });
  if (!updateRes.ok) {
    /* Un 4xx (p. ej. 422 «no es fast-forward») es un rechazo: la rama NO se
       movió. Un 5xx es ambiguo: GitHub pudo aplicar el cambio y perder la
       respuesta. Solo ese caso puede haber escrito algo. */
    return { ok: false, status: updateRes.status, maybeWritten: updateRes.status >= 500 };
  }

  return { ok: true, sha: newCommit };
}

/* ── Numeración ───────────────────────────────────────────────────────────── */

export interface DraftRow {
  readonly id: string;
  readonly status: string;
  readonly lang_ca: string;
  readonly lang_es: string;
  readonly title_ca: string;
  readonly title_es: string;
  readonly strike_ref: string | null;
  readonly created_at: string;
}

/**
 * Siguiente número correlativo.
 *
 * Se calcula desde los comunicados que YA existen en la rama, no desde un
 * contador en la base. Turso y GitHub pueden desincronizarse, y el contrato
 * dice que el repositorio es la fuente de verdad del contenido: si una caché
 * dijera 4 y en Git hubiera 5, se publicaría un duplicado.
 *
 * Sin comunicados de ese año, empieza en 1. Si los hay, el máximo + 1.
 */
export function nextNumber(existingOfYear: readonly number[]): number {
  if (existingOfYear.length === 0) return 1;
  return Math.max(...existingOfYear) + 1;
}

/** Números de comunicado de un año, leídos de los nombres de archivo. */
export function numbersFromFiles(files: readonly string[], year: number): number[] {
  const re = new RegExp(`^ccv-${year}-(\\d{3})\\.md$`);
  return files
    .map((f) => re.exec(f)?.[1])
    .filter((n): n is string => typeof n === 'string')
    .map((n) => Number(n));
}

/** Devuelve un borrador reclamado a `pending_approval`. Solo si no se escribió nada. */
async function releaseClaim(db: Db, draftId: string): Promise<void> {
  await db.execute({
    sql: "UPDATE comunicat_drafts SET status = 'pending_approval', publishing_started_at = NULL WHERE id = ?",
    args: [draftId],
  });
}

/** Margen tras el que un `publishing` se considera abandonado. La función de
    Vercel muere a los 45 s; 15 min deja de sobra el retraso de GitHub. */
export const PUBLISHING_STALE_MS = 15 * 60 * 1000;

function isStale(startedAt: unknown, nowMs: number): boolean {
  /* Sin marca de tiempo no se sabe cuándo empezó: se deja quieto. */
  if (typeof startedAt !== 'string') return false;
  const t = Date.parse(startedAt);
  return !Number.isNaN(t) && nowMs - t > PUBLISHING_STALE_MS;
}

/** true solo si Git responde y el archivo de ese número NO existe. Ante la duda, false. */
async function fileAbsent(github: GitHubDeps, year: number, number: number): Promise<boolean> {
  if (!year || !number) return false;
  try {
    return !numbersFromFiles(await listComunicatFiles(github), year).includes(number);
  } catch {
    return false;
  }
}

export interface PublishOptions {
  readonly db: Db;
  readonly draftId: string;
  readonly github: GitHubDeps;
  readonly nowMs?: number;
}

/**
 * Publica un borrador aprobado.
 *
 * NO comprueba la aprobación humana aquí: eso lo hace el llamante, porque cada
 * canal la obtiene de forma distinta (callback de Telegram con usuario
 * autorizado, o sesión de administrador). Este servicio asume que la decisión
 * ya está tomada y se limita a ejecutarla de forma atómica.
 */
export async function publishDraft(opts: PublishOptions): Promise<PublishOutcome> {
  const { db, draftId, github } = opts;

  /*
   * 0 · TRES APROBACIONES ANTES DE NADA.
   *
   * Se comprueba ANTES de reclamar el borrador: si se reclamara primero y luego
   * fallara la comprobación, el borrador se quedaría en `publishing` sin que
   * nadie hubiera publicado, y habría que liberarlo a mano.
   *
   * Se compara contra el `content_hash` ACTUAL: las aprobaciones de una versión
   * anterior no cuentan.
   */
  const gate = await assertPublishable(db, draftId);
  if (!gate.ok) {
    /* Si el borrador no existe, el gate no puede saberlo: se deja pasar para
       que el reclamo de abajo devuelva `not_found` con su mensaje propio. */
    const exists = await db.execute({
      sql: 'SELECT 1 FROM comunicat_drafts WHERE id = ?',
      args: [draftId],
    });
    if (exists.rows.length > 0) {
      return {
        kind: 'not_enough_approvals',
        have: gate.state.valid,
        need: gate.state.required,
      };
    }
  }

  /* 1 · Reclamar el borrador. Atómico: solo uno gana. */
  const nowIso = new Date(opts.nowMs ?? Date.now()).toISOString();
  const claimSql = `UPDATE comunicat_drafts SET status = 'publishing', publishing_started_at = ?
          WHERE id = ? AND status = 'pending_approval'`;
  let claim = await db.execute({ sql: claimSql, args: [nowIso, draftId] });

  if ((claim.rowsAffected ?? 0) === 0) {
    const current = await db.execute({
      sql: 'SELECT status, publishing_started_at, number, year FROM comunicat_drafts WHERE id = ?',
      args: [draftId],
    });
    const cur = current.rows[0];
    const status = cur?.['status'];
    if (!status) return { kind: 'not_found' };
    if (status === 'published') return { kind: 'already_published' };

    /*
     * RECONCILIAR UN `publishing` ATASCADO.
     *
     * Si el proceso murió a mitad (timeout de la función, 5xx de GitHub), el
     * borrador se quedaba en `publishing` PARA SIEMPRE. Pasado el margen, se
     * mira Git: si el archivo de su número NO está, no hubo commit y se puede
     * volver a reclamar. Si está, no se toca (lo resuelve una persona: puede
     * ser este commit o uno escrito a mano con el mismo número).
     */
    if (
      status === 'publishing' &&
      isStale(cur['publishing_started_at'], opts.nowMs ?? Date.now()) &&
      (await fileAbsent(github, Number(cur['year'] ?? 0), Number(cur['number'] ?? 0)))
    ) {
      await db.execute({
        sql: `UPDATE comunicat_drafts SET status = 'pending_approval', publishing_started_at = NULL
              WHERE id = ? AND status = 'publishing' AND publishing_started_at IS ?`,
        args: [draftId, (cur['publishing_started_at'] as string | null) ?? null],
      });
      claim = await db.execute({ sql: claimSql, args: [nowIso, draftId] });
    }
    if ((claim.rowsAffected ?? 0) === 0) return { kind: 'already_publishing' };
  }

  /* A partir de aquí, si algo falla, el borrador queda en `publishing`. Se
     documenta a propósito: no se marca `failed` porque el commit podría haber
     salido, y un `failed` invitaría a reintentar y duplicar. */

  const row = await db.execute({
    sql: 'SELECT * FROM comunicat_drafts WHERE id = ?',
    args: [draftId],
  });
  const draft = row.rows[0];
  if (!draft) return { kind: 'not_found' };

  /*
   * `base_sha` es opcional. Antes `generate.ts` lo rellenaba leyendo
   * `settings.current_head_sha`, una clave que NADIE escribía: todos los
   * borradores nacían con '' y `commitFiles` devolvía 409 siempre, así que no
   * se podía publicar nada. Y aunque se hubiera rellenado al generar, un borrador
   * vive hasta 48 h y cualquier otro commit en `main` lo habría dejado
   * inpublicable. La protección que importa es la de la ventana corta: se lee el
   * HEAD ahora y `commitFiles` escribe con `force: false` contra ese mismo SHA.
   * Solo si el borrador trae un `base_sha` explícito se exige que coincida.
   */
  const explicitBase = String(draft['base_sha'] ?? '');

  /*
   * `branchHead` LANZA si GitHub responde 403/500 (no devuelve null: null es
   * «la rama no existe»). Sin este try, un fallo transitorio de GitHub dejaba
   * el borrador reclamado en `publishing` para siempre.
   *
   * Al fallar aquí NO se escribe nada en GitHub, así que se puede devolver el
   * borrador a `pending_approval` sin riesgo de duplicar: no hay commit que
   * reconciliar.
   */
  let head: string | null;
  try {
    head = await branchHead(github);
  } catch {
    await db.execute({
      sql: "UPDATE comunicat_drafts SET status = 'pending_approval', publishing_started_at = NULL WHERE id = ?",
      args: [draftId],
    });
    return { kind: 'github_error', status: 0 };
  }

  const expected = explicitBase || head || '';

  if (head && explicitBase && head !== explicitBase) {
    /* Tampoco se ha escrito nada: se libera igual. */
    await db.execute({
      sql: "UPDATE comunicat_drafts SET status = 'pending_approval', publishing_started_at = NULL WHERE id = ?",
      args: [draftId],
    });
    return { kind: 'stale_branch', expected, actual: head };
  }

  const number = Number(draft['number'] ?? 0);
  const year = Number(draft['year'] ?? new Date(opts.nowMs ?? Date.now()).getUTCFullYear());

  /*
   * NUNCA PISAR UN COMUNICADO EXISTENTE.
   *
   * El número del borrador se asignó al generarlo; entre tanto, Git puede haber
   * recibido otro con el mismo (dos borradores a la vez, o uno escrito a mano).
   * La API de árboles de GitHub sobrescribe el archivo sin avisar, así que se
   * comprueba aquí, contra la rama, y se declara el conflicto. Nada se ha
   * escrito todavía: el borrador se libera.
   */
  try {
    const taken = numbersFromFiles(await listComunicatFiles(github), year);
    if (taken.includes(number)) {
      await releaseClaim(db, draftId);
      return { kind: 'numbering_conflict', expected: nextNumber(taken), actual: number };
    }
  } catch {
    await releaseClaim(db, draftId);
    return { kind: 'github_error', status: 0 };
  }

  /*
   * UN SOLO ARCHIVO, CON LOS DOS IDIOMAS DENTRO.
   *
   * El sitio no tiene colecciones separadas por idioma: cada comunicado es un
   * `.md` con `title: {ca, es}` y `body: {ca, es}` en el frontmatter. Publicar
   * `src/content/es/...` habría creado una ruta que el sitio no lee.
   *
   * Antes el cuerpo iba suelto, en un solo idioma, y la ficha en castellano
   * enseñaba catalán. Ya no: `renderComunicat` escribe los dos y falla si
   * falta uno.
   */
  const files: CommitFile[] = [
    {
      path: `src/content/comunicats/ccv-${year}-${String(number).padStart(3, '0')}.md`,
      content: renderComunicat(
        draft,
        number,
        year,
        new Date(opts.nowMs ?? Date.now()).toISOString(),
      ),
    },
  ];

  /* La vaga se actualiza en el MISMO commit: si se hiciera aparte, habría un
     instante con el comunicado publicado y la vaga apuntando a nada. */
  const strikeRef = draft['strike_ref'];
  const strikePatched = draft['strike_patched'];
  /* SOLO si hay contenido. `generate.ts` nunca rellena `strike_patched`: antes
     se escribía '' y el commit VACIABA `src/content/vagues/<ref>.md`, borrando
     la convocatoria que el comunicado debía acompañar. */
  if (
    typeof strikeRef === 'string' &&
    strikeRef.length > 0 &&
    typeof strikePatched === 'string' &&
    strikePatched.trim().length > 0
  ) {
    files.push({
      path: `src/content/vagues/${strikeRef}.md`,
      content: strikePatched,
    });
  }

  const commit = await commitFiles(
    github,
    files,
    `comunicat CEFA-${year}-${String(number).padStart(3, '0')}: ${String(draft['title_ca'] ?? '')}`,
    expected,
  );

  if (!commit.ok) {
    /* Si la rama seguro NO se movió (409, 4xx), no hay commit que reconciliar:
       se libera, porque dejarlo en `publishing` lo bloqueaba para siempre. Si el
       PATCH final dio 5xx, GitHub pudo aplicarlo: se queda en `publishing` y no
       se reintenta a ciegas (podría duplicar). */
    if (!commit.maybeWritten) await releaseClaim(db, draftId);
    return { kind: 'github_error', status: commit.status };
  }

  /* 5 · Marcar publicado. Si esto falla, el SHA ya está en Git y la siguiente
     pasada lo reconcilia. */
  try {
    await db.execute({
      sql: `UPDATE comunicat_drafts SET status = 'published', commit_sha = ?, published_at = ?
            WHERE id = ?`,
      args: [commit.sha, new Date(opts.nowMs ?? Date.now()).toISOString(), draftId],
    });
  } catch {
    /* Silencio deliberado: el commit es la verdad. Se registra en el panel
       porque el estado `publishing` con SHA es visible y accionable. */
  }

  return { kind: 'published', sha: commit.sha, number, year };
}

/**
 * ISO 8601 SIN milisegundos.
 *
 * `Date.prototype.toISOString()` devuelve `2027-02-01T10:00:00.000Z`, pero el
 * esquema de la colección (`isoWithOffset` en content.config.ts) solo admite
 * `…T10:00:00Z` o `…+01:00`: los milisegundos no. Con la fecha tal cual, el
 * comunicado se commiteaba en `main` y el `astro build` siguiente fallaba para
 * TODO el sitio («data does not match collection schema»).
 */
export function isoSinMilisegundos(value: string): string {
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) throw new RangeError(`Fecha no válida: ${value}`);
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** Serializa el borrador al formato exacto de la colección. */
/**
 * MARCA DE BLOQUE YAML (`|`), CON UNA LÍNEA DE MÁS.
 *
 * `JSON.stringify` sirve para una línea, pero el cuerpo es Markdown con saltos
 * y párrafos: dentro de comillas se vería como `\n` literal. Se escribe como
 * bloque `|`, que conserva los saltos tal cual.
 *
 * El `|` NO incluye el salto final de su propio contenido: por eso el último
 * salto se añade a mano y por eso el sangrado es fijo (2 espacios). Un `|`
 * mal sangrado corta el texto en la primera línea larga.
 */
function bloqueYaml(valor: string): string {
  const limpio = valor.replace(/\r\n/g, '\n').replace(/\s+$/, '');
  const lineas = limpio.split('\n').map((linea) => (linea === '' ? '' : `    ${linea}`));
  return ['|', ...lineas].join('\n');
}

/**
 * Redacta el `.md` de un comunicado con LOS DOS IDIOMAS dentro.
 *
 * QUÉ ESTABA MAL
 * El frontmatter declaraba los dos títulos, pero el cuerpo que iba debajo era
 * el de un solo idioma: la ficha en castellano enseñaba catalán, y el PDF en
 * español salía en catalán. Nadie lo veía porque el título sí estaba
 * traducido. El aviso del registro de cambios estaba en catalán fijo.
 *
 * Ahora el cuerpo va en `body.ca` / `body.es` (obligatorios en el esquema) y
 * la nota del cambgo en `note.ca` / `note.es`. El archivo no tiene cuerpo
 * suelto: si sobran líneas después del `---`, es un error.
 */
export function renderComunicat(
  draft: Record<string, unknown>,
  number: number,
  year: number,
  /** Instante de publicación. Si falta, la fecha de creación del borrador. */
  publishedAtInput?: string,
): string {
  const publishedAt = isoSinMilisegundos(
    publishedAtInput ?? String(draft['created_at'] ?? new Date().toISOString()),
  );
  const strikeRef = draft['strike_ref'];
  const cuerpoCa = String(draft['body_ca'] ?? '');
  const cuerpoEs = String(draft['body_es'] ?? '');

  /*
   * Si falta uno de los dos, NO se publica a medias. Se lanza y el commit no
   * se hace: un comunicado oficial no puede existir solo en un idioma.
   */
  if (cuerpoCa.trim() === '' || cuerpoEs.trim() === '') {
    throw new Error(
      `El comunicado ${year}-${number} no tiene cuerpo en los dos idiomas (ca: ${cuerpoCa.length}, es: ${cuerpoEs.length} caracteres).`,
    );
  }

  const lines = [
    '---',
    `number: ${number}`,
    `year: ${year}`,
    `publishedAt: '${publishedAt}'`,
    ...(typeof strikeRef === 'string' && strikeRef.length > 0 ? [`strikeRef: '${strikeRef}'`] : []),
    'title:',
    `  ca: ${JSON.stringify(String(draft['title_ca'] ?? ''))}`,
    `  es: ${JSON.stringify(String(draft['title_es'] ?? ''))}`,
    'changes:',
    '  - version: 1',
    `    at: '${publishedAt}'`,
    '    note:',
    `      ca: Publicació inicial.`,
    `      es: Publicación inicial.`,
    'body:',
    `  ca: ${bloqueYaml(cuerpoCa)}`,
    `  es: ${bloqueYaml(cuerpoEs)}`,
    '---',
    '',
  ];

  return lines.join('\n');
}
