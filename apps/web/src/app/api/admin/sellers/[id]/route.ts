import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { requireAdmin } from '@/server/admin';
import { db, schema } from '@/server/db';
import { body, ok, route } from '@/server/http';

export const PATCH = route(async (req, { params }) => {
  await requireAdmin();
  const d = await body(req, z.object({ status: z.enum(['APPROVED', 'REJECTED', 'SUSPENDED', 'PENDING']).optional(), commissionPct: z.number().min(0).max(50).optional() }));
  await db.update(schema.sellers).set(d).where(eq(schema.sellers.id, params.id));
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
