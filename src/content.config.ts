import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
const localized = z.object({ ca: z.string().min(1).optional(), es: z.string().min(1).optional() }).refine(v => v.ca || v.es, 'Al menos un idioma es obligatorio');
const instant = z.string().datetime({ offset: true });
const vagues = defineCollection({loader:glob({pattern:'**/*.json',base:'./src/content/vagues'}),schema:z.object({example:z.boolean(),start:instant,end:instant,cancelled:z.boolean().default(false),organizer:localized,causes:localized,place:localized.optional(),points:z.array(z.object({name:localized,lat:z.number().min(-90).max(90),lon:z.number().min(-180).max(180)})).default([]),statementNumber:z.number().int().positive().optional()}).refine(v=>Date.parse(v.end)>Date.parse(v.start),'end debe ser posterior a start')});
const comunicats = defineCollection({loader:glob({pattern:'**/*.json',base:'./src/content/comunicats'}),schema:z.object({example:z.boolean(),number:z.number().int().positive(),year:z.string().regex(/^\d{4}-\d{2}$/),date:instant,title:localized,body:localized,changes:z.array(z.object({date:instant,description:localized})).min(1)})});
export const collections = { vagues, comunicats };
