import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { loadProject } from '@/server/designs';
import { body, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

export const GET = route(async (_req, { params }) => {
  const u = await requireUser();
  const { project, plan } = await loadProject(params.id, u);
  const designs = await db.select().from(schema.designs).where(eq(schema.designs.projectId, project.id));
  return ok({ project: { ...project, plan }, designs: designs.map((d) => ({ id: d.id, name: d.name, roomId: d.roomId, renderUrl: d.renderUrl, updatedAt: d.updatedAt })) });
});

const vec = z.object({ x: z.number(), y: z.number() });
const planSchema = z.object({
  version: z.literal(1),
  walls: z.array(
    z.object({
      id: z.string(),
      a: vec,
      b: vec,
      thickness: z.number(),
      height: z.number(),
      name: z.string().optional(),
      verified: z.boolean().optional(),
      openings: z.array(z.object({ id: z.string(), kind: z.enum(['door', 'window', 'niche', 'opening']), offset: z.number(), width: z.number(), height: z.number(), sill: z.number(), swing: z.enum(['left', 'right']).optional() })),
      features: z.array(z.object({ id: z.string(), kind: z.enum(['beam', 'column', 'switchboard', 'socket', 'ac', 'pipe']), offset: z.number(), width: z.number(), height: z.number(), elevation: z.number(), depth: z.number().optional() })),
    }),
  ),
  rooms: z.array(z.object({ id: z.string(), name: z.string(), type: z.string(), polygon: z.array(vec).min(3), ceilingHeight: z.number() })),
  source: z.any().optional(),
});

export const PATCH = route(async (req, { params }) => {
  const u = await requireUser();
  await loadProject(params.id, u);
  const d = await body(req, z.object({ name: z.string().min(1).max(80).optional(), plan: planSchema.optional(), coverUrl: z.string().max(500).optional() }));
  await db
    .update(schema.projects)
    .set({ ...(d.name ? { name: d.name } : {}), ...(d.plan ? { plan: JSON.stringify(d.plan) } : {}), ...(d.coverUrl ? { coverUrl: d.coverUrl } : {}) })
    .where(eq(schema.projects.id, params.id));
  return ok({ ok: true });
});

export const DELETE = route(async (_req, { params }) => {
  const u = await requireUser();
  await loadProject(params.id, u);
  await db.delete(schema.projects).where(eq(schema.projects.id, params.id));
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
