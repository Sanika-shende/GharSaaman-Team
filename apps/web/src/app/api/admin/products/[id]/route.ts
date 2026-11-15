import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { requireAdmin } from '@/server/admin';
import { db, schema } from '@/server/db';
import { body, HttpError, ok, route } from '@/server/http';

export const PATCH = route(async (req, { params }) => {
  await requireAdmin();
  const { status } = await body(req, z.object({ status: z.enum(['APPROVED', 'REJECTED', 'PENDING']) }));
  const p = await db.query.products.findFirst({ where: eq(schema.products.id, params.id), with: { seller: true } });
  if (!p) throw new HttpError(404, 'Product not found');
  if (status === 'APPROVED' && p.seller.status !== 'APPROVED') throw new HttpError(409, 'Approve the seller first');
  await db.update(schema.products).set({ status }).where(eq(schema.products.id, params.id));
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
