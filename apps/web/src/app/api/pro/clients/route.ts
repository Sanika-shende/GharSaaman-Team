import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { body, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

const clientInput = z.object({ name: z.string().min(2).max(80), phone: z.string().max(15).optional(), email: z.string().email().optional().or(z.literal('')), notes: z.string().max(2000).optional() });

export const GET = route(async () => {
  const u = await requireUser(['DESIGNER']);
  const clients = await db.query.clients.findMany({ where: eq(schema.clients.designerId, u.id), with: { projects: true }, orderBy: desc(schema.clients.createdAt) });
  return ok({ clients });
});

export const POST = route(async (req) => {
  const u = await requireUser(['DESIGNER']);
  const d = await body(req, clientInput);
  const [c] = await db.insert(schema.clients).values({ ...d, email: d.email || null, designerId: u.id }).returning();
  return ok({ client: c });
});

export const dynamic = 'force-dynamic';
