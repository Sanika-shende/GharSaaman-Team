import { z } from 'zod';
import { body, ok, route } from '@/server/http';
import { requestReturn } from '@/server/orders';
import { requireUser } from '@/server/session';

export const POST = route(async (req, { params }) => {
  const u = await requireUser();
  const { reason } = await body(req, z.object({ reason: z.string().min(3).max(500) }));
  return ok({ request: await requestReturn(u.id, params.itemId, reason) });
});

export const dynamic = 'force-dynamic';
