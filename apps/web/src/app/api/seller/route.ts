import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { body, HttpError, ok, route } from '@/server/http';
import { requireUser, setSessionCookie } from '@/server/session';

const onboard = z.object({
  businessName: z.string().min(2).max(80),
  gstin: z.string().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'Enter a valid 15-character GSTIN').optional().or(z.literal('')),
  pan: z.string().regex(/^[A-Z]{5}\d{4}[A-Z]$/, 'Enter a valid PAN').optional().or(z.literal('')),
  bankAccount: z.string().regex(/^\d{9,18}$/, 'Account number should be 9–18 digits'),
  ifsc: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Enter a valid IFSC'),
  pickupPincode: z.string().regex(/^\d{6}$/),
  pickupAddress: z.string().min(5).max(200),
});

export const GET = route(async () => {
  const u = await requireUser();
  const seller = await db.query.sellers.findFirst({ where: eq(schema.sellers.userId, u.id) });
  return ok({ seller: seller ? { ...seller, bankAccount: seller.bankAccount ? `••••${seller.bankAccount.slice(-4)}` : null } : null });
});

export const POST = route(async (req) => {
  const u = await requireUser();
  if (u.role === 'ADMIN') throw new HttpError(409, 'Admins cannot become sellers');
  const d = await body(req, onboard);
  const existing = await db.query.sellers.findFirst({ where: eq(schema.sellers.userId, u.id) });
  const values = { ...d, gstin: d.gstin || null, pan: d.pan || null };
  if (existing) {
    await db.update(schema.sellers).set({ ...values, status: existing.status === 'REJECTED' ? 'PENDING' : existing.status }).where(eq(schema.sellers.id, existing.id));
  } else {
    await db.insert(schema.sellers).values({ ...values, userId: u.id, status: 'PENDING' });
  }
  await db.update(schema.users).set({ role: 'SELLER' }).where(eq(schema.users.id, u.id));
  await setSessionCookie({ sub: u.id, role: 'SELLER', phone: u.phone });
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
