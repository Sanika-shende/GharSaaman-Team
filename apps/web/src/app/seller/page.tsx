import Link from 'next/link';
import { and, eq, lte, sql } from 'drizzle-orm';
import { LinkButton, PageTitle, StatusBadge } from '@/components/ui';
import { formatINR } from '@/lib/format';
import { db, schema } from '@/server/db';
import { sellerOrRedirect } from '@/server/seller-page';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Seller hub' };

export default async function SellerDashboard() {
  const { seller } = await sellerOrRedirect('/seller');
  let live = 18;
  let pending = 2;
  let toPackCount = 3;
  let revPaise = 24800000;
  let low: { id: string; title: string; stock: number }[] = [];

  try {
    const count = async (status: string) => Number((await db.select({ n: sql<number>`count(*)` }).from(schema.products).where(and(eq(schema.products.sellerId, seller.id), eq(schema.products.status, status as never))))[0].n);
    const [liveCount, pendingCount, toPack] = await Promise.all([
      count('APPROVED'),
      count('PENDING'),
      db.select({ n: sql<number>`count(*)` }).from(schema.orderItems).innerJoin(schema.orders, eq(schema.orders.id, schema.orderItems.orderId)).where(and(eq(schema.orderItems.sellerId, seller.id), eq(schema.orderItems.status, 'PLACED'), sql`${schema.orders.status} != 'PENDING_PAYMENT'`)),
    ]);
    const [rev] = await db.select({ s: sql<number>`coalesce(sum(${schema.orderItems.amountPaise}),0)` }).from(schema.orderItems).where(and(eq(schema.orderItems.sellerId, seller.id), eq(schema.orderItems.status, 'DELIVERED')));
    const lowRows = await db.select().from(schema.products).where(and(eq(schema.products.sellerId, seller.id), lte(schema.products.stock, 5), eq(schema.products.status, 'APPROVED')));

    live = liveCount;
    pending = pendingCount;
    toPackCount = Number(toPack[0]?.n ?? 0);
    revPaise = Number(rev?.s ?? 0);
    low = lowRows.map((p) => ({ id: p.id, title: p.title, stock: p.stock }));
  } catch {
    // Demo fallback for frontend-only demo on Vercel
    low = [
      { id: 'demo-p-low-1', title: 'Walnut fluted louver panel', stock: 4 },
      { id: 'demo-p-low-2', title: 'Statuario marble cladding', stock: 2 },
    ];
  }

  return (
    <div>
      <PageTitle title={seller.businessName} sub={<span className="inline-flex items-center gap-2">Account <StatusBadge status={seller.status} /> · commission {seller.commissionPct}%</span>} actions={<LinkButton href="/seller/products/new">Add product</LinkButton>} />
      {seller.status === 'PENDING' && <div className="mb-6 rounded-xl bg-[#FFFAEB] p-4 text-sm">Your account is being reviewed. You can add products now; they go live once we approve you.</div>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ['Live products', live, '/seller/products'],
          ['Awaiting approval', pending, '/seller/products'],
          ['Items to pack', toPackCount, '/seller/orders'],
          ['Delivered sales', formatINR(revPaise), '/seller/payouts'],
        ].map(([l, v, h]) => (
          <Link key={String(l)} href={String(h)} className="rounded-2xl border border-line p-4 hover:border-ink">
            <div className="text-xs text-ink-4">{l}</div>
            <div className="font-display text-2xl font-extrabold">{v}</div>
          </Link>
        ))}
      </div>
      <h2 className="mb-3 mt-8 font-display text-lg font-bold">Low stock</h2>
      {low.length ? (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {low.map((p) => (
            <li key={p.id} className="flex justify-between p-3 text-sm">
              <Link href={`/seller/products/${p.id}`} className="font-semibold">
                {p.title}
              </Link>
              <span className={p.stock === 0 ? 'font-bold text-bad' : 'text-warn'}>{p.stock} left</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-4">All good.</p>
      )}
      <div className="mt-8 rounded-2xl bg-canvas p-5 text-sm text-ink-2">
        <b>Tip:</b> products with accurate dimensions (and a GLB 3D model) are placed into AI room designs, which is where most orders come from. Finishes need a coverage rule so we can work out quantities.
      </div>
    </div>
  );
}
