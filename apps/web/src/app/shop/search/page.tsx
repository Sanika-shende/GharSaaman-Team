import { styleBySlug } from '@gs/room-model';
import { Listing, paramsFrom } from '../Listing';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Search' };

export default function SearchPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const title = searchParams.q ? `Results for “${searchParams.q}”` : searchParams.style ? `${styleBySlug(searchParams.style).name} picks` : 'All products';
  return <Listing title={title} params={paramsFrom(searchParams)} sp={searchParams} basePath="/shop/search" />;
}
