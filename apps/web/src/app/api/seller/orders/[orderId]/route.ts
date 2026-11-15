import { z } from 'zod';
import { body, ok, route } from '@/server/http';
import { sellerUpdateItems } from '@/server/orders';
import { requireSeller } from '@/server/session';

export const PATCH = route(async (req, { params }) => {
  const { seller } = await requireSeller();
  const { status } = await body(req, z.object({ status: z.enum(['PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED']) }));
  await sellerUpdateItems(seller.id, params.orderId, status);
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
