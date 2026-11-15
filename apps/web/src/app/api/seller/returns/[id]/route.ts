import { z } from 'zod';
import { body, ok, route } from '@/server/http';
import { resolveReturn } from '@/server/orders';
import { requireSeller } from '@/server/session';

export const POST = route(async (req, { params }) => {
  const { seller } = await requireSeller();
  const { approve } = await body(req, z.object({ approve: z.boolean() }));
  await resolveReturn(params.id, approve, seller.id);
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
