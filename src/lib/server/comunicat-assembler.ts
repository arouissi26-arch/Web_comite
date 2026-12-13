/**
 * src/lib/server/comunicat-assembler.ts — plantilla determinista CA/ES.
 *
 * POR QUÉ EXISTE
 * Un comunicado oficial no es un texto generado: es un documento con
 * estructura fija, numeración correlativa y un registro de cambios. La IA solo
 * aporta los datos variables (fechas, causas, convocante). Todo lo demás lo
 * inyecta este archivo, que es código puro y auditable:
 *
 *   · El número correlativo se calcula desde el contenido real de Git.
 *   · El bloque de requisitos del centro es INMUTABLE y viene del repositorio,
 *     no del modelo.
 *   · El registro de cambios se abre con la entrada de publicación.
 *
 * Si algo no tiene evidencia, se escribe «no consta». NUNCA se rellena un
 * hueco con una suposición.
 */
import type { Extraction } from './schemas';

/* ── Requisitos del centro ───────────────────────────────────────────────── */

export interface CenterRequirements {
  /** De dónde sale el texto (documento oficial del centro). */
  readonly sourceUrl: string;
  readonly sourceTitle: string;
  readonly ca: readonly string[];
  readonly es: readonly string[];
}

export class MissingRequirementsError extends Error {
  override readonly name = 'MissingRequirementsError';
}

/**
 * BLOQUEANTE DOCUMENTADO.
 *
 * Se revisó la web oficial del centro (FEDAC Amílcar, https://amilcar.fedac.cat/)
 * y su apartado de Documentación, incluida la propuesta de NOF («Normes
 * d'Organització i Funcionament»). Allí están la convivencia, la evaluación y
 * los derechos y deberes del alumnado, pero NO hay ningún procedimiento
 * publicado sobre cómo ejercer el derecho de huelga ni sobre justificación de
 * ausencias por ese motivo.
 *
 * La comisión sí ha dado criterio propio, y con él se rellena el bloque. Pero
 * el criterio de la comisión NO es normativa publicada: por eso el primer punto
 * de cada idioma lo dice expresamente, y el comunicado no lo presenta como
 * fuente oficial. Si algún día el centro publica el texto, se sustituye este
 * bloque y se retira esa advertencia.
 */
export const CENTER_REQUIREMENTS: CenterRequirements = {
  sourceUrl: 'https://amilcar.fedac.cat/documentacio/',
  sourceTitle: 'FEDAC Amílcar — Documentació (NOF i normativa del centre)',

  /*
   * PROCEDENCIA DE CADA PUNTO.
   *
   * El NOF del centre (Normes d'Organització i Funcionament) es va revisar i
   * NO conté cap procediment específic sobre l'exercici del dret de vaga: allí
   * hi ha convivència, avaluació i drets i deures de l'alumnat, però no aquest
   * procediment.
   *
   * Els punts que hi ha a continuació els va donar la COMISSIÓ (el comitè del
   * centre) com a criteri propi. Per tant:
   *
   *   · El «com s'ha de fer» i el «a qui afecta» són el procediment NORMAL del
   *     centre aplicat a l'absència per vaga. És criteri de la comissió.
   *   · El preavís de 48 hores NO s'afirma com a obligació legal: és el
   *     criteri de la comissió i així s'ha de llegir.
   *   · El termini de justificació per part de les famílies surt del règim
   *     general de justificació de faltes del centre, no d'aquest cas concret.
   *
   * QUÈ FALTA PER PODER-LO CITAR COM A NORMATIVA
   * Que el centre lliuri per escrit el text aprovat (el punt exacte del NOF o
   * un acord del consell escolar). Mentre no hi sigui, el comunicat ha de dir
   * que és criteri del centre, no normativa publicada.
   */
  ca: [
    "Aquest bloc recull el criteri del centre, acordat per la comissió. No consta com a procediment publicat a les Normes d'Organització i Funcionament (NOF).",
    "Qui pot fer vaga: l'alumnat de 3r d'ESO, 4t d'ESO, 1r de batxillerat i 2n de batxillerat. L'alumnat de 1r i 2n d'ESO no hi pot participar.",
    "Amb caràcter general, el centre ha de rebre un avís amb 48 hores d'antelació. Aquest preavís és el criteri de la comissió per poder organitzar el centre; no es presenta com una obligació legal.",
    "Les famílies han d'avisar quan l'alumne no vingui a classe, perquè la falta quedi justificada. Sense aquest avís, la falta no queda justificada.",
    "Fora d'aquest cas, s'aplica el procediment habitual del centre per a qualsevol altra absència.",
  ],
  es: [
    'Este bloque recoge el criterio del centro, acordado por la comisión. No consta como procedimiento publicado en las Normas de Organización y Funcionamiento (NOF).',
    'Quién puede hacer huelga: el alumnado de 3º de ESO, 4º de ESO, 1º de bachillerato y 2º de bachillerato. El alumnado de 1º y 2º de ESO no puede participar.',
    'Con carácter general, el centro debe recibir un aviso con 48 horas de antelación. Este preaviso es el criterio de la comisión para poder organizar el centro; no se presenta como una obligación legal.',
    'Las familias deben avisar cuando el alumno no venga a clase, para que la falta quede justificada. Sin ese aviso, la falta no queda justificada.',
    'Fuera de este caso, se aplica el procedimiento habitual del centro para cualquier otra ausencia.',
  ],
};

