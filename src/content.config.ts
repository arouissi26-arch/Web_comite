import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const language = z.enum(['ca', 'es']);
const publicationDate = z.string().datetime({ offset: true });

const vagues = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/vagues' }),
  schema: z.object({
    translationKey: z.string().min(1),
    language,
    title: z.string().min(1),
    status: z.enum(['pending', 'called', 'cancelled']),
    startAt: publicationDate,
    endAt: publicationDate,
    updatedAt: publicationDate,
    convocante: z.string().optional(),
    causes: z.string().optional(),
    place: z.string().optional(),
    coordinates: z.object({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
    }).optional(),
    associatedRelease: z.string().optional(),
    example: z.boolean().default(false),
  }),
});

const comunicats = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/comunicats' }),
  schema: z.object({
    translationKey: z.string().min(1),
    language,
    slug: z.string().min(1),
    number: z.number().int().positive(),
    schoolYear: z.string().regex(/^\d{4}-\d{2}$/),
    date: publicationDate,
    title: z.string().min(1),
    changes: z.array(z.object({
      date: publicationDate,
      summary: z.string().min(1),
    })).min(1, 'Every release needs a visible publication/change entry.'),
    example: z.boolean().default(false),
  }),
});

export const collections = { vagues, comunicats };
