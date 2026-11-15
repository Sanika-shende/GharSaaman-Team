import Link from 'next/link';
import { asc, isNull } from 'drizzle-orm';
import { STYLES } from '@gs/room-model';
import { ProductGrid } from '@/components/ProductCard';
import { searchProducts } from '@/server/catalog';
import { db, schema } from '@/server/db';

export const metadata = { title: 'Shop' };
export const dynamic = 'force-dynamic';

const CAT_ART: Record<string, string> = { furniture: '/img/sofa-wall.jpg', decor: '/img/golden.jpg', lighting: '/img/hero-evening.jpg', finishes: '/img/tv-wall.jpg' };

export default async function ShopHome() {
  const tops = await db.select().from(schema.categories).where(isNull(schema.categories.parentId)).orderBy(asc(schema.categories.sort));
  const subs = await db.select().from(schema.categories).orderBy(asc(schema.categories.sort));
  const [finishes, furniture] = await Promise.all([searchProducts({ category: 'finishes', pageSize: 8, sort: 'rating' }), searchProducts({ category: 'furniture', pageSize: 8, sort: 'rating' })]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Shop for your home</h1>
          <p className="text-sm text-ink-3">Every product has real dimensions, so it can go straight into a 3D design.</p>
        </div>
        <form action="/shop/search" className="w-full sm:w-80 md:hidden">
          <input name="q" placeholder="Search products" className="h-10 w-full rounded-[10px] border border-line-2 px-3 text-sm" aria-label="Search products" />
        </form>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tops.map((c) => (
          <Link key={c.id} href={`/shop/c/${c.slug}`} className="group relative overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={CAT_ART[c.slug] ?? '/img/hero-day.jpg'} alt="" className="aspect-[4/3] w-full object-cover transition-transform group-hover:scale-105" />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 font-display text-lg font-bold text-white">{c.name}</span>
          </Link>
        ))}
      </div>
      <div className="scrollbar-none -mx-4 mt-5 flex gap-2 overflow-x-auto px-4">
        {subs
          .filter((s) => s.parentId)
          .map((s) => (
            <Link key={s.id} href={`/shop/c/${s.slug}`} className="shrink-0 rounded-full border border-line-2 px-3 py-1.5 text-sm font-medium text-ink-2 hover:border-ink">
              {s.name}
            </Link>
          ))}
      </div>

      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-xl font-extrabold">Walls, floors and ceilings</h2>
          <Link href="/shop/c/finishes" className="text-sm font-semibold text-brand">See all →</Link>
        </div>
        <ProductGrid items={finishes.items} />
      </section>
      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-xl font-extrabold">Furniture</h2>
          <Link href="/shop/c/furniture" className="text-sm font-semibold text-brand">See all →</Link>
        </div>
        <ProductGrid items={furniture.items} />
      </section>
      <section className="mt-10">
        <h2 className="mb-4 font-display text-xl font-extrabold">Shop by style</h2>
        <div className="flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <Link key={s.slug} href={`/shop/search?style=${s.slug}`} className="flex items-center gap-2 rounded-full border border-line-2 py-1.5 pl-1.5 pr-3 text-sm font-semibold">
              <span className="flex h-6 w-10 overflow-hidden rounded-full">
                {s.palette.slice(0, 3).map((c) => (
                  <span key={c} className="flex-1" style={{ background: c }} />
                ))}
              </span>
              {s.name}
            </Link>
          ))}
        </div>
      </section>
      <div className="mt-12 rounded-2xl bg-canvas p-6 text-sm">
        <b>Not sure what fits?</b> Put products into a room first.{' '}
        <Link href="/design/new" className="font-semibold text-brand">
          Design your room
        </Link>{' '}
        and we will calculate quantities for you.
      </div>
    </div>
  );
}
