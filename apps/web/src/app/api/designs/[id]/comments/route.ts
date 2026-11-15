import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { loadDesign } from '@/server/designs';
import { body, ok, route } from '@/server/http';
import { currentUser } from '@/server/session';

export const GET = route(async (req, { params }) => {
  const token = new URL(req.url).searchParams.get('token') ?? undefined;
  const d = await loadDesign(params.id, await currentUser(), { shareToken: token });
  return ok({ comments: await db.select().from(schema.comments).where(eq(schema.comments.designId, d.design.id)).orderBy(asc(schema.comments.createdAt)) });
});

/** Owners and anyone holding the share link can comment (clients reviewing a designer's work). */
export const POST = route(async (req, { params }) => {
  const u = await currentUser();
  const data = await body(req, z.object({ body: z.string().min(1).max(1000), surface: z.string().max(80).optional(), token: z.string().optional(), authorName: z.string().max(60).optional() }));
  const d = await loadDesign(params.id, u, { shareToken: data.token });
  const [c] = await db
    .insert(schema.comments)
    .values({ designId: d.design.id, authorId: u?.id ?? null, authorName: u?.name || data.authorName || 'Guest', body: data.body, surface: data.surface ?? null })
    .returning();
  return ok({ comment: c });
});

export const PATCH = route(async (req, { params }) => {
  const u = await currentUser();
  const d = await loadDesign(params.id, u);
  const { commentId, resolved } = await body(req, z.object({ commentId: z.string(), resolved: z.boolean() }));
  await db.update(schema.comments).set({ resolved }).where(eq(schema.comments.id, commentId));
  void d;
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
