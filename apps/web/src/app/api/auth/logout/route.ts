import { ok, route } from '@/server/http';
import { clearSessionCookie } from '@/server/session';

export const POST = route(async () => {
  clearSessionCookie();
  return ok({ ok: true });
});

export const dynamic = 'force-dynamic';
