import { desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/server/db';
import { json, ok, route } from '@/server/http';
import { requireSeller } from '@/server/session';

/** Orders that contain this seller's items (only their own lines are returned). */
export const GET = route(async () => {
  const { seller } = await requireSeller();
  const items = await db.query.orderItems.findMany({ where: eq(schema.orderItems.sellerId, seller.id), with: { returns: true, shipment: true } });
  const orderIds = [...new Set(items.map((i) => i.orderId))];
  const orders = orderIds.length ? await db.select().from(schema.orders).where(inArray(schema.orders.id, orderIds)).orderBy(desc(schema.orders.createdAt)) : [];
  return ok({
    orders: orders
      .filter((o) => o.status !== 'PENDING_PAYMENT')
      .map((o) => {
        const a = json<{ name: string; city: string; pincode: string }>(o.address, { name: '', city: '', pincode: '' });
        return { id: o.id, number: o.number, status: o.status, createdAt: o.createdAt, customer: a.name, city: a.city, pincode: a.pincode, items: items.filter((i) => i.orderId === o.id) };
      }),
  });
});

export const dynamic = 'force-dynamic';
