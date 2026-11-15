import { desc, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { ProductGrid } from '@/components/ProductCard';
import { Empty, LinkButton } from '@/components/ui';
import { toDTO } from '@/server/catalog';
import { db, schema } from '@/server/db';
import { currentUser } from '@/server/session';

export const metadata = { title: 'Wishlist' };
export const dynamic = 'force-dynamic';

export default async function WishlistPage() {
  const u = await currentUser();
  if (!u) redirect('/login?next=/wishlist');
  const rows = await db.query.wishlistItems.findMany({ where: eq(schema.wishlistItems.userId, u.id), with: { product: true }, orderBy: desc(schema.wishlistItems.createdAt) });
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 font-display text-3xl font-extrabold">Saved for later</h1>
      {rows.length ? <ProductGrid items={rows.map((r) => toDTO(r.product))} /> : <Empty title="Nothing saved yet" body="Tap Save on any product to keep it here." action={<LinkButton href="/shop">Browse shop</LinkButton>} />}
    </div>
  );
}
