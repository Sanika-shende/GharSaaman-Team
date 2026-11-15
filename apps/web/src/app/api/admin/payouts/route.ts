import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { requireAdmin } from '@/server/admin';
import { db, schema } from '@/server/db';
import { body, ok, route } from '@/server/http';
import { runPayouts } from '@/server/orders';

export const POST = route(async () => {
  await requireAdmin();
  return ok({ created: await runPayouts() });
});

export const PATCH = route(async (req) => {
  await requireAdmin();
  const { id, reference } = await body(req, z.object({ id: z.string(), reference: z.string().min(3).max(60) }));
  await db.update(schema.payouts).set({ status: 'PAID', reference }).where(eq(schema.payouts.id, id));
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
