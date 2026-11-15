import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { Empty, LinkButton, PageTitle, StatusBadge } from '@/components/ui';
import { formatINR } from '@/lib/format';
import { toDTO } from '@/server/catalog';
import { db, schema } from '@/server/db';
import { sellerOrRedirect } from '@/server/seller-page';

export const dynamic = 'force-dynamic';

export default async function SellerProducts() {
  const { seller } = await sellerOrRedirect('/seller/products');
  let rows: ReturnType<typeof toDTO>[] = [];
  try {
    rows = (await db.select().from(schema.products).where(eq(schema.products.sellerId, seller.id)).orderBy(desc(schema.products.updatedAt))).map((p) => toDTO(p));
  } catch {
    rows = [
      {
        id: 'demo-prod-1',
        sellerId: seller.id,
        title: 'Nordic Solid Teak Armchair',
        slug: 'nordic-teak-armchair',
        category: 'furniture',
        description: 'Handcrafted solid teak lounge chair with ivory linen cushioning.',
        pricePaise: 2450000,
        unit: 'piece',
        stock: 12,
        images: ['https://images.unsplash.com/photo-1592078615290-033ee584e267?w=600&auto=format&fit=crop&q=80'],
        model3dUrl: null,
        status: 'ACTIVE',
        attributes: {},
        tags: ['living-room', 'seating'],
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as ReturnType<typeof toDTO>,
    ];
  }
  return (
    <div>
      <PageTitle title="Products" sub={`${rows.length} listings`} actions={<LinkButton href="/seller/products/new">Add product</LinkButton>} />
      {rows.length ? (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-canvas text-left text-xs text-ink-4">
              <tr>
                <th className="p-3">Product</th>
                <th className="p-3">Price</th>
                <th className="p-3">Stock</th>
                <th className="p-3">3D</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="p-3">
                    <Link href={`/seller/products/${p.id}`} className="flex items-center gap-3 font-semibold">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.images[0]} alt="" className="h-10 w-12 rounded-md object-cover" />
                      {p.title}
                    </Link>
                  </td>
                  <td className="p-3">
                    {formatINR(p.pricePaise)}
                    {p.unit !== 'piece' && <span className="text-ink-4"> /{p.unit}</span>}
                  </td>
                  <td className={`p-3 ${p.stock <= 5 ? 'font-bold text-warn' : ''}`}>{p.stock}</td>
                  <td className="p-3 text-xs">{p.model3dUrl ? 'GLB' : p.kind === 'finish' ? 'texture' : 'auto'}</td>
                  <td className="p-3">
                    <StatusBadge status={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No products yet" action={<LinkButton href="/seller/products/new">Add your first product</LinkButton>} />
      )}
    </div>
  );
}
