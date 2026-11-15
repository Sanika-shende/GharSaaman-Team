import { z } from 'zod';
import { getCartId } from '@/server/cart';
import { body, HttpError, ok, route } from '@/server/http';
import { placeOrder } from '@/server/orders';
import { requireUser } from '@/server/session';

const address = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number'),
  line1: z.string().min(3).max(160),
  line2: z.string().max(160).optional(),
  city: z.string().min(2).max(60),
  state: z.string().min(2).max(60),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a 6-digit PIN code'),
});

export const POST = route(async (req) => {
  const u = await requireUser();
  const data = await body(req, z.object({ address, itemIds: z.array(z.string()).optional() }));
  const cartId = await getCartId(false);
  if (!cartId) throw new HttpError(400, 'Your cart is empty');
  const r = await placeOrder(u.id, cartId, data.address, { itemIds: data.itemIds });
  return ok({ orderId: r.order.id, number: r.order.number, totalPaise: r.order.totalPaise, provider: r.provider, payment: r.payment, prefill: { name: data.address.name, contact: data.address.phone } });
});

export const dynamic = 'force-dynamic';
