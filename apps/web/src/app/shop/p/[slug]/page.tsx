import Link from 'next/link';
import { and, eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { AddToCart } from '@/components/AddToCart';
import { ProductGrid } from '@/components/ProductCard';
import { Price, Stars } from '@/components/ui';
import { WishlistButton } from '@/components/WishlistButton';
import { getProductBySlug, searchProducts } from '@/server/catalog';
import { db, schema } from '@/server/db';
import { getSession } from '@/server/session';
import { Gallery } from './Gallery';
import { PincodeCheck } from './PincodeCheck';
import { Reviews } from './Reviews';
import { TryInRoom } from './TryInRoom';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const p = await getProductBySlug(params.slug);
  return { title: p?.title ?? 'Product' };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const p = await getProductBySlug(params.slug);
  if (!p || p.status !== 'APPROVED') notFound();
  const s = await getSession();
  const wished = s ? !!(await db.query.wishlistItems.findFirst({ where: and(eq(schema.wishlistItems.userId, s.sub), eq(schema.wishlistItems.productId, p.id)) })) : false;
  const seller = await db.query.sellers.findFirst({ where: eq(schema.sellers.id, p.sellerId) });
  const similar = (await searchProducts({ category: p.categorySlug, pageSize: 5 })).items.filter((x) => x.id !== p.id).slice(0, 4);
  const specs: [string, string][] = [
    ...(p.kind !== 'finish' || p.width ? ([['Dimensions', `${p.width} W × ${p.depth} D × ${p.height} H cm`]] as [string, string][]) : []),
    ...(p.material ? ([['Material', p.material]] as [string, string][]) : []),
    ...(p.coverage?.sqftPerUnit ? ([['Coverage', `${p.coverage.sqftPerUnit} sq ft per ${p.unit}${p.coverage.coats ? ` per coat (${p.coverage.coats} coats recommended)` : ''}`]] as [string, string][]) : []),
    ...(p.coverage?.panelWidthCm ? ([['Panel size', `${p.coverage.panelWidthCm} × ${p.coverage.panelHeightCm} cm`]] as [string, string][]) : []),
    ...(p.coverage?.labourPerSqftPaise ? ([['Installation', `about ₹${p.coverage.labourPerSqftPaise / 100} per sq ft`]] as [string, string][]) : []),
    ['Dispatch', `in ${p.leadTimeDays} days`],
    ['Sold by', seller?.businessName ?? ''],
  ];
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-4 text-sm text-ink-4">
        <Link href="/shop">Shop</Link> / <Link href={`/shop/c/${p.categorySlug}`}>{p.categoryName}</Link>
      </div>
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <Gallery p={{ id: p.id, title: p.title, shape: p.shape, width: p.width, depth: p.depth, height: p.height, color: p.color, model3dUrl: p.model3dUrl, usdzUrl: p.usdzUrl, material: p.material, kind: p.kind }} images={p.images} />
        <div className="flex flex-col gap-5">
          <div>
            <div className="text-sm font-semibold text-ink-3">{p.brand}</div>
            <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{p.title}</h1>
            {p.ratingCount > 0 && (
              <a href="#reviews" className="mt-1 inline-block">
                <Stars value={p.ratingAvg} count={p.ratingCount} />
              </a>
            )}
          </div>
          <Price paise={p.pricePaise} mrp={p.mrpPaise} unit={p.unit} className="text-2xl" />
          <p className="text-xs text-ink-4">Inclusive of GST. {p.stock > 0 ? `${p.stock} in stock.` : 'Out of stock.'}</p>
          <AddToCart product={p} />
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <WishlistButton productId={p.id} initial={wished} />
            <TryInRoom productId={p.id} isFinish={p.kind === 'finish'} loggedIn={!!s} />
          </div>
          <PincodeCheck from={seller?.pickupPincode ?? '560038'} />
          <div className="rounded-2xl border border-line">
            {specs.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line px-4 py-2.5 text-sm last:border-0">
                <span className="text-ink-3">{k}</span>
                <span className="text-right font-medium">{v}</span>
              </div>
            ))}
          </div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink-2">{p.description}</p>
        </div>
      </div>
      <Reviews productId={p.id} loggedIn={!!s} />
      {similar.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 font-display text-xl font-extrabold">You may also like</h2>
          <ProductGrid items={similar} />
        </section>
      )}
    </div>
  );
}
