/**
 * Colecciones de contenido (Astro Content Layer + zod).
 *
 * DOS colecciones:
 *   vagues     — cada convocatoria: cuándo, quién convoca, por qué, dónde.
 *   comunicats — cada comunicado: numerado, con registro de cambios.
 *
 * El esquema es la garantía legal del proyecto: si un comunicado no tiene
 * fuente, fecha de verificación o registro de cambios, no compila.
 *
 * Todas las entradas llevan `example: boolean`. El contenido de ejemplo se
 * marca en pantalla y el build de producción avisa (o falla) si queda alguno.
 */
import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

/** Estados internos de una convocatoria (fuente del cartel del hero). */
export const VAGA_STATUS = ["convocada", "en-curs", "finalitzada", "cancelada", "pendent"] as const;

const isoDateTime = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), "fecha ISO 8601 no válida");

const vagues = defineCollection({
  /* `generateId` = nombre de fichero (sin extensión): las cuatro entradas de
     idioma de una misma vaga no colisionan. El slug público vive en `data.slug`. */
  loader: glob({
    pattern: "**/*.md",
    base: "./src/content/vagues",
    generateId: ({ entry }) => entry.replace(/\.md$/, ""),
  }),
  schema: z
    .object({
      /** Identificador estable y corto: es el ancla compartible (#slug). */
      slug: z.string().regex(/^[a-z0-9-]+$/, "slug en minúsculas, números y guiones"),
      title: z.string().min(8).max(120),
      status: z.enum(VAGA_STATUS),
      /** Inicio y fin con zona horaria explícita (Europe/Madrid). */
      startsAt: isoDateTime,
      endsAt: isoDateTime.optional(),
      /** Última verificación humana de la información. */
      verifiedAt: isoDateTime,
      /** Quién convoca. La comisión no convoca: enlaza. */
      organiser: z.string().min(3),
      /** Resumen de las causas, tal como las comunica el convocante. */
      causes: z.string().min(20),
      /** Punto de concentración: referencia al id de un punto del mapa. */
      pointId: z.string().optional(),
      /** Comunicado asociado (número correlativo), si existe. */
      releaseNumber: z.number().int().positive().optional(),
      /** Fuente verificable de la información (URL o nombre del documento). */
      source: z.string().min(3),
      /** Fecha del último cambio de estado. */
      updatedAt: isoDateTime,
      /** Traducciones: si falta `es`, la página lo avisa (no se omite). */
      lang: z.enum(["ca", "es"]),
      translationOf: z.string().optional(),
      example: z.boolean().default(false),
    })
    .strict(),
});

const comunicats = defineCollection({
  loader: glob({
    pattern: "**/*.md",
    base: "./src/content/comunicats",
    generateId: ({ entry }) => entry.replace(/\.md$/, ""),
  }),
  schema: z
    .object({
      /**
       * Número oficial correlativo. Se valida en `scripts/check-content.mjs`
       * y en build (no se puede expresar «sin huecos» con zod por entrada).
       */
      number: z.number().int().positive(),
      year: z.number().int().min(2020).max(2100),
      title: z.string().min(8).max(140),
      /** Fecha de publicación del comunicado. */
      publishedAt: isoDateTime,
      /** Firma: la comisión, no una persona. */
      signedBy: z.string().min(3),
      /** Registro de cambios. Obligatorio: puede estar vacío, pero existir. */
      changes: z
        .array(
          z
            .object({
              version: z.number().int().positive(),
              at: isoDateTime,
              /** Qué cambió y por qué. Nunca «corrección menor». */
              note: z.string().min(10).max(280),
            })
            .strict(),
        )
        .default([]),
      /** PDF opcional ya generado. Si falta, se ofrece imprimir. */
      pdf: z.string().optional(),
      lang: z.enum(["ca", "es"]),
      /** Clave común entre la versión catalana y la castellana. */
      group: z.string(),
      example: z.boolean().default(false),
    })
    .strict(),
});

export const collections = { vagues, comunicats };
