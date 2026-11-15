import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { body, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

export const PATCH = route(async (req, { params }) => {
  const u = await requireUser(['DESIGNER']);
  const d = await body(req, z.object({ name: z.string().min(2).max(80).optional(), phone: z.string().max(15).optional(), email: z.string().optional(), notes: z.string().max(2000).optional() }));
  await db.update(schema.clients).set(d).where(and(eq(schema.clients.id, params.id), eq(schema.clients.designerId, u.id)));
  return ok({ ok: true });
});

export const DELETE = route(async (_req, { params }) => {
  const u = await requireUser(['DESIGNER']);
  await db.delete(schema.clients).where(and(eq(schema.clients.id, params.id), eq(schema.clients.designerId, u.id)));
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
