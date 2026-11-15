import { searchProducts, type SearchParams } from '@/server/catalog';
import { ok, route } from '@/server/http';

const num = (v: string | null) => (v == null || v === '' || isNaN(Number(v)) ? undefined : Number(v));

function parseSearch(sp: URLSearchParams): SearchParams {
  return {
    q: sp.get('q') || undefined,
    category: sp.get('category') || undefined,
    kind: sp.get('kind') || undefined,
    style: sp.get('style') || undefined,
    color: sp.get('color') || undefined,
    finishType: sp.get('finishType') || undefined,
    minPrice: num(sp.get('minPrice')) != null ? num(sp.get('minPrice'))! * 100 : undefined,
    maxPrice: num(sp.get('maxPrice')) != null ? num(sp.get('maxPrice'))! * 100 : undefined,
    maxWidth: num(sp.get('maxWidth')),
    maxDepth: num(sp.get('maxDepth')),
    inStock: sp.get('inStock') === '1',
    has3d: sp.get('has3d') === '1',
    sort: (sp.get('sort') as SearchParams['sort']) || undefined,
    page: num(sp.get('page')),
    pageSize: num(sp.get('pageSize')),
    ids: sp.get('ids')?.split(',').filter(Boolean),
  };
}

export const GET = route(async (req) => ok(await searchProducts(parseSearch(new URL(req.url).searchParams))));

export const dynamic = 'force-dynamic';
