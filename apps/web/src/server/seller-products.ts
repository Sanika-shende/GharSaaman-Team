import { like } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from './db';

export const productInput = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10).max(4000),
  brand: z.string().max(60).optional(),
  categoryId: z.string(),
  kind: z.enum(['furniture', 'decor', 'lighting', 'finish']),
  pricePaise: z.number().int().min(100),
  mrpPaise: z.number().int().min(100),
  unit: z.enum(['piece', 'sqft', 'panel', 'litre', 'box', 'rft', 'set']).default('piece'),
  width: z.number().int().min(0).max(2000),
  depth: z.number().int().min(0).max(2000),
  height: z.number().int().min(0).max(1000),
  shape: z.string().min(2).max(30),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  variants: z.array(z.object({ name: z.string().max(30), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/) })).max(12).default([]),
  material: z.string().max(80).optional(),
  finishType: z.enum(['paint', 'louver', 'panel', 'wallpaper', 'tile', 'stone', 'wood', 'laminate', 'moulding', 'false_ceiling', 'skirting']).optional().nullable(),
  coverage: z
    .object({
      unit: z.enum(['piece', 'sqft', 'panel', 'litre', 'box', 'rft', 'set']),
      sqftPerUnit: z.number().positive().optional(),
      coats: z.number().int().min(1).max(5).optional(),
      panelWidthCm: z.number().positive().optional(),
      panelHeightCm: z.number().positive().optional(),
      wastagePct: z.number().min(0).max(50).optional(),
      labourPerSqftPaise: z.number().int().min(0).optional(),
    })
    .optional()
    .nullable(),
  wallMounted: z.boolean().default(false),
  model3dUrl: z.string().max(500).optional().nullable(),
  usdzUrl: z.string().max(500).optional().nullable(),
  images: z.array(z.string().max(500)).max(10).default([]),
  stock: z.number().int().min(0).max(1_000_000),
  leadTimeDays: z.number().int().min(1).max(90).default(7),
  styleTags: z.array(z.string().max(30)).max(10).default([]),
  submit: z.boolean().optional(),
});

export type ProductInput = z.infer<typeof productInput>;

export function toRow(d: Partial<ProductInput>, partial = false) {
  const row: Record<string, unknown> = {};
  const copy = ['title', 'description', 'brand', 'categoryId', 'kind', 'pricePaise', 'mrpPaise', 'unit', 'width', 'depth', 'height', 'shape', 'color', 'material', 'finishType', 'wallMounted', 'model3dUrl', 'usdzUrl', 'stock', 'leadTimeDays'] as const;
  for (const k of copy) if (d[k] !== undefined || !partial) row[k] = d[k] ?? null;
  if (d.variants !== undefined || !partial) row.variants = JSON.stringify(d.variants ?? []);
  if (d.images !== undefined || !partial) row.images = JSON.stringify(d.images ?? []);
  if (d.coverage !== undefined || !partial) row.coverage = d.coverage ? JSON.stringify(d.coverage) : null;
  if (d.styleTags !== undefined || !partial) row.styleTags = (d.styleTags ?? []).join(',');
  for (const k of Object.keys(row)) if (row[k] === null && ['title', 'description', 'categoryId', 'kind', 'pricePaise', 'mrpPaise', 'unit', 'width', 'depth', 'height', 'shape', 'color', 'stock', 'leadTimeDays', 'wallMounted'].includes(k)) delete row[k];
  return row as Partial<typeof schema.products.$inferInsert> & Pick<typeof schema.products.$inferInsert, 'title' | 'description' | 'categoryId' | 'kind' | 'pricePaise' | 'mrpPaise' | 'width' | 'depth' | 'height' | 'shape' | 'color'>;
}

export async function uniqueSlug(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60) || 'product';
  const taken = new Set((await db.select({ slug: schema.products.slug }).from(schema.products).where(like(schema.products.slug, `${base}%`))).map((r) => r.slug));
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}
