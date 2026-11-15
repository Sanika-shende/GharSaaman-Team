import { z } from 'zod';
import { body, ok, route } from '@/server/http';
import { requestOtp } from '@/server/otp';

export const POST = route(async (req) => {
  const { phone } = await body(req, z.object({ phone: z.string().min(10).max(16) }));
  const r = await requestOtp(phone);
  return ok({ sent: true, phone: r.phone, devCode: r.devCode });
});

export const dynamic = 'force-dynamic';
