import { eq } from 'drizzle-orm';
import { db, schema } from '@/server/db';
import { productThumbSvg } from '@/server/thumbs';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const p = await db.query.products.findFirst({ where: eq(schema.products.id, params.id) });
  if (!p) return new Response('Not found', { status: 404 });
  return new Response(productThumbSvg(p), { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=3600' } });
}

export const dynamic = 'force-dynamic';
