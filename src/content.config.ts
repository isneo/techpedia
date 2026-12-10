import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Relation types between concepts. Keep this list small and meaningful.
export const RELATION_TYPES = [
  'built-on',
  'alternative',
  'complementary',
  'part-of',
  'evolved-from',
  'compared-with',
] as const;

const relation = z.object({
  target: z.string(),
  type: z.enum(RELATION_TYPES),
  note: z.string().optional(),
});

const concepts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/concepts' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    aliases: z.array(z.string()).default([]),
    category: z.string().regex(/^[a-z0-9-]+(\/[a-z0-9-]+)*$/, 'category must be a lowercase path like ai/agents'),
    tags: z.array(z.string()).default([]),
    kind: z.enum(['concept', 'framework', 'product', 'protocol', 'paradigm']).default('concept'),
    status: z.enum(['draft', 'reviewed', 'stale']).default('draft'),
    related: z.array(relation).default([]),
    sources: z.array(z.url()).default([]),
    created: z.coerce.date(),
    updated: z.coerce.date(),
  }),
});

export const collections = { concepts };
