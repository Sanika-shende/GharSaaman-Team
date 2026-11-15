import { z } from 'zod';
import { getCartId } from '@/server/cart';
import { body, ok, route } from '@/server/http';
import { verifyOtp } from '@/server/otp';
import { setSessionCookie } from '@/server/session';

export const POST = route(async (req) => {
  const { phone, code } = await body(req, z.object({ phone: z.string(), code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') }));
  const { user, isNew } = await verifyOtp(phone, code);
  await setSessionCookie({ sub: user.id, role: user.role, phone: user.phone });
  // Adopt any guest cart from before login (getCartId merges on first call with a session).
  try {
    await getCartId(false);
  } catch {
    /* session cookie is only visible on the next request */
  }
  return ok({ user: { id: user.id, name: user.name, role: user.role, phone: user.phone }, isNew });
});

export const dynamic = 'force-dynamic';
