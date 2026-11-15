import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { db, schema } from '@/server/db';
import { Listing, paramsFrom } from '../../Listing';

export const dynamic = 'force-dynamic';

export default async function CategoryPage({ params, searchParams }: { params: { slug: string }; searchParams: Record<string, string | undefined> }) {
  const cat = await db.query.categories.findFirst({ where: eq(schema.categories.slug, params.slug) });
  if (!cat) notFound();
  return <Listing title={cat.name} params={{ ...paramsFrom(searchParams), category: cat.slug }} sp={searchParams} basePath={`/shop/c/${cat.slug}`} sub={cat.kind === 'finish' ? 'Sold by area. Use the calculator on each product, or design the room to get exact quantities.' : undefined} />;
}
