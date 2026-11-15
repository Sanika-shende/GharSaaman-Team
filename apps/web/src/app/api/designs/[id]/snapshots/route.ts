import { z } from 'zod';
import { listSnapshots, loadDesign, saveScene } from '@/server/designs';
import { body, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

export const GET = route(async (_req, { params }) => {
  const u = await requireUser();
  const d = await loadDesign(params.id, u);
  return ok({ snapshots: (await listSnapshots(d.design.id)).map((s) => ({ id: s.id, version: s.version, label: s.label, createdAt: s.createdAt, scene: JSON.parse(s.scene) })) });
});

/** Save the current scene as a named version. */
export const POST = route(async (req, { params }) => {
  const u = await requireUser();
  const d = await loadDesign(params.id, u);
  const { label } = await body(req, z.object({ label: z.string().min(1).max(60) }));
  const version = await saveScene(d.design.id, d.scene, label);
  return ok({ version });
});

export const dynamic = 'force-dynamic';
