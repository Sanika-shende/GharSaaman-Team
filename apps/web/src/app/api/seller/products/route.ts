import { desc, eq } from 'drizzle-orm';
import { toDTO } from '@/server/catalog';
import { db, schema } from '@/server/db';
import { body, HttpError, ok, route } from '@/server/http';
import { requireSeller } from '@/server/session';
import { productInput, toRow, uniqueSlug } from '@/server/seller-products';

export const GET = route(async () => {
  const { seller } = await requireSeller();
  const rows = await db.select().from(schema.products).where(eq(schema.products.sellerId, seller.id)).orderBy(desc(schema.products.updatedAt));
  return ok({ products: rows.map((r) => toDTO(r)) });
});

export const POST = route(async (req) => {
  const { seller } = await requireSeller();
  if (seller.status === 'REJECTED' || seller.status === 'SUSPENDED') throw new HttpError(403, 'Your seller account is not active');
  const d = await body(req, productInput);
  const [p] = await db
    .insert(schema.products)
    .values({ ...toRow(d), slug: await uniqueSlug(d.title), sellerId: seller.id, status: d.submit ? 'PENDING' : 'DRAFT' })
    .returning();
  return ok({ product: toDTO(p) });
});

export const dynamic = 'force-dynamic';
