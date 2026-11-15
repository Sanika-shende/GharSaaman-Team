import { fail, ok, route } from '@/server/http';
import { orderDetail } from '@/server/orders';
import { requireUser } from '@/server/session';

export const GET = route(async (_req, { params }) => {
  const u = await requireUser();
  const o = await orderDetail(params.id);
  if (!o || (o.userId !== u.id && u.role !== 'ADMIN')) return fail(404, 'Order not found');
  return ok({ order: o });
});

export const dynamic = 'force-dynamic';
