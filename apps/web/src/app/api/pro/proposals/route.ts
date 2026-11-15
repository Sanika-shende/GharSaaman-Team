import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { loadProject, newToken } from '@/server/designs';
import { body, HttpError, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

export const GET = route(async () => {
  const u = await requireUser(['DESIGNER']);
  const proposals = await db.query.proposals.findMany({ where: eq(schema.proposals.designerId, u.id), with: { project: true }, orderBy: desc(schema.proposals.createdAt) });
  return ok({ proposals });
});

export const POST = route(async (req) => {
  const u = await requireUser(['DESIGNER']);
  const d = await body(req, z.object({ projectId: z.string(), designIds: z.array(z.string()).min(1), title: z.string().min(2).max(100), feePaise: z.number().int().min(0), notes: z.string().max(4000).optional() }));
  const { project } = await loadProject(d.projectId, u);
  const designs = await db.select({ id: schema.designs.id }).from(schema.designs).where(eq(schema.designs.projectId, project.id));
  if (!d.designIds.every((id) => designs.some((x) => x.id === id))) throw new HttpError(422, 'Pick designs from this project');
  // Every design in a proposal gets a share link so the client can open it in 3D.
  for (const id of d.designIds) {
    await db.update(schema.designs).set({ shareToken: newToken() }).where(and(eq(schema.designs.id, id), isNull(schema.designs.shareToken)));
  }
  void inArray;
  const [p] = await db
    .insert(schema.proposals)
    .values({ designerId: u.id, projectId: project.id, designIds: JSON.stringify(d.designIds), title: d.title, feePaise: d.feePaise, notes: d.notes, shareToken: newToken(), status: 'DRAFT' })
    .returning();
  return ok({ proposal: p });
});

export const dynamic = 'force-dynamic';
