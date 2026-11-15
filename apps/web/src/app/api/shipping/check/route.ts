import { checkServiceability } from '@/server/adapters/shipping';
import { ok, route } from '@/server/http';

export const GET = route(async (req) => {
  const sp = new URL(req.url).searchParams;
  const r = await checkServiceability(sp.get('from') || '560038', sp.get('pincode') || '');
  return ok(r);
});

export const dynamic = 'force-dynamic';
