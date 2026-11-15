import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { designBoq, loadDesign, saveScene } from '@/server/designs';
import { body, HttpError, ok, route } from '@/server/http';
import { currentUser, requireUser } from '@/server/session';

export const GET = route(async (req, { params }) => {
  const token = new URL(req.url).searchParams.get('token') ?? undefined;
  const d = await loadDesign(params.id, await currentUser(), { shareToken: token });
  const { boq } = await designBoq(d.plan, d.scene);
  return ok({ design: { ...d.design, scene: d.scene }, project: { id: d.project.id, name: d.project.name }, plan: d.plan, boq, canEdit: d.canEdit });
});

const vec = z.object({ x: z.number(), y: z.number() });
const scene = z.object({
  roomId: z.string(),
  finishes: z.record(z.object({ productId: z.string(), finishType: z.string(), coverage: z.object({ offset: z.number(), width: z.number(), elevation: z.number(), height: z.number() }).optional(), params: z.record(z.union([z.string(), z.number(), z.boolean()])).optional() })),
  items: z.array(z.object({ id: z.string(), productId: z.string(), position: vec, elevation: z.number(), rotation: z.number(), variant: z.string().optional(), locked: z.boolean().optional(), owned: z.boolean().optional() })).max(300),
  lighting: z.object({ preset: z.enum(['day', 'golden', 'night']), coveColorK: z.number().optional() }),
  keep: z.array(z.string()),
  style: z.string().optional(),
});

export const PATCH = route(async (req, { params }) => {
  const u = await requireUser();
  const d = await loadDesign(params.id, u);
  if (!d.canEdit) throw new HttpError(403, 'Read only');
  const data = await body(req, z.object({ scene: scene.optional(), name: z.string().min(1).max(80).optional(), label: z.string().max(60).optional(), expectedVersion: z.number().optional() }));
  if (data.expectedVersion != null && data.expectedVersion !== d.design.version) throw new HttpError(409, 'This design was changed in another tab. Reload to get the latest.');
  let version = d.design.version;
  if (data.scene) version = await saveScene(d.design.id, data.scene as never, data.label);
  if (data.name) await db.update(schema.designs).set({ name: data.name }).where(eq(schema.designs.id, d.design.id));
  const { boq } = data.scene ? await designBoq(d.plan, data.scene as never) : { boq: null };
  return ok({ version, boq });
});

export const DELETE = route(async (_req, { params }) => {
  const u = await requireUser();
  const d = await loadDesign(params.id, u);
  await db.delete(schema.designs).where(eq(schema.designs.id, d.design.id));
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
