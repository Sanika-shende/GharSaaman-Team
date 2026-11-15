import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { loadDesign, newToken } from '@/server/designs';
import { body, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

export const POST = route(async (req, { params }) => {
  const u = await requireUser();
  const d = await loadDesign(params.id, u);
  const { enabled } = await body(req, z.object({ enabled: z.boolean() }));
  const token = enabled ? d.design.shareToken ?? newToken() : null;
  await db.update(schema.designs).set({ shareToken: token }).where(eq(schema.designs.id, d.design.id));
  return ok({ shareToken: token });
});

export const dynamic = 'force-dynamic';
