import { desc, eq } from 'drizzle-orm';
import { db, schema } from '@/server/db';
import { ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

/** All of the user's room designs across projects (for "Try in my room"). */
export const GET = route(async () => {
  const u = await requireUser();
  const rows = await db
    .select({ id: schema.designs.id, name: schema.designs.name, project: schema.projects.name, projectId: schema.projects.id, updatedAt: schema.designs.updatedAt })
    .from(schema.designs)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.designs.projectId))
    .where(eq(schema.projects.ownerId, u.id))
    .orderBy(desc(schema.designs.updatedAt));
  return ok({ designs: rows });
});

export const dynamic = 'force-dynamic';
