import { z } from 'zod';
import { requireAdmin } from '@/server/admin';
import { body, ok, route } from '@/server/http';
import { resolveReturn } from '@/server/orders';

export const POST = route(async (req, { params }) => {
  await requireAdmin();
  const { approve } = await body(req, z.object({ approve: z.boolean() }));
  await resolveReturn(params.id, approve);
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
