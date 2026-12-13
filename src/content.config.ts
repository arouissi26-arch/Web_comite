/**
 * content.config.ts — Content Collections con zod.
 *
 * POR QUÉ NO HAY DATOS SUELTOS EN TS
 * Los datos de huelgas y comunicados los mantienen estudiantes con ayuda de IA.
 * Un JSON libre no se valida, y un fallo tipográfico en una fecha se publica.
 * Aquí la validación corre EN EL BUILD: si una fecha no lleva desfase horario,
 * si una traducción falta o si la numeración tiene un hueco, `npm run build`
 * falla con un mensaje que dice exactamente qué corregir.
 */
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/** ISO 8601 CON desfase explícito. Sin desfase, el estado se calcula mal. */
const isoWithOffset = z
  .string()
  .refine((v) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(v), {
    message:
      'La fecha debe ser ISO 8601 CON desfase horario, p. ej. 2027-03-11T08:00:00+01:00. Sin desfase, Europe/Madrid no se puede aplicar y el estado sale mal.',
  });

/** Texto traducible: o está en los dos idiomas, o el build avisa. */
const bilingual = z.object({
  ca: z.string().min(1),
  es: z.string().min(1).optional(),
});

/*
 * BILINGÜE ESTRICTO: los dos idiomas, sin excusa.
 *
 * `bilingual` deja `es` opcional para los campos que aún se están traduciendo.
 * Pero el CUERPO de un comunicado no es un campo: es el documento. Si falta,
 * la página en castellano enseña catalán sin avisar, y eso ya pasó (se vio en
 * el PDF en español). Aquí no hay opción: o están los dos, o el build falla y
 * dice qué archivo arreglar.
 */
const bilingualStrict = z.object({
  ca: z.string().min(1),
  es: z.string().min(1),
});

const point = z.object({
  name: z.string().min(1),
  /** Coordenadas WGS84. */
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  address: z.string().optional(),
  accessible: z.boolean().default(false),
});

const vagues = defineCollection({
  /* `base` se resuelve desde la RAÍZ del proyecto, no desde este archivo. */
  loader: glob({ pattern: '*.md', base: 'src/content/vagues' }),
  schema: z.object({
    /** Identificador estable para anclas compartibles (#ref) en WhatsApp.
        NO se llama `id` ni `slug`: Astro reserva ambos (nombre de fichero y
        URL generada). Un nombre reservado en el frontmatter hace fallar el
        esquema con un error que no explica nada útil. */
    ref: z.string().regex(/^[a-z0-9-]+$/),
    startsAt: isoWithOffset,
    endsAt: isoWithOffset,
    convenedBy: z.string().min(1),
    verifiedAt: isoWithOffset,
    confirmed: z.boolean().default(true),
    cancelled: z.boolean().default(false),
    /** Una anulación sin fuente no se publica como anulación. */
    cancelledSource: z.url().optional(),
    /** Causas y objetivos, tal como los publica quien convoca. */
    causes: bilingual,
    points: z.array(point).default([]),
    /** Nº de comunicado asociado (sin ceros: 3 → CEFA-2027-003). */
    statStatement: z.number().int().positive().optional(),
    /** true = dato de muestra. El build de producción falla si queda alguno. */
    example: z.boolean().default(false),
  }),
});

const change = z.object({
  version: z.number().int().positive(),
  /** Fecha del cambio, con desfase. */
  at: isoWithOffset,
  /** Motivo del cambio, en los dos idiomas: es texto del documento. */
  note: bilingualStrict,
});

const comunicats = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/comunicats' }),
  schema: z.object({
    /** Número correlativo. El build falla si hay hueco o duplicado. */
    number: z.number().int().positive(),
    year: z.number().int().min(2020).max(2100),
    publishedAt: isoWithOffset,
    /** Convocatoria a la que se refiere el comunicado, si aplica.
        El sufijo `Ref` evita el patrón reservado `…Id` de Astro, que espera
        una referencia tipada y no una cadena. */
    strikeRef: z.string().optional(),
    title: bilingualStrict,
    /*
     * CUERPO DEL DOCUMENTO, EN LOS DOS IDIOMAS.
     *
     * Antes el cuerpo era el Markdown que quedaba tras el frontmatter: un solo
     * texto, sin idioma. La ficha en castellano enseñaba catalán y nadie se
     * enteraba porque el título sí estaba traducido. Con el cuerpo en el
     * frontmatter, el esquema puede exigir los dos.
     *
     * El cuerpo es Markdown (se renderiza igual que antes, con <Content />).
     */
    body: bilingualStrict,
    /** Registro de cambios. SIEMPRE visible: nunca se edita en silencio. */
    changes: z.array(change).min(1),
    example: z.boolean().default(false),
  }),
});

export const collections = { vagues, comunicats };
