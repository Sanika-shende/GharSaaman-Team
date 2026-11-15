import { and, eq } from 'drizzle-orm';
import { toDTO } from '@/server/catalog';
import { db, schema } from '@/server/db';
import { body, HttpError, ok, route } from '@/server/http';
import { requireSeller } from '@/server/session';
import { productInput, toRow } from '@/server/seller-products';

async function own(sellerId: string, id: string) {
  const p = await db.query.products.findFirst({ where: and(eq(schema.products.id, id), eq(schema.products.sellerId, sellerId)) });
  if (!p) throw new HttpError(404, 'Product not found');
  return p;
}

export const GET = route(async (_req, { params }) => {
  const { seller } = await requireSeller();
  return ok({ product: toDTO(await own(seller.id, params.id)) });
});

/** Edits to price/stock keep the listing live; edits to anything else send it back for review. */
export const PATCH = route(async (req, { params }) => {
  const { seller } = await requireSeller();
  const current = await own(seller.id, params.id);
  const d = await body(req, productInput.partial());
  const quick = Object.keys(d).every((k) => ['pricePaise', 'mrpPaise', 'stock', 'submit'].includes(k));
  const row = toRow(d as never, true);
  const status = d.submit ? 'PENDING' : quick ? current.status : current.status === 'APPROVED' ? 'PENDING' : current.status;
  const [p] = await db.update(schema.products).set({ ...row, status }).where(eq(schema.products.id, current.id)).returning();
  return ok({ product: toDTO(p) });
});

export const DELETE = route(async (_req, { params }) => {
  const { seller } = await requireSeller();
  const p = await own(seller.id, params.id);
  const sold = await db.query.orderItems.findFirst({ where: eq(schema.orderItems.productId, p.id) });
  if (sold) {
    await db.update(schema.products).set({ status: 'DRAFT', stock: 0 }).where(eq(schema.products.id, p.id));
    return ok({ archived: true });
  }
  await db.delete(schema.products).where(eq(schema.products.id, p.id));
  return ok({ deleted: true });
});

export const dynamic = 'force-dynamic';
