import Link from 'next/link';
import { asc, isNull } from 'drizzle-orm';
import { STYLES } from '@gs/room-model';
import { ProductGrid } from '@/components/ProductCard';
import { searchProducts } from '@/server/catalog';
import { db, schema } from '@/server/db';

export const metadata = { title: 'Shop' };
export const dynamic = 'force-dynamic';

const CAT_ART: Record<string, string> = {
  furniture: '/img/sofa-wall.jpg',
  decor: '/img/golden.jpg',
  lighting: '/img/hero-evening.jpg',
  finishes: '/img/tv-wall.jpg',
};

const budgets = [
  {
    title: 'Under ₹5,000',
    subtitle: 'Small decor & essentials',
    min: 0,
    max: 5000,
    color: '#E7F0E5',
  },
  {
    title: 'Under ₹10,000',
    subtitle: 'Stylish everyday upgrades',
    min: 5000,
    max: 10000,
    color: '#D6E5D2',
  },
  {
    title: 'Under ₹25,000',
    subtitle: 'Furniture & statement pieces',
    min: 10000,
    max: 25000,
    color: '#BFD4BB',
  },
  {
    title: 'Under ₹50,000',
    subtitle: 'Premium home essentials',
    min: 25000,
    max: 50000,
    color: '#A5C0A0',
  },
  {
    title: 'Luxury Collection',
    subtitle: 'Premium designer furniture',
    min: 50000,
    max: 1000000,
    color: '#315C45',
  },
];

