/**
 * lib/server/content-guard.ts — validaciones que NO puede hacer zod.
 *
 * zod valida la forma de UN documento. Estas reglas necesitan ver el conjunto:
 *  · La numeración de comunicados es correlativa (sin huecos ni duplicados).
 *  · No se puede publicar un dato de ejemplo en producción sin querer.
 *  · Un comunicado no puede ser más antiguo que su propia versión 1.
 *
 * Corre en el build (y en CI). Si algo falla, el build NO publica: es preferible
 * un despliegue roto a una web que afirma una fecha equivocada.
 */
/**
 * TIPOS PROPIOS, NO `CollectionEntry`.
 *
 * Este archivo también se ejecuta fuera del bundle de Astro (integración del
 * build). Importar `astro:content` enlazaría el virtual module y Node fallaría
 * al resolver el esquema `astro:`. Los guardias sólo necesitan estos campos, así
 * que se declaran aquí: el schema de zod sigue siendo la única fuente de
 * verdad del formato, y cualquier entrada real encaja por estructura.
 */
export interface GuardComunicat {
  readonly id: string;
  readonly data: {
    readonly year: number;
    readonly number: number;
    readonly publishedAt: string;
    readonly example: boolean;
    readonly changes: readonly { readonly version: number; readonly at: string }[];
  };
}

export interface GuardVaga {
  readonly id: string;
  readonly data: { readonly example: boolean };
}

export interface GuardOptions {
  /** true en `astro build`, false en `astro dev`. */
  readonly isProduction: boolean;
  /** Permite el build de producción con datos de ejemplo (sólo para demos). */
  readonly allowExamples?: boolean;
}

export interface Problem {
  readonly file: string;
  readonly message: string;
}

/** Numeración correlativa por año: 1, 2, 3… sin huecos ni duplicados. */
export function checkNumbering(entries: GuardComunicat[]): Problem[] {
  const problems: Problem[] = [];
  const byYear = new Map<number, { n: number; id: string }[]>();

  for (const e of entries) {
    const list = byYear.get(e.data.year) ?? [];
    list.push({ n: e.data.number, id: e.id });
    byYear.set(e.data.year, list);
  }

  for (const [year, list] of byYear) {
    const seen = new Map<number, string>();
    for (const { n, id } of list) {
      const prev = seen.get(n);
      if (prev) {
        problems.push({
          file: id,
          message: `Número ${n} duplicado en el año ${year}: también lo usa «${prev}».`,
        });
      }
      seen.set(n, id);
    }
    const numbers = [...seen.keys()].sort((a, b) => a - b);
    const max = numbers.at(-1) ?? 0;
    for (let n = 1; n <= max; n++) {
      if (!seen.has(n)) {
        problems.push({
          file: `año ${year}`,
          message: `Falta el comunicado número ${n} (la numeración es correlativa: hay del ${numbers.join(', ')}).`,
        });
      }
    }
  }
  return problems;
}

/** Un comunicado no puede publicarse antes de su primera versión. */
export function checkChangeLog(entries: GuardComunicat[]): Problem[] {
  const problems: Problem[] = [];
  for (const e of entries) {
    const versions = e.data.changes.map((c) => c.version).sort((a, b) => a - b);
    const first = versions[0];
    if (first !== 1) {
      problems.push({
        file: e.id,
        message: `El registro de cambios debe empezar en la versión 1 (empieza en ${first ?? 'ninguna'}).`,
      });
    }
    for (let i = 1; i < versions.length; i++) {
      if (versions[i] !== versions[i - 1]! + 1) {
        problems.push({
          file: e.id,
          message: `Salto en las versiones del registro de cambios: ${versions[i - 1]} → ${versions[i]}.`,
        });
      }
    }
    const published = Date.parse(e.data.publishedAt);
    const v1 = e.data.changes.find((c) => c.version === 1);
    if (v1 && Date.parse(v1.at) < published) {
      problems.push({
        file: e.id,
        message: 'La versión 1 del registro es anterior a la fecha de publicación.',
      });
    }
  }
  return problems;
}

/** Datos de ejemplo en producción: falla salvo permiso explícito. */
export function checkExamples(
  entries: readonly { id: string; data: { example: boolean } }[],
  { isProduction, allowExamples = false }: GuardOptions,
): Problem[] {
  if (!isProduction || allowExamples) return [];
  return entries
    .filter((e) => e.data.example)
    .map((e) => ({
      file: e.id,
      message:
        'Dato de ejemplo en un build de producción. Bórralo o marca ALLOW_EXAMPLES=1 si es una demo deliberada.',
    }));
}

/** Ejecuta todos los guardias y lanza un error legible si hay problemas. */
export function assertContentIntegrity(
  comunicats: GuardComunicat[],
  vagues: GuardVaga[],
  options: GuardOptions,
): void {
  const problems = [
    ...checkNumbering(comunicats),
    ...checkChangeLog(comunicats),
    ...checkExamples(comunicats, options),
    ...checkExamples(vagues, options),
  ];
  if (problems.length === 0) return;
  const lines = problems.map((p) => `  · ${p.file}: ${p.message}`).join('\n');
  throw new Error(
    `\n[content-guard] El contenido no cumple el contrato de publicación:\n${lines}\n`,
  );
}
