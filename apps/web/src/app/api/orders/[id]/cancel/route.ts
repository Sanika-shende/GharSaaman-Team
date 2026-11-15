import { ok, route } from '@/server/http';
import { cancelOrderByCustomer } from '@/server/orders';
import { requireUser } from '@/server/session';

export const POST = route(async (_req, { params }) => {
  const u = await requireUser();
  await cancelOrderByCustomer(u.id, params.id);
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
