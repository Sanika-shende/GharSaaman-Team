import { and, desc, eq } from 'drizzle-orm';
import { db, schema } from '@/server/db';
import { json, ok, route } from '@/server/http';
import { requireSeller } from '@/server/session';

export const GET = route(async () => {
  const { seller } = await requireSeller();
  const payouts = await db.select().from(schema.payouts).where(eq(schema.payouts.sellerId, seller.id)).orderBy(desc(schema.payouts.createdAt));
  const settled = new Set(payouts.flatMap((p) => json<string[]>(p.itemIds, [])));
  const delivered = await db.select().from(schema.orderItems).where(and(eq(schema.orderItems.sellerId, seller.id), eq(schema.orderItems.status, 'DELIVERED')));
  const pendingGross = delivered.filter((i) => !settled.has(i.id)).reduce((s, i) => s + i.amountPaise, 0);
  return ok({ payouts, pendingGrossPaise: pendingGross, commissionPct: seller.commissionPct });
});

export const dynamic = 'force-dynamic';