/** True cuando el bloque está pendiente de fuente oficial (hoy lo está). */
export function requirementsBlocked(req: CenterRequirements = CENTER_REQUIREMENTS): boolean {
  return req.ca.length === 0 || req.es.length === 0;
}

/** Copia congelada del bloque oficial: nadie lo muta por accidente. */
export function frozenRequirements(
  req: CenterRequirements = CENTER_REQUIREMENTS,
): CenterRequirements {
  return Object.freeze({
    ...req,
    ca: Object.freeze([...req.ca]) as readonly string[],
    es: Object.freeze([...req.es]) as readonly string[],
  });
}

/* ── Numeración ──────────────────────────────────────────────────────────── */

export interface ExistingComunicat {
  readonly number: number;
  readonly year: number;
}

/**
 * Siguiente número correlativo.
 *
 * Sin huecos y sin reutilizar: si existe cualquier comunicado de este año, el
 * siguiente es el máximo + 1. La validación definitiva se repite contra Git
 * justo antes de publicar, porque entre el borrador y la aprobación puede
 * haberse publicado otro.
 */
export function nextNumber(existing: readonly ExistingComunicat[], year: number): number {
  const thisYear = existing.filter((c) => c.year === year).map((c) => c.number);
  return thisYear.length === 0 ? 1 : Math.max(...thisYear) + 1;
}

/** `3` → `CEFA-2027-003`. Cero relleno a tres dígitos. */
export function formatNumber(year: number, number: number): string {
  if (!Number.isInteger(number) || number < 1) throw new RangeError('Número inválido.');
  return `CEFA-${year}-${String(number).padStart(3, '0')}`;
}

/* ── Texto de campo con evidencia o «no consta» ──────────────────────────── */

const NO_CONSTA = {
  ca: 'No consta a la font original.',
  es: 'No consta en la fuente original.',
} as const;

function valueOr(values: ReadonlyArray<{ value: string } | null>, lang: 'ca' | 'es'): string {
  const items = values.filter(
    (v): v is { value: string } => v !== null && v.value.trim().length > 0,
  );
  if (items.length === 0) return NO_CONSTA[lang];
  return items.map((i) => `- ${i.value.trim()}`).join('\n');
}

/* ── Entrada del ensamblador ─────────────────────────────────────────────── */

export interface AssembleInput {
  readonly extraction: Extraction;
  readonly year: number;
  readonly number: number;
  readonly publishedAt: string;
  readonly requirements?: CenterRequirements;
  /** Versión del registro de cambios (1 en la publicación inicial). */
  readonly version?: number;
  /** Nota del registro de cambios. Si falta, se usa la genérica. */
  readonly changeNote?: { ca: string; es: string };
}

export interface AssembledComunicat {
  readonly frontmatter: Record<string, unknown>;
  readonly markdownCa: string;
  readonly markdownEs: string;
  readonly displayNumber: string;
}

/**
 * Monta el comunicado completo en CA y ES.
 *
 * LANZA si el bloque de requisitos está vacío: es preferible un error visible
 * a publicar un comunicado sin la información legal del centro.
 */
