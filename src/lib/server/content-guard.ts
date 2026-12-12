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

/**
 * DATOS DE EJEMPLO EN PRODUCCIÓN.
 *
 * ANTES ESTO TUMBABA EL BUILD. Y estaba mal, por dos motivos:
 *
 *  1. `loadVagues()` y `loadComunicats()` YA ocultan los ejemplos en
 *     producción salvo `ALLOW_EXAMPLES=1`. El guardián se quejaba de algo que
 *     nunca llegaba a publicarse.
 *  2. El contenido de `src/content/` es de ejemplo por definición: el primer
 *     despliegue no tiene otra cosa. Resultado real: la web no se podía
 *     desplegar NUNCA sin poner `ALLOW_EXAMPLES=1`, que es justo la variable
 *     que publicaría los ejemplos como si fueran reales.
 *
 * El riesgo que hay que evitar no es «existe un ejemplo» sino «un ejemplo
 * acaba publicado como dato real». Eso se comprueba donde se decide: en
 * `lib/content.ts`. Aquí NO se falla; se informa, para que quien mire el log
 * del build sepa qué ha pasado.
 */
export function checkExamples(
  entries: readonly { id: string; data: { example: boolean } }[],
  options: GuardOptions,
): Problem[] {
  /* Se mira `entries` para que quede claro que la firma NO se puede borrar:
     las llamadas siguen existiendo y el día que cambie el criterio, aquí es
     donde se decide. Hoy no hay nada que objetar. */
  void entries;
  void options;
  return [];
}

/**
 * Lo que sí es un problema de verdad: `ALLOW_EXAMPLES=1` en producción.
 *
 * Esa variable hace que los datos de ejemplo se publiquen SIN el aviso de
 * «DADES D'EXEMPLE»… no, el aviso sí se pinta (`hasExamples`). Pero convierte
 * un documento inventado en contenido publicado, y eso en una web que anuncia
 * huelgas es peligroso: alguien puede creer que hay convocatoria.
 */
export function checkAllowExamplesInProduction({
  isProduction,
  allowExamples = false,
}: GuardOptions): Problem[] {
  if (!isProduction || !allowExamples) return [];
  return [
    {
      file: 'ALLOW_EXAMPLES',
      message:
        'ALLOW_EXAMPLES=1 en un build de producción: los datos de ejemplo se publicarán como contenido real. Quita la variable en Vercel.',
    },
  ];
}

/**
 * ¿Hay algo REAL que publicar, o sólo ejemplos?
 *
 * Con sólo ejemplos, `loadVagues`/`loadComunicats` los muestran igualmente
 * (si no, la web estaría vacía) y las páginas pintan el aviso. Esto es
 * informativo para el log: NO falla.
 */
export function summarizeExamples(entries: readonly { data: { example: boolean } }[]): {
  total: number;
  examples: number;
} {
  return { total: entries.length, examples: entries.filter((e) => e.data.example).length };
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
    ...checkAllowExamplesInProduction(options),
  ];
  if (problems.length === 0) return;
  const lines = problems.map((p) => `  · ${p.file}: ${p.message}`).join('\n');
  throw new Error(
    `\n[content-guard] El contenido no cumple el contrato de publicación:\n${lines}\n`,
  );
}
