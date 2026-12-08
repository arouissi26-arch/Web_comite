/**
 * CONTENT COLLECTIONS — esquemes Zod. Validació en build.
 *  - vagues:      dates, convocant, causas… (dades de convocatòria)
 *  - comunicats:  número oficial correlatiu + registre de canvis OBLIGATORI
 *
 * Regla de les dades d'exemple: tota entrada inventada porta example:true.
 * L'avis visible «DADES D'EXEMPLE» surt a la web; amb CCV_STRICT=1 el build
 * falla si en queda alguna (veure src/lib/comunicats.ts).
 */
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

/** Camp de data naive: 'YYYY-MM-DDTHH:mm' (hora de Madrid, veure src/lib/tz.ts). */
const naiveDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Format: YYYY-MM-DDTHH:mm (hora de Madrid)');

const idioma = z.enum(['ca', 'es']);

const vagues = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/vagues' }),
  schema: z
    .object({
      titol: z.string().min(1),
      inici: naiveDate,
      fi: naiveDate,
      convocant: z.string().min(1),
      /** Prosa (causes): idioma de l'entrada; si falta la traducció, la web
       *  avisa que mostra l'idioma disponible (mai en silenci). */
      idioma,
      causes: z.string().min(1),
      punt_concentracio: z.string().optional(),
      /** Associació opcional amb un comunicat (número). */
      comunicat_num: z.number().int().positive().optional(),
      cancelada: z.boolean().default(false),
      pendent: z.boolean().default(false),
      example: z.boolean().default(false),
    })
    .refine((v) => v.fi > v.inici, { message: 'fi ha de ser posterior a inici' }),
});

const canvi = z.object({
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format: YYYY-MM-DD'),
  text: z.string().min(1),
});

const comunicats = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/comunicats' }),
  schema: z
    .object({
      /** Número Oficial correlatiu (001, 002, …). Validat al build. */
      num: z.number().int().positive(),
      /** Curs acadèmic de publicació (capçalera «NNN/AAAA-AA»). */
      curs: z.string().regex(/^\d{4}-\d{2}$/, 'Format: 2026-27'),
      data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format: YYYY-MM-DD'),
      idioma,
      titol: z.string().min(1),
      /** Registre de canvis: SEMPRE present i SEMPRE visible (mai edició
       *  silenciosa). La primera entrada sol ser la publicació inicial. */
      canvis: z.array(canvi).min(1, 'Obligatori: registre de canvis (mínim 1 entrada)'),
      /** PDF pregenerat opcional; si no hi és, el botó fa window.print(). */
      pdf: z.url().optional(),
      example: z.boolean().default(false),
    }),
});

export const collections = { vagues, comunicats };
