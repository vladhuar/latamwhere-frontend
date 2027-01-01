import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Contenido editorial propio de LatamWhere, separado del catálogo que
// sincroniza el backend. Cada colección usa el slug público como nombre de
// archivo (por ejemplo `eventos/shakira-caracas-2027.md`).

const guias = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/guias' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    category: z.string(),
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().optional(),
    readingMinutes: z.number().int().positive(),
    featured: z.boolean().default(false),
    order: z.number().int().default(0),
  }),
});

const eventos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/eventos' }),
  schema: z.object({
    title: z.string().optional(),
    updatedAt: z.coerce.date().optional(),
  }),
});

const recintos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/recintos' }),
  schema: z.object({
    title: z.string(),
    updatedAt: z.coerce.date().optional(),
  }),
});

const ciudades = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/ciudades' }),
  schema: z.object({
    title: z.string(),
    updatedAt: z.coerce.date().optional(),
  }),
});

const artistas = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/artistas' }),
  schema: z.object({
    name: z.string(),
    excerpt: z.string(),
    updatedAt: z.coerce.date().optional(),
  }),
});

export const collections = { guias, eventos, recintos, ciudades, artistas };
