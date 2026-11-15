import { desc, eq } from 'drizzle-orm';
import { db, schema } from '@/server/db';
import { ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

export const GET = route(async () => {
  const u = await requireUser();
  const orders = await db.query.orders.findMany({ where: eq(schema.orders.userId, u.id), with: { items: true }, orderBy: desc(schema.orders.createdAt) });
  return ok({ orders });
});

export const dynamic = 'force-dynamic';
