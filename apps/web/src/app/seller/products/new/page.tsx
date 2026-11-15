import { asc } from 'drizzle-orm';
import { db, schema } from '@/server/db';
import { sellerOrRedirect } from '@/server/seller-page';
import { ProductForm } from '../ProductForm';

export const dynamic = 'force-dynamic';

export default async function NewProduct() {
  await sellerOrRedirect('/seller/products/new');
  const cats = await db.select().from(schema.categories).orderBy(asc(schema.categories.sort));
  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-extrabold">Add product</h1>
      <ProductForm categories={cats.filter((c) => c.parentId || c.slug === 'lighting')} />
    </div>
  );
}
