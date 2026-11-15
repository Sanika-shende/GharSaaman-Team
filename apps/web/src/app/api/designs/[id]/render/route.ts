import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { putFile } from '@/server/adapters/storage';
import { db, schema } from '@/server/db';
import { loadDesign } from '@/server/designs';
import { body, HttpError, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

/** Store a snapshot of the 3D view (PNG data URL from the canvas) as the design's cover. */
export const POST = route(async (req, { params }) => {
  const u = await requireUser();
  const d = await loadDesign(params.id, u);
  const { dataUrl } = await body(req, z.object({ dataUrl: z.string().max(12_000_000) }));
  const m = dataUrl.match(/^data:(image\/(?:png|jpeg));base64,(.+)$/);
  if (!m) throw new HttpError(422, 'Expected a PNG or JPEG data URL');
  const f = await putFile(Buffer.from(m[2], 'base64'), m[1], { folder: 'renders' });
  await db.update(schema.designs).set({ renderUrl: f.url }).where(eq(schema.designs.id, d.design.id));
  await db.update(schema.projects).set({ coverUrl: f.url }).where(eq(schema.projects.id, d.project.id));
  return ok({ url: f.url });
});

export const dynamic = 'force-dynamic';