export default async function ShopHome() {
  const tops = await db
    .select()
    .from(schema.categories)
    .where(isNull(schema.categories.parentId))
    .orderBy(asc(schema.categories.sort));

  const subs = await db
    .select()
    .from(schema.categories)
    .orderBy(asc(schema.categories.sort));

  const [finishes, furniture] = await Promise.all([
    searchProducts({
      category: 'finishes',
      pageSize: 8,
      sort: 'rating',
    }),
    searchProducts({
      category: 'furniture',
      pageSize: 8,
      sort: 'rating',
    }),
  ]);

  return (
    <div className="min-h-screen bg-[#F6F7F1] text-[#243B2D]">

      {/* Shop Header */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">

        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="mb-2 inline-block rounded-full bg-[#E2EBDD] px-3 py-1 text-xs font-semibold uppercase tracking-widest text-[#45694E]">
              Curated for your home
            </span>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#254632] sm:text-5xl">
              Shop for your home
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-[#718071]">
              Discover thoughtfully selected furniture, decor and finishes.
              Every product has real dimensions, ready for your 3D room design.
            </p>
          </div>

          <form action="/shop/search" className="w-full sm:w-80">
            <input
              name="q"
              placeholder="Search furniture, decor..."
              aria-label="Search products"
              className="h-12 w-full rounded-xl border border-[#DCE4D8] bg-white px-4 text-sm outline-none transition focus:border-[#527B5B] focus:ring-2 focus:ring-[#DCEBDD]"
            />
          </form>
        </div>

        {/* Categories */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {tops.map((c) => (
            <Link
              key={c.id}
              href={`/shop/c/${c.slug}`}
              className="group relative overflow-hidden rounded-2xl border border-[#E3E8DF] bg-white shadow-sm"
            >
              <img
                src={CAT_ART[c.slug] ?? '/img/hero-day.jpg'}
                alt={c.name}
                className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105"
              />

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#14291D]/90 to-transparent p-4 pt-10">
                <span className="font-display text-lg font-bold text-white">
                  {c.name}
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Subcategories */}
        <div className="scrollbar-none -mx-4 mt-5 flex gap-2 overflow-x-auto px-4">
          {subs
            .filter((s) => s.parentId)
            .map((s) => (
              <Link
                key={s.id}
                href={`/shop/c/${s.slug}`}
                className="shrink-0 rounded-full border border-[#DCE4D8] bg-white px-4 py-2 text-sm font-medium text-[#45634C] transition hover:border-[#527B5B] hover:bg-[#E5EEDF]"
              >
                {s.name}
              </Link>
            ))}
        </div>

        {/* Shop by Budget */}
        <section className="mt-14">

          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#799078]">
                Find your perfect match
              </span>

              <h2 className="mt-2 font-display text-2xl font-extrabold text-[#254632] sm:text-3xl">
                Shop by budget
              </h2>

              <p className="mt-2 text-sm text-[#718071]">
                Beautiful interiors, made to fit your budget.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {budgets.map((budget, index) => (
              <Link
                key={budget.title}
                href={`/shop/search?minPrice=${budget.min}&maxPrice=${budget.max}`}
                className="group relative overflow-hidden rounded-2xl border border-[#DDE6D9] p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                style={{ backgroundColor: budget.color }}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/70 text-lg font-bold text-[#426448]">
                  ₹
                </div>

                <div className="mt-8">
                  <h3
                    className={`font-display text-xl font-extrabold ${
                      index === 4 ? 'text-white' : 'text-[#254632]'
                    }`}
                  >
                    {budget.title}
                  </h3>

                  <p
                    className={`mt-2 text-xs leading-5 ${
                      index === 4 ? 'text-white/80' : 'text-[#6A8069]'
                    }`}
                  >
                    {budget.subtitle}
                  </p>
                </div>

                <div
                  className={`mt-5 flex items-center justify-between text-sm font-semibold ${
                    index === 4 ? 'text-white' : 'text-[#45694E]'
                  }`}
                >
                  Explore
                  <span className="transition group-hover:translate-x-1">
                    →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Finishes */}
        <section className="mt-14">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#799078]">
                Elevate your interiors
              </span>

              <h2 className="mt-2 font-display text-2xl font-extrabold text-[#254632]">
                Walls, floors and ceilings
              </h2>
            </div>

            <Link
              href="/shop/c/finishes"
              className="rounded-full bg-[#E2EBDD] px-4 py-2 text-sm font-semibold text-[#45694E] transition hover:bg-[#D2E2CE]"
            >
              See all →
            </Link>
          </div>

          <ProductGrid items={finishes.items} />
        </section>

        {/* Furniture */}
        <section className="mt-14">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#799078]">
                Designed for comfort
              </span>

              <h2 className="mt-2 font-display text-2xl font-extrabold text-[#254632]">
                Furniture
              </h2>
            </div>

            <Link
              href="/shop/c/furniture"
              className="rounded-full bg-[#E2EBDD] px-4 py-2 text-sm font-semibold text-[#45694E] transition hover:bg-[#D2E2CE]"
            >
              See all →
            </Link>
          </div>

          <ProductGrid items={furniture.items} />
        </section>

        {/* Shop by Style */}
        <section className="mt-14">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#799078]">
            Find your aesthetic
          </span>

          <h2 className="mb-5 mt-2 font-display text-2xl font-extrabold text-[#254632]">
            Shop by style
          </h2>

          <div className="flex flex-wrap gap-3">
            {STYLES.map((s) => (
              <Link
                key={s.slug}
                href={`/shop/search?style=${s.slug}`}
                className="flex items-center gap-3 rounded-full border border-[#DCE4D8] bg-white py-2 pl-2 pr-4 text-sm font-semibold text-[#45634C] transition hover:border-[#527B5B] hover:bg-[#E7EFE3]"
              >
                <span className="flex h-7 w-11 overflow-hidden rounded-full">
                  {s.palette.slice(0, 3).map((c) => (
                    <span
                      key={c}
                      className="flex-1"
                      style={{ background: c }}
                    />
                  ))}
                </span>

                {s.name}
              </Link>
            ))}
          </div>
        </section>

        {/* Design CTA */}
        <div className="mt-14 overflow-hidden rounded-3xl bg-[#254632] p-7 text-white sm:p-10">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B9D0B4]">
              Design smarter
            </span>

            <h2 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">
              Not sure what fits your space?
            </h2>

            <p className="mt-3 text-sm leading-6 text-white/75">
              Put products into your room first. Design your room and
              calculate quantities according to your space.
            </p>

            <Link
              href="/design/new"
              className="mt-6 inline-flex items-center rounded-full bg-[#DCE9D5] px-6 py-3 text-sm font-bold text-[#254632] transition hover:bg-white"
            >
              Design your room →
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}  