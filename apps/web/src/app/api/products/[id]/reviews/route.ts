import { and, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { body, HttpError, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

export const GET = route(async (_req, { params }) => {
  const rows = await db
    .select({ r: schema.reviews, name: schema.users.name })
    .from(schema.reviews)
    .innerJoin(schema.users, eq(schema.users.id, schema.reviews.userId))
    .where(eq(schema.reviews.productId, params.id))
    .orderBy(desc(schema.reviews.createdAt));
  return ok({ reviews: rows.map((x) => ({ ...x.r, author: x.name ?? 'Customer' })) });
});

export const POST = route(async (req, { params }) => {
  const u = await requireUser();
  const data = await body(req, z.object({ rating: z.number().int().min(1).max(5), title: z.string().max(100).optional(), body: z.string().min(3).max(2000), photoUrl: z.string().max(400).optional() }));
  const product = await db.query.products.findFirst({ where: eq(schema.products.id, params.id) });
  if (!product) throw new HttpError(404, 'Product not found');
  const bought = await db
    .select({ id: schema.orderItems.id })
    .from(schema.orderItems)
    .innerJoin(schema.orders, eq(schema.orders.id, schema.orderItems.orderId))
    .where(and(eq(schema.orders.userId, u.id), eq(schema.orderItems.productId, params.id), eq(schema.orderItems.status, 'DELIVERED')))
    .limit(1);
  await db
    .insert(schema.reviews)
    .values({ userId: u.id, productId: params.id, ...data, verified: bought.length > 0 })
    .onConflictDoUpdate({ target: [schema.reviews.userId, schema.reviews.productId], set: { ...data, verified: bought.length > 0, createdAt: new Date() } });
  const [agg] = await db
    .select({ avg: sql<number>`avg(${schema.reviews.rating})`, n: sql<number>`count(*)` })
    .from(schema.reviews)
    .where(eq(schema.reviews.productId, params.id));
  await db.update(schema.products).set({ ratingAvg: Math.round(Number(agg.avg) * 10) / 10, ratingCount: Number(agg.n) }).where(eq(schema.products.id, params.id));
  return ok({ ok: true, verified: bought.length > 0 });
});

export const dynamic = 'force-dynamic';
