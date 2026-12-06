import * as z from "zod";

export const idiomaSchema = z.enum(["ca", "es", "en"]);
export const contingutStatusSchema = z.enum([
  "published",
  "example",
  "pending",
]);
export const fontSchema = z.enum(["client", "generated"]);

const isoDateSchema = z.union([z.iso.datetime({ offset: true }), z.date()]);

const provenanceSchema = {
  status: contingutStatusSchema,
  source: fontSchema,
};

export const vagaSchema = z
  .object({
    ...provenanceSchema,
    slug: z.string().min(1),
    idioma: idiomaSchema,
    titol: z.string().min(1),
    convocant: z.string().optional(),
    dataInici: isoDateSchema.optional(),
    dataFi: isoDateSchema.optional(),
    timeZone: z.literal("Europe/Madrid").default("Europe/Madrid"),
    estat: z.enum(["convocada", "confirmada", "cancel·lada", "finalitzada"]),
    motius: z.array(z.string()).default([]),
    comunicatRef: z.string().optional(),
    puntsRefs: z.array(z.string()).default([]),
    fontOficialUrl: z.url().optional(),
    verificatEl: isoDateSchema.optional(),
    urgent: z.boolean().default(false),
  })
  .superRefine((vaga, context) => {
    if (vaga.status === "published") {
      if (!vaga.dataInici) {
        context.addIssue({
          code: "custom",
          message: "Una vaga publicada necessita data d’inici verificada.",
          path: ["dataInici"],
        });
      }
      if (!vaga.verificatEl) {
        context.addIssue({
          code: "custom",
          message: "Una vaga publicada necessita data de verificació.",
          path: ["verificatEl"],
        });
      }
      if (!vaga.fontOficialUrl) {
        context.addIssue({
          code: "custom",
          message: "Una vaga publicada necessita una font oficial.",
          path: ["fontOficialUrl"],
        });
      }
    }
  });

export const canviSchema = z.object({
  data: isoDateSchema,
  descripcio: z.string().min(1),
});

export const comunicatSchema = z
  .object({
    ...provenanceSchema,
    numero: z.string().regex(/^\d{2}\/\d{4}$/),
    slug: z.string().min(1),
    idioma: idiomaSchema,
    titol: z.string().min(1),
    dataPublicacio: isoDateSchema,
    darreraActualitzacio: isoDateSchema,
    resum: z.string().min(1),
    estat: z
      .enum(["publicat", "cancel·lat", "desactualitzat"])
      .default("publicat"),
    notaEstat: z.string().optional(),
    vagaRef: z.string().optional(),
    canvis: z.array(canviSchema).default([]),
  })
  .superRefine((comunicat, context) => {
    if (comunicat.estat !== "publicat" && !comunicat.notaEstat) {
      context.addIssue({
        code: "custom",
        message:
          "Un comunicat cancel·lat o desactualitzat necessita una nota visible.",
        path: ["notaEstat"],
      });
    }
  });

export const puntSchema = z
  .object({
    ...provenanceSchema,
    idioma: idiomaSchema.optional(),
    nom: z.string().min(1),
    fontUrl: z.url().optional(),
    verificatEl: isoDateSchema.optional(),
    adreca: z.string().optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    hora: z.string().optional(),
    descripcio: z.string().optional(),
  })
  .superRefine((punt, context) => {
    if ((punt.lat === undefined) !== (punt.lng === undefined)) {
      context.addIssue({
        code: "custom",
        message: "La latitud i la longitud s’han d’aportar juntes.",
        path: ["lat"],
      });
    }
    if (
      punt.status === "published" &&
      (!punt.adreca ||
        punt.lat === undefined ||
        punt.lng === undefined ||
        !punt.fontUrl ||
        !punt.verificatEl)
    ) {
      context.addIssue({
        code: "custom",
        message:
          "Un punt publicat necessita adreça, coordenades, font i data de verificació.",
        path: ["status"],
      });
    }
  });

export const membreSchema = z
  .object({
    ...provenanceSchema,
    nomPublic: z.string().min(1),
    curs: z.string().optional(),
    autoritzat: z.boolean().default(false),
  })
  .superRefine((membre, context) => {
    if (membre.autoritzat && membre.status === "pending") {
      context.addIssue({
        code: "custom",
        message: "Un perfil autoritzat no pot continuar marcat com a pending.",
        path: ["status"],
      });
    }
  });

export type Vaga = z.infer<typeof vagaSchema>;
export type Comunicat = z.infer<typeof comunicatSchema>;
export type Punt = z.infer<typeof puntSchema>;
export type Membre = z.infer<typeof membreSchema>;
