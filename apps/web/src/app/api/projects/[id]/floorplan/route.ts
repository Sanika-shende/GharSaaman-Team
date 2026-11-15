import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { detectFloorplan } from '@/server/adapters/ai';
import { db, schema } from '@/server/db';
import { loadProject } from '@/server/designs';
import { body, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

/** Detect walls, rooms, doors and windows from an uploaded plan and store it on the project. */
export const POST = route(async (req, { params }) => {
  const u = await requireUser();
  await loadProject(params.id, u);
  const { fileUrl } = await body(req, z.object({ fileUrl: z.string().min(5) }));
  const r = await detectFloorplan(fileUrl);
  await db.update(schema.projects).set({ plan: JSON.stringify(r.plan), coverUrl: fileUrl }).where(eq(schema.projects.id, params.id));
  return ok(r);
});

export const dynamic = 'force-dynamic';
