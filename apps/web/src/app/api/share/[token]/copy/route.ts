import { db, schema } from '@/server/db';
import { loadDesignByToken } from '@/server/designs';
import { ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

/** Copy a shared design (with its home plan) into the current user's homes. */
export const POST = route(async (_req, { params }) => {
  const u = await requireUser();
  const d = await loadDesignByToken(params.token);
  const [p] = await db.insert(schema.projects).values({ ownerId: u.id, name: `${d.project.name} (copy)`, plan: d.project.plan }).returning();
  const [copy] = await db.insert(schema.designs).values({ projectId: p.id, roomId: d.design.roomId, name: d.design.name, scene: d.design.scene }).returning();
  return ok({ projectId: p.id, designId: copy.id });
});

export const dynamic = 'force-dynamic';
