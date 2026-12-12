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

// Relation types for people, places and events. Targets may be concept ids too.
export const ENTRY_RELATION_TYPES = [
  'born-in',         // 人物 → 地方
  'active-in',       // 人物 → 地方
  'participated-in', // 人物 → 事件
  'took-place-in',   // 事件 → 地方
  'influenced',      // 任意 → 任意，A 影响了 B
  'mentor-of',       // 人物 → 人物，A 是 B 的老师
  'contemporary',    // 人物 ↔ 人物
  'rival',           // 人物 ↔ 人物
  'kin',             // 人物 ↔ 人物，亲属
  'led-to',          // 事件 → 事件，A 导致 B
  'part-of',         // 地方 → 地方、事件 → 事件
  'written-by',      // 作品 → 人物
  'set-in',          // 作品 → 地方，故事或内容的发生地
  'about',           // 作品 → 人物、事件、地方，作品写的对象
  'related',
] as const;

const entryRelation = z.object({
  target: z.string(),
  type: z.enum(ENTRY_RELATION_TYPES),
  note: z.string().optional(),
});

// Years are integers, BCE as negatives; there is no year 0.
const year = z.number().int().refine((y) => y !== 0, 'there is no year 0; 1 BCE is -1');

const humanities = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/humanities' }),
  schema: z
    .object({
      title: z.string(),
      summary: z.string(),
      aliases: z.array(z.string()).default([]),
      kind: z.enum(['person', 'place', 'event', 'work']),
      category: z.string().regex(/^[a-z0-9-]+(\/[a-z0-9-]+)*$/, 'category must be a lowercase path like literature/china/song'),
      tags: z.array(z.string()).default([]),
      era: z.string().optional(),
      region: z.string().optional(),
      start: year.optional(),
      end: year.optional(),
      period: z.string().optional(),
      coords: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).optional(),
      status: z.enum(['draft', 'reviewed', 'stale']).default('draft'),
      related: z.array(entryRelation).default([]),
      sources: z.array(z.url()).default([]),
      created: z.coerce.date(),
      updated: z.coerce.date(),
    })
    .refine((d) => d.start === undefined || d.end === undefined || d.end >= d.start, {
      message: 'end must not be earlier than start',
    }),
});

export const collections = { concepts, humanities };
