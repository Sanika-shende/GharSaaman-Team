import { eq, or } from 'drizzle-orm';
import { getProductBySlug } from '@/server/catalog';
import { db, schema } from '@/server/db';
import { fail, ok, route } from '@/server/http';

export const GET = route(async (_req, { params }) => {
  const row = await db.query.products.findFirst({ where: or(eq(schema.products.id, params.id), eq(schema.products.slug, params.id)) });
  if (!row || row.status !== 'APPROVED') return fail(404, 'Product not found');
  return ok({ product: await getProductBySlug(row.slug) });
});

export const dynamic = 'force-dynamic';
