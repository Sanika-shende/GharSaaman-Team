import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { toDTO } from '@/server/catalog';
import { db, schema } from '@/server/db';
import { body, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

export const GET = route(async () => {
  const u = await requireUser();
  const rows = await db.query.wishlistItems.findMany({ where: eq(schema.wishlistItems.userId, u.id), with: { product: true }, orderBy: desc(schema.wishlistItems.createdAt) });
  return ok({ items: rows.map((r) => ({ id: r.id, product: toDTO(r.product) })), ids: rows.map((r) => r.productId) });
});

export const POST = route(async (req) => {
  const u = await requireUser();
  const { productId } = await body(req, z.object({ productId: z.string() }));
  await db.insert(schema.wishlistItems).values({ userId: u.id, productId }).onConflictDoNothing();
  return ok({ ok: true });
});

export const DELETE = route(async (req) => {
  const u = await requireUser();
  const productId = new URL(req.url).searchParams.get('productId') ?? '';
  await db.delete(schema.wishlistItems).where(and(eq(schema.wishlistItems.userId, u.id), eq(schema.wishlistItems.productId, productId)));
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
