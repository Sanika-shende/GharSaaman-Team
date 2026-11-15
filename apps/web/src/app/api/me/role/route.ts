import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/server/db';
import { body, HttpError, ok, route } from '@/server/http';
import { requireUser, setSessionCookie } from '@/server/session';

/** Customers can switch on the designer workspace for themselves. */
export const POST = route(async (req) => {
  const u = await requireUser();
  const { role } = await body(req, z.object({ role: z.enum(['CUSTOMER', 'DESIGNER']) }));
  if (u.role === 'ADMIN' || u.role === 'SELLER') throw new HttpError(409, 'Your account type cannot be switched here');
  await db.update(schema.users).set({ role }).where(eq(schema.users.id, u.id));
  await setSessionCookie({ sub: u.id, role, phone: u.phone });
  return ok({ role });
});

export const dynamic = 'force-dynamic';
