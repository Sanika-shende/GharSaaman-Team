import { db, schema } from '@/server/db';
import { loadDesign } from '@/server/designs';
import { ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

export const POST = route(async (_req, { params }) => {
  const u = await requireUser();
  const d = await loadDesign(params.id, u);
  const [copy] = await db
    .insert(schema.designs)
    .values({ projectId: d.project.id, roomId: d.design.roomId, name: `${d.design.name} (copy)`, scene: d.design.scene })
    .returning();
  return ok({ design: copy });
});

export const dynamic = 'force-dynamic';
