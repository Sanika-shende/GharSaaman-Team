import { searchProducts } from '@/server/catalog';
import { ok, route } from '@/server/http';

/** Full approved catalogue for the design editors (finishes + furniture), compact. */
export const GET = route(async () => {
  const all = [];
  for (let page = 1; ; page++) {
    const r = await searchProducts({ page, pageSize: 100 });
    all.push(...r.items);
    if (page * 100 >= r.total) break;
  }
  return ok({ products: all }, { headers: { 'cache-control': 'private, max-age=60' } });
});

export const dynamic = 'force-dynamic';
