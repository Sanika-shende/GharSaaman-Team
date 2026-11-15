import { and, asc, eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { StatusBadge } from '@/components/ui';
import { toDTO } from '@/server/catalog';
import { db, schema } from '@/server/db';
import { sellerOrRedirect } from '@/server/seller-page';
import { ProductForm } from '../ProductForm';

export const dynamic = 'force-dynamic';

export default async function EditProduct({ params }: { params: { id: string } }) {
  const { seller } = await sellerOrRedirect(`/seller/products/${params.id}`);
  const p = await db.query.products.findFirst({ where: and(eq(schema.products.id, params.id), eq(schema.products.sellerId, seller.id)) });
  if (!p) notFound();
  const cats = await db.select().from(schema.categories).orderBy(asc(schema.categories.sort));
  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <h1 className="font-display text-2xl font-extrabold">{p.title}</h1>
        <StatusBadge status={p.status} />
      </div>
      <ProductForm categories={cats.filter((c) => c.parentId || c.slug === 'lighting')} product={toDTO(p)} />
    </div>
  );
}
