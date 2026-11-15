import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { body, ok, route } from '@/server/http';
import { currentUser, requireUser } from '@/server/session';

export const GET = route(async () => {
  const u = await currentUser();
  if (!u) return ok({ user: null });
  const seller = await db.query.sellers.findFirst({ where: eq(schema.sellers.userId, u.id) });
  return ok({ user: { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, seller: seller ? { id: seller.id, status: seller.status, businessName: seller.businessName } : null } });
});

export const PATCH = route(async (req) => {
  const u = await requireUser();
  const data = await body(req, z.object({ name: z.string().max(80).optional(), email: z.string().email().or(z.literal('')).optional() }));
  await db.update(schema.users).set({ name: data.name ?? u.name, email: data.email === '' ? null : data.email ?? u.email }).where(eq(schema.users.id, u.id));
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
