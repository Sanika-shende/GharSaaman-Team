import Link from 'next/link';
import { STYLES } from '@gs/room-model';
import { ProductGrid } from '@/components/ProductCard';
import { Empty } from '@/components/ui';
import { searchProducts, type SearchParams } from '@/server/catalog';
import { Filters } from './Filters';

const n = (v?: string) => (v && !isNaN(Number(v)) ? Number(v) : undefined);

export function paramsFrom(sp: Record<string, string | undefined>): SearchParams {
  return {
    q: sp.q,
    style: sp.style,
    color: sp.color,
    finishType: sp.finishType,
    minPrice: n(sp.minPrice) != null ? n(sp.minPrice)! * 100 : undefined,
    maxPrice: n(sp.maxPrice) != null ? n(sp.maxPrice)! * 100 : undefined,
    maxWidth: n(sp.maxWidth),
    maxDepth: n(sp.maxDepth),
    inStock: sp.inStock === '1',
    sort: sp.sort as SearchParams['sort'],
    page: n(sp.page),
    pageSize: 24,
  };
}

export async function Listing({
  title,
  sub,
  params,
  sp,
  basePath,
}: {
  title: string;
  sub?: string;
  params: SearchParams;
  sp: Record<string, string | undefined>;
  basePath: string;
}) {
  const r = await searchProducts(params);
  const pages = Math.ceil(r.total / r.pageSize);

  const qs = (page: number) => {
    const u = new URLSearchParams(
      Object.entries(sp).filter(([, v]) => v) as [string, string][]
    );
    u.set('page', String(page));
    return `${basePath}?${u}`;
  };

  return (
    <main className="min-h-screen bg-[#DCE8DE]">
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-10">

        <div className="mb-8 flex items-center gap-2 text-sm text-[#526B59]">
          <Link href="/shop" className="transition-colors hover:text-[#173D2B]">
            Shop
          </Link>
          <span>/</span>
          <span className="font-medium text-[#173D2B]">{title}</span>
        </div>

        <div className="mb-10 flex flex-wrap items-end justify-between gap-5 border-b border-[#B5CBB9] pb-8">
          <div>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.28em] text-[#8C754D]">
              THE GHARSAAMAN COLLECTION
            </p>

            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#102F22] sm:text-5xl">
              {title}
            </h1>

            {sub && (
              <p className="mt-3 max-w-xl text-sm leading-6 text-[#526B59] sm:text-base">
                {sub}
              </p>
            )}
          </div>

          <div className="rounded-full border border-[#315B42] bg-[#102F22] px-5 py-2.5 text-sm font-medium text-white shadow-sm">
            <span className="font-semibold">{r.total}</span> Products
          </div>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[250px_minmax(0,1fr)]">

          <aside className="h-fit rounded-2xl border border-[#315B42] bg-[#102F22] p-5 shadow-xl">
            <div className="mb-6 border-b border-[#526B59] pb-5">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white">
                PERSONALISE
              </p>

              <h2 className="text-lg font-semibold text-white">
                Refine Selection
              </h2>

              <p className="mt-1 text-xs leading-5 text-white">
                Discover products that match your style.
              </p>
            </div>

            <Filters
              facets={{
                colors: Object.keys(r.facets.colors),
                styles: STYLES.filter((s) => r.facets.styles[s.slug]).map(
                  (s) => ({ slug: s.slug, name: s.name })
                ),
              }}
              total={r.total}
            />
          </aside>

          <section className="min-w-0">

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[#102F22]">
                  Explore Products
                </h2>
                <p className="mt-1 text-xs text-[#526B59]">
                  Thoughtfully selected for your home
                </p>
              </div>

              <p className="rounded-full bg-[#C8D9CB] px-4 py-2 text-xs font-medium text-[#173D2B]">
                Showing {r.items.length} of {r.total} products
              </p>
            </div>

            {r.items.length ? (
              <ProductGrid items={r.items} />
            ) : (
              <div className="rounded-2xl border border-[#B5CBB9] bg-[#C8D9CB] p-10 text-center shadow-sm">
                <Empty
                  title="Nothing matches yet"
                  body="Try removing a filter, or search for something broader."
                />
              </div>
            )}

            {pages > 1 && (
              <nav
                className="mt-12 flex flex-wrap justify-center gap-2"
                aria-label="Pages"
              >
                {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                  <Link
                    key={p}
                    href={qs(p)}
                    aria-current={p === r.page ? 'page' : undefined}
                    className={`flex h-10 min-w-10 items-center justify-center rounded-xl px-3 text-sm font-semibold transition-all ${
                      p === r.page
                        ? 'bg-[#173D2B] text-white shadow-md'
                        : 'border border-[#B5CBB9] bg-[#C8D9CB] text-[#173D2B] hover:border-[#173D2B] hover:bg-[#B5CBB9]'
                    }`}
                  >
                    {p}
                  </Link>
                ))}
              </nav>
            )}
          </section>
        </div>

        <div className="mt-16 border-t border-[#B5CBB9] pt-7 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#8C754D]">
            GHARSAAMAN
          </p>
          <p className="mt-2 text-xs text-[#526B59]">
            Thoughtful spaces. Beautiful living.
          </p>
        </div>

      </div>
    </main>
  );
}