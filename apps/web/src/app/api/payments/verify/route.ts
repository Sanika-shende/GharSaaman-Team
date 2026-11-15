import { z } from 'zod';
import { getCartId } from '@/server/cart';
import { body, ok, route } from '@/server/http';
import { confirmPayment } from '@/server/orders';
import { requireUser } from '@/server/session';

export const POST = route(async (req) => {
  const u = await requireUser();
  const d = await body(req, z.object({ orderId: z.string(), paymentId: z.string().min(3), signature: z.string().default('') }));
  const order = await confirmPayment({ orderId: d.orderId, userId: u.id, paymentId: d.paymentId, signature: d.signature, cartId: await getCartId(false) });
  return ok({ ok: true, orderId: order.id, status: order.status });
});

export const dynamic = 'force-dynamic';
