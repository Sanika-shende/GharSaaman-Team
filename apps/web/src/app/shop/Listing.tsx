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

export async function Listing({ title, sub, params, sp, basePath }: { title: string; sub?: string; params: SearchParams; sp: Record<string, string | undefined>; basePath: string }) {
  const r = await searchProducts(params);
  const pages = Math.ceil(r.total / r.pageSize);
  const qs = (page: number) => {
    const u = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
    u.set('page', String(page));
    return `${basePath}?${u}`;
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-1 text-sm text-ink-4">
        <Link href="/shop">Shop</Link> / {title}
      </div>
      <h1 className="font-display text-3xl font-extrabold">{title}</h1>
      {sub && <p className="text-sm text-ink-3">{sub}</p>}
      <div className="mt-6 grid gap-8 lg:grid-cols-[240px_1fr]">
        <Filters facets={{ colors: Object.keys(r.facets.colors), styles: STYLES.filter((s) => r.facets.styles[s.slug]).map((s) => ({ slug: s.slug, name: s.name })) }} total={r.total} />
        <div>
          {r.items.length ? <ProductGrid items={r.items} /> : <Empty title="Nothing matches yet" body="Try removing a filter, or search for something broader." />}
          {pages > 1 && (
            <nav className="mt-8 flex justify-center gap-2" aria-label="Pages">
              {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                <Link key={p} href={qs(p)} className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold ${p === r.page ? 'bg-ink text-white' : 'border border-line-2'}`}>
                  {p}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
