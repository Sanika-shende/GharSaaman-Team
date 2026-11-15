import { aiHealth } from '@/server/adapters/ai';
import { ok, route } from '@/server/http';

export const GET = route(async () => ok(await aiHealth()));

export const dynamic = 'force-dynamic';