export function assembleComunicat(input: AssembleInput): AssembledComunicat {
  const req = frozenRequirements(input.requirements ?? CENTER_REQUIREMENTS);
  if (requirementsBlocked(req)) {
    throw new MissingRequirementsError(
      'El bloque de requisitos del centro está vacío. No se puede generar el comunicado ' +
        'sin el procedimiento oficial (ver ARCHITECTURE.md § 17, BLOQUEANTE-1).',
    );
  }

  const { extraction: e } = input;
  const displayNumber = formatNumber(input.year, input.number);

  const head = (lang: 'ca' | 'es'): string => {
    const t = lang === 'ca' ? TEXT.ca : TEXT.es;
    return [
      `**${t.convoca}:** ${e.convenedBy?.value ?? NO_CONSTA[lang]}`,
      `**${t.data}:** ${e.convenedAt?.value ?? NO_CONSTA[lang]}`,
      `**${t.dies}:** ${
        e.strikeDates.length > 0
          ? e.strikeDates
              .map((d) => d?.value ?? '')
              .filter(Boolean)
              .join(', ')
          : NO_CONSTA[lang]
      }`,
      `**${t.tipus}:** ${e.strikeType?.value ?? NO_CONSTA[lang]}`,
      `**${t.ambit}:** ${e.scope?.value ?? NO_CONSTA[lang]}`,
    ].join('\n');
  };

  const sections = (lang: 'ca' | 'es'): string => {
    const t = lang === 'ca' ? TEXT.ca : TEXT.es;
    const requirements = lang === 'ca' ? req.ca : req.es;
    return [
      `## ${t.causes}\n\n${valueOr(e.causes, lang)}`,
      `## ${t.objectius}\n\n${valueOr(e.objectives, lang)}`,
      `## ${t.reivindicacions}\n\n${valueOr(e.demands, lang)}`,
      `## ${t.mobilitzacions}\n\n${
        e.mobilizations.length > 0
          ? e.mobilizations
              .map((m) =>
                [
                  m.name?.value ? `- **${m.name.value}**` : null,
                  m.date?.value ? `  ${t.data}: ${m.date.value}` : null,
                  m.time ? `  ${t.hora}: ${m.time}` : null,
                  m.address?.value ? `  ${t.adreca}: ${m.address.value}` : null,
                ]
                  .filter(Boolean)
                  .join('\n'),
              )
              .join('\n')
          : NO_CONSTA[lang]
      }`,
      `## ${t.requisits}\n\n${requirements.map((r) => `- ${r}`).join('\n')}`,
      `## ${t.font}\n\n[${e.source.title}](${e.source.url})`,
    ].join('\n\n');
  };

  const markdownCa = `${head('ca')}\n\n${sections('ca')}`;
  const markdownEs = `${head('es')}\n\n${sections('es')}`;

  const version = input.version ?? 1;
  const changeNote = input.changeNote ?? {
    ca: 'Publicació inicial.',
    es: 'Publicación inicial.',
  };

  const frontmatter: Record<string, unknown> = {
    number: input.number,
    year: input.year,
    publishedAt: input.publishedAt,
    title: {
      ca: `Comunicat ${input.number} · ${e.strikeDates[0]?.value ?? ''}`.trim(),
      es: `Comunicado ${input.number} · ${e.strikeDates[0]?.value ?? ''}`.trim(),
    },
    /*
     * LOS DOS IDIOMAS, TAMBIÉN AQUÍ.
     *
     * Antes se guardaba `changeNote.ca` y un único Markdown de cuerpo: la
     * ficha en castellano enseñaba catalán. El esquema ya no lo acepta, así
     * que el generador escribe las dos versiones.
     */
    changes: [{ version, at: input.publishedAt, note: changeNote }],
    body: { ca: markdownCa, es: markdownEs },
    example: true,
  };

  return { frontmatter, markdownCa, markdownEs, displayNumber };
}

/* ── Textos de la plantilla ──────────────────────────────────────────────── */

const TEXT = {
  ca: {
    convoca: 'Convoca',
    data: 'Data de convocatòria',
    dies: 'Dies de vaga',
    tipus: 'Tipus de vaga',
    ambit: 'Àmbit',
    causes: 'Causes',
    objectius: 'Objectius',
    reivindicacions: 'Reivindicacions',
    mobilitzacions: 'Mobilitzacions',
    requisits: 'Requisits i procediment del centre',
    font: 'Font',
    hora: 'Hora',
    adreca: 'Adreça',
  },
  es: {
    convoca: 'Convoca',
    data: 'Fecha de convocatoria',
    dies: 'Días de huelga',
    tipus: 'Tipo de huelga',
    ambit: 'Ámbito',
    causes: 'Causas',
    objectius: 'Objetivos',
    reivindicacions: 'Reivindicaciones',
    mobilitzacions: 'Movilizaciones',
    requisits: 'Requisitos y procedimiento del centro',
    font: 'Fuente',
    hora: 'Hora',
    adreca: 'Dirección',
  },
} as const;
