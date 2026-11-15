import { asc } from 'drizzle-orm';
import { db, schema } from '@/server/db';
import { ok, route } from '@/server/http';

export const GET = route(async () => ok({ categories: await db.select().from(schema.categories).orderBy(asc(schema.categories.sort)) }));

export const dynamic = 'force-dynamic';
