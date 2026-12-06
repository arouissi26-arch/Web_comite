/*
 * MODELO DE CONTENIDO (sección 5.0) — definido ANTES que los componentes.
 * Colecciones tipadas con Astro Content Collections + zod.
 *
 * Regla Zero (1.2): toda entrada MD lleva en frontmatter
 *   status: published | example | pending
 *   source: client | generated
 * y lo que sea de muestra se prefija además con [EXEMPLE] / [EJEMPLO]
 * en el propio título visible.
 *
 * Cómo añadir una entrada (resumen; guía completa en MANTENIMENT.md, Fase 7):
 *  1. Copia un archivo de ejemplo de la colección en src/content/<coleccion>/.
 *  2. Cambia slug, fechas y textos; si el dato no está verificado,
 *     deja status: pending (o example si es de muestra) y no lo publiques
 *     como real.
 *  3. El build valida el esquema: si falta un campo obligatorio, falla.
 *
 * Nota: el `slug` debe ser único por idioma (p. ej. "...-ca" / "...-es"):
 * Astro usa el slug como id de la colección y dos entradas con el mismo
 * slug en idiomas distintos colisionarían.
 */
import { defineCollection } from "astro:content";
import { z } from "zod";
import { glob } from "astro/loaders";

const publicationStatus = z.enum(["published", "example", "pending"]);
const origin = z.enum(["client", "generated"]);
const idioma = z.enum(["ca", "es", "en"]);
const officialUrl = z.url().refine((value) => {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}, "La fuente oficial debe usar HTTPS.");

/** ISO 8601 con offset de zona (p. ej. 2026-03-15T09:00:00+01:00). */
const isRealDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const isoDateTime = z.string().regex(
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)$/,
  "Debe ser ISO 8601 con zona horaria explícita (Europe/Madrid).",
).refine((value) => isRealDate(value.slice(0, 10)) && Number.isFinite(Date.parse(value)), "Fecha y hora inválidas.");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Debe ser YYYY-MM-DD.").refine(isRealDate, "Fecha inválida.");

/**
 * vagues: una huelga convocada (o ejemplo/pendiente).
 * `convocant` SOLO si está verificado; si no, texto genérico atribuido
 * en `motius`. `fontOficialUrl` queda pendiente hasta tener fuente oficial.
 */
const vagues = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/vagues" }),
  schema: z.object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Usa minúsculas, números y guiones."),
    idioma,
    titol: z.string().min(1),
    // PENDENT: convocante concreto y fuente oficial (P7). Vacío = no verificado.
    convocant: z.string().optional(),
    dataInici: isoDateTime.optional(),
    dataFi: isoDateTime.optional(),
    estat: z.enum(["convocada", "confirmada", "cancel·lada", "finalitzada"]),
    // Motivos SIEMPRE atribuidos a la convocante, nunca posición propia (2.5).
    motius: z.string().min(1),
    comunicatRef: z.string().optional(),
    puntsRefs: z.array(z.string()).default([]),
    // PENDENT: URL de la fuente oficial de la convocatoria.
    fontOficialUrl: officialUrl.optional(),
    verificatEl: isoDate.optional(),
    urgent: z.boolean().default(false),
    status: publicationStatus,
    source: origin,
  }).superRefine((entry, ctx) => {
    if (entry.status === "published" && (entry.source !== "client" || !entry.dataInici || !entry.verificatEl || !entry.fontOficialUrl)) ctx.addIssue({ code: "custom", message: "Una convocatoria publicada necesita fecha, fuente oficial y verificación." });
    if (entry.dataInici && entry.dataFi && Date.parse(entry.dataFi) < Date.parse(entry.dataInici)) ctx.addIssue({ code: "custom", message: "La fecha de finalización precede al inicio.", path: ["dataFi"] });
  }),
});

/**
 * comunicats: comunicados numerados estilo boletín oficial.
 * Nunca se editan en silencio: `canvis` es el registro visible de
 * correcciones (2.6). Nunca se borra uno publicado: pasa a
 * cancel·lat/desactualitzat con nota en `canvis`.
 */
const comunicats = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/comunicats" }),
  schema: z.object({
    numero: z.string().regex(/^\d{2}\/\d{4}$/, "Formato NN/AAAA, p. ej. 03/2026."),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Usa minúsculas, números y guiones."),
    idioma,
    dataPublicacio: isoDate,
    darreraActualitzacio: isoDate,
    resum: z.string().min(1),
    vagaRef: z.string().optional(),
    canvis: z
      .array(
        z.object({
          data: isoDate,
          descripcio: z.string().min(1),
        }),
      )
      .default([]),
    estat: z.enum(["actiu", "cancel·lat", "desactualitzat"]).default("actiu"),
    status: publicationStatus,
    source: origin,
  }).superRefine((entry, ctx) => {
    if (entry.status === "published" && entry.source !== "client") ctx.addIssue({ code: "custom", message: "Un comunicado publicado necesita fuente client.", path: ["source"] });
    if (entry.darreraActualitzacio < entry.dataPublicacio) ctx.addIssue({ code: "custom", message: "La última actualización no puede preceder a la publicación.", path: ["darreraActualitzacio"] });
    if (entry.darreraActualitzacio > entry.dataPublicacio && !entry.canvis.length) ctx.addIssue({ code: "custom", message: "Una actualización requiere historial de cambios.", path: ["canvis"] });
    if (entry.estat !== "actiu" && !entry.canvis.length) ctx.addIssue({ code: "custom", message: "Una cancelación o desactualización requiere anotación.", path: ["canvis"] });
  }),
});

/**
 * punts: puntos de concentración. Sin coordenadas verificadas =>
 * status: pending y NO se muestra en el mapa (solo en lista textual
 * marcada como pendiente, Fase 3).
 */
const punts = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/punts" }),
  schema: z.object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Usa minúsculas, números y guiones."),
    idioma,
    nom: z.string().min(1),
    // PENDENT (P8): dirección exacta aportada por la comisión.
    adreca: z.string().optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    hora: z.string().optional(),
    descripcio: z.string().min(1),
    verificatEl: isoDate.optional(),
    fontOficialUrl: officialUrl.optional(),
    status: publicationStatus,
    source: origin,
  }).superRefine((entry, ctx) => {
    if (entry.status === "published" && (entry.source !== "client" || !entry.verificatEl || !entry.fontOficialUrl)) ctx.addIssue({ code: "custom", message: "Un punto publicado necesita fuente de la comisión, URL oficial y fecha de verificación." });
    if ((entry.lat === undefined) !== (entry.lng === undefined)) ctx.addIssue({ code: "custom", message: "Las coordenadas deben incluir latitud y longitud." });
  }),
});

/**
 * membres: tratamiento de menores (2.3). Por defecto solo nombre +
 * inicial del apellido en `nomPublic`, sin foto y sin curso público.
 * `autoritzat: false` hasta que exista autorización escrita de las
 * familias de CADA estudiante (P5, aún no disponible).
 */
const membres = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/membres" }),
  schema: z.object({
    nomPublic: z.string().min(1),
    // Solo se rellena (y se muestra) con autorización de tutores (P5).
    curs: z.string().optional(),
    autoritzat: z.boolean().default(false),
    status: publicationStatus,
    source: origin,
  }),
});

export const collections = { vagues, comunicats, punts, membres };
