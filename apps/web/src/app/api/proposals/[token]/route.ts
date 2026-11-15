import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { body, HttpError, ok, route } from '@/server/http';

/** Public: the client accepts or declines a proposal from its link. */
export const POST = route(async (req, { params }) => {
  const { decision } = await body(req, z.object({ decision: z.enum(['ACCEPTED', 'DECLINED']) }));
  const p = await db.query.proposals.findFirst({ where: eq(schema.proposals.shareToken, params.token) });
  if (!p || p.status === 'DRAFT') throw new HttpError(404, 'Proposal not found');
  await db.update(schema.proposals).set({ status: decision }).where(eq(schema.proposals.id, p.id));
  return ok({ status: decision });
});

export const dynamic = 'force-dynamic';
