import Link from 'next/link';
import { STYLES } from '@gs/room-model';
import { ProductGrid } from '@/components/ProductCard';
import { searchProducts } from '@/server/catalog';

export const dynamic = 'force-dynamic';

const STYLE_IMG: Record<string, string> = { 'modern-indian': '/img/style-modern-indian.jpg', japandi: '/img/style-japandi.jpg', luxe: '/img/style-luxe.jpg' };

export default async function Home() {
  const trending = await searchProducts({ pageSize: 8, sort: 'rating' });
  return (
    <div>
      <section className="mx-auto grid max-w-7xl gap-8 px-4 pb-10 pt-8 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:pt-14">
        <div className="flex flex-col gap-5">
          <span className="w-fit rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-dark">AI interior design + marketplace</span>
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">Design your home from its floor plan. Then buy every piece in it.</h1>
          <p className="max-w-xl text-[17px] text-ink-3">Upload a plan or a room photo. AI designs the whole room in 3D with real products, one wall, floor and ceiling at a time. Every louver, tile and sofa has a price and a quantity.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link href="/design/new" className="group flex flex-col gap-1 rounded-2xl border border-line bg-white p-4 hover:border-ink">
              <span className="text-xs font-bold uppercase tracking-wide text-brand">Design</span>
              <span className="font-display text-lg font-bold">Start from a floor plan →</span>
              <span className="text-sm text-ink-3">2D plan, 3D room, walls one by one, BOQ</span>
            </Link>
            <Link href="/shop" className="group flex flex-col gap-1 rounded-2xl border border-line bg-white p-4 hover:border-ink">
              <span className="text-xs font-bold uppercase tracking-wide text-brand">Shop</span>
              <span className="font-display text-lg font-bold">Browse the marketplace →</span>
              <span className="text-sm text-ink-3">Furniture, louvers, tiles, paint, lights</span>
            </Link>
          </div>
          <Link href="/studio" className="w-fit text-sm font-semibold text-ink-2 underline underline-offset-4">Or restyle a photo of your room with AI Studio</Link>
        </div>
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/hero-day.jpg" alt="Living room with walnut louvers, marble floor and cove ceiling designed in GharSaaman" className="w-full rounded-3xl object-cover shadow-xl" />
          <div className="absolute -bottom-5 left-4 right-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/95 p-3 text-sm shadow-lg sm:left-8 sm:right-auto">
            <span>
              <b>TV wall</b> · 17 walnut louver panels · <b>₹14,450</b>
            </span>
            <Link href="/share/demo-living" className="font-semibold text-brand">Open this design →</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h2 className="mb-6 font-display text-2xl font-extrabold">How it works</h2>
        <ol className="grid gap-4 md:grid-cols-4">
          {[
            ['Floor plan', 'Upload a plan (we find walls, doors and windows), pick a template, or draw rooms.'],
            ['AI designs the room', 'Pick a style and budget. Finishes for every wall, floor and ceiling plus furniture that fits.'],
            ['Edit one surface at a time', 'Swap the TV wall to charcoal louvers, keep the old floor, drag the sofa. See the whole room again.'],
            ['Shop the room', 'One tap puts every item in your cart with exact quantities: panels, tile boxes, litres.'],
          ].map(([t, b], i) => (
            <li key={t} className="rounded-2xl border border-line p-5">
              <span className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
              <div className="font-display font-bold">{t}</div>
              <p className="mt-1 text-sm text-ink-3">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-2xl font-extrabold">Start from a style</h2>
          <Link href="/design/new" className="text-sm font-semibold text-brand">Design my room →</Link>
        </div>
        <div className="scrollbar-none -mx-4 flex gap-4 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-4">
          {STYLES.map((s) => (
            <Link key={s.slug} href={`/design/new?style=${s.slug}`} className="w-60 shrink-0 sm:w-auto">
              {STYLE_IMG[s.slug] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={STYLE_IMG[s.slug]} alt={s.name} className="aspect-[4/3] w-full rounded-2xl object-cover" />
              ) : (
                <div className="flex aspect-[4/3] w-full overflow-hidden rounded-2xl">
                  {s.palette.map((c) => (
                    <span key={c} className="flex-1" style={{ background: c }} />
                  ))}
                </div>
              )}
              <div className="mt-2 font-semibold">{s.name}</div>
              <div className="text-sm text-ink-3">{s.blurb}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-2xl font-extrabold">Popular in the shop</h2>
          <Link href="/shop" className="text-sm font-semibold text-brand">See all →</Link>
        </div>
        <ProductGrid items={trending.items} />
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl bg-ink p-8 text-white">
            <div className="text-xs font-bold uppercase tracking-wide text-[#F4B79B]">For interior designers</div>
            <div className="mt-2 font-display text-2xl font-extrabold">Clients, options, BOQ and proposals in one place</div>
            <p className="mt-2 text-sm text-white/70">Share a 3D link, collect comments, export a BOQ as CSV and send a proposal your client can accept.</p>
            <Link href="/pro" className="mt-5 inline-block rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-ink">Open Pro workspace</Link>
          </div>
          <div className="rounded-3xl bg-brand-soft p-8">
            <div className="text-xs font-bold uppercase tracking-wide text-brand">For sellers</div>
            <div className="mt-2 font-display text-2xl font-extrabold">Sell furniture and finishes that show up inside designs</div>
            <p className="mt-2 text-sm text-ink-3">List with dimensions and coverage, upload a 3D model for AR, and get orders straight from AI designs.</p>
            <Link href="/seller" className="mt-5 inline-block rounded-[10px] bg-ink px-4 py-2 text-sm font-semibold text-white">Start selling</Link>
          </div>
        </div>
      </section>
      <footer className="border-t border-line py-8 text-center text-xs text-ink-4">© {new Date().getFullYear()} GharSaaman Studio · Prices include GST</footer>
    </div>
  );
}
