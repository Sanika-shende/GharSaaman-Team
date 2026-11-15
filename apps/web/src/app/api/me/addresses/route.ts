import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { body, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

const addressSchema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number'),
  line1: z.string().min(3).max(160),
  line2: z.string().max(160).optional().or(z.literal('')),
  city: z.string().min(2).max(60),
  state: z.string().min(2).max(60),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a 6-digit PIN code'),
});

export const GET = route(async () => {
  const u = await requireUser();
  return ok({ addresses: await db.select().from(schema.addresses).where(eq(schema.addresses.userId, u.id)) });
});

export const POST = route(async (req) => {
  const u = await requireUser();
  const a = await body(req, addressSchema.extend({ isDefault: z.boolean().optional() }));
  if (a.isDefault) await db.update(schema.addresses).set({ isDefault: false }).where(eq(schema.addresses.userId, u.id));
  const [row] = await db.insert(schema.addresses).values({ ...a, line2: a.line2 || null, userId: u.id, isDefault: !!a.isDefault }).returning();
  return ok({ address: row });
});

export const DELETE = route(async (req) => {
  const u = await requireUser();
  const id = new URL(req.url).searchParams.get('id') ?? '';
  await db.delete(schema.addresses).where(and(eq(schema.addresses.id, id), eq(schema.addresses.userId, u.id)));
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
