import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { body, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

export const PATCH = route(async (req, { params }) => {
  const u = await requireUser(['DESIGNER']);
  const d = await body(req, z.object({ status: z.enum(['DRAFT', 'SENT']).optional(), feePaise: z.number().int().min(0).optional(), notes: z.string().max(4000).optional(), title: z.string().min(2).max(100).optional() }));
  await db.update(schema.proposals).set(d).where(and(eq(schema.proposals.id, params.id), eq(schema.proposals.designerId, u.id)));
  return ok({ ok: true });
});

export const DELETE = route(async (_req, { params }) => {
  const u = await requireUser(['DESIGNER']);
  await db.delete(schema.proposals).where(and(eq(schema.proposals.id, params.id), eq(schema.proposals.designerId, u.id)));
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
