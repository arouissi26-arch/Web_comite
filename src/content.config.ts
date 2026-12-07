/**
 * Colecciones de contenido con validación zod en build.
 *
 * Reglas que aquí se vuelven imposibles de romper:
 * - Una vaga siempre declara `convocant` y `estat`; si está confirmada,
 *   exige fecha y hora (no se puede publicar una vaga "a medias").
 * - Un comunicado JAMÁS se edita en silencio: `canvis` es obligatorio y
 *   no puede estar vacío.
 * - Todo dato de muestra lleva `example: true`; el build de producción
 *   falla si queda alguno (ver src/content/publish-check.ts y el hook de
 *   astro.config.mjs).
 */
import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { slugs, sections } from "./design/routes";

/** Idiomas del sitio. */
const lang = z.enum(["ca", "es"]);

/* ── Normalización de fechas ─────────────────────────────────────────
   YAML convierte los escalares de fecha a objetos Date. Aquí se aceptan
   Date o string y se guardan SIEMPRE como cadena ISO, para que el resto
   del código no tenga dos tipos de fecha. */

/** Fecha-hora con offset (instante exacto). */
const isoDateTime = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString() : v),
  z.string().datetime({ offset: true }),
);

/** Fecha sin hora (AAAA-MM-DD). */
const isoDate = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Formato AAAA-MM-DD"),
);

/**
 * Texto localizado. El catalán es obligatorio; el castellano es opcional
 * por campo para poder publicar una urgencia en catalán sin retrasar el
 * aviso. Si falta, la interfaz avisa en vez de omitirlo en silencio
 * (ver `<LocalizedNotice>` y fallbackText()).
 */
const localized = z.object({
  ca: z.string().min(1),
  es: z.string().min(1).optional(),
});

import { strikeStates } from "./design/strike-state";

/** Punto de concentración. */
const point = z.object({
  name: localized,
  /** Dirección o referencia legible (no se inventa: pendiente si falta). */
  address: localized.optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  note: localized.optional(),
});

const vagues = defineCollection({
  loader: glob({ pattern: "**/*.yaml", base: "./src/content/vagues" }),
  schema: z
    .object({
      /** Identificador del ancla compartible (#id) y del enlace. */
      id: z.string().regex(/^[a-z0-9-]+$/),
      title: localized,
      /** Quién convoca. Verbatim del contexto: normalmente el Sindicat. */
      convocant: z.string().min(1),
      /** Organizaciones convocantes adicionales, si las hay. */
      convocantsAddicionals: z.array(z.string()).default([]),
      state: z.enum(strikeStates),
      /** Fecha de inicio de la huelga, ISO 8601 con offset de Madrid. */
      startsAt: isoDateTime,
      endsAt: isoDateTime.optional(),
      /** Causas y objetivos, tal como los comunica la entidad convocante. */
      causes: z.array(localized).default([]),
      points: z.array(point).default([]),
      /** Comunicado asociado (número). */
      releaseNumber: z.number().int().positive().optional(),
      /** Requisitos del centro: NO están en el contexto ⇒ pendiente. */
      centreRequirements: z
        .object({
          status: z.enum(["pending", "published"]),
          text: localized.optional(),
        })
        .default({ status: "pending" }),
      /** true = dato de muestra, nunca producción. */
      example: z.boolean().default(false),
      updatedAt: isoDateTime,
    })
    .superRefine((v, ctx) => {
      if (v.state !== "pendent" && v.state !== "cancelada" && !v.startsAt) {
        ctx.addIssue({
          code: "custom",
          message: "Una vaga confirmada necesita startsAt.",
          path: ["startsAt"],
        });
      }
      if (v.endsAt && new Date(v.endsAt) <= new Date(v.startsAt)) {
        ctx.addIssue({
          code: "custom",
          message: "endsAt debe ser posterior a startsAt.",
          path: ["endsAt"],
        });
      }
    }),
});

const canvi = z.object({
  /** Fecha del cambio, ISO 8601 (solo fecha). */
  date: isoDate,
  /** Qué cambió, en los dos idiomas. */
  note: localized,
});

const comunicats = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/comunicats" }),
  schema: z.object({
    /** Número correlativo. La validación de huecos está en content-check. */
    number: z.number().int().positive(),
    /** Año natural de la serie. */
    year: z.number().int().min(2024),
    title: localized,
    publishedAt: isoDate,
    updatedAt: isoDate.optional(),
    /** Resumen para listados y meta description. */
    summary: localized,
    /** Vaga asociada (id), si la hay. */
    strikeId: z.string().optional(),
    /** Registro de cambios. NUNCA vacío: un comunicado se publica con su
     *  primer cambio (la publicación misma). */
    canvis: z.array(canvi).min(1, "Un comunicat sempre té registre de canvis"),
    example: z.boolean().default(false),
    /** Redactado por la comisión; firmado como comisión, no como persona. */
    signedBy: z.string().default("Comissió de Comunicació de Vagues"),
  }),
});

export const collections = { vagues, comunicats };

/** Utilidad exportada para el chequeo de numeración en build. */
export const routeSections = sections;
export const routeSlugs = slugs;
export { lang, localized };
