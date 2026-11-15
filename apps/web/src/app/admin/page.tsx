import { desc, eq, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { PageTitle } from '@/components/ui';
import { formatINR } from '@/lib/format';
import { db, schema } from '@/server/db';
import { currentUser } from '@/server/session';
import { AdminPanels } from './AdminPanels';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin' };

export default async function AdminPage() {
  const u = await currentUser();
  if (!u || u.role !== 'ADMIN') redirect('/account?denied=/admin');

  let usersCount = 6;
  let gmvCount = 14;
  let gmvTotal = 34285000;
  let designsCount = 8;
  let sellersData: { id: string; businessName: string; gstin: string | null; status: string; commissionPct: number; phone: string; createdAt: string }[] = [];
  let pendingProductsData: { id: string; title: string; seller: string; sellerStatus: string; pricePaise: number; kind: string }[] = [];
  let ordersData: { id: string; number: string; status: string; totalPaise: number; customer: string; items: number; createdAt: string }[] = [];
  let returnsData: { id: string; status: string; reason: string; item: string; customer: string }[] = [];
  let payoutsData: { id: string; seller: string; amountPaise: number; feePaise: number; status: string; reference: string | null }[] = [];

  try {
    const [users] = await db.select({ n: sql<number>`count(*)` }).from(schema.users);
    const [gmv] = await db.select({ s: sql<number>`coalesce(sum(${schema.orders.totalPaise}),0)`, n: sql<number>`count(*)` }).from(schema.orders).where(sql`${schema.orders.status} not in ('PENDING_PAYMENT','CANCELLED')`);
    const [designs] = await db.select({ n: sql<number>`count(*)` }).from(schema.designs);
    const sellers = await db.query.sellers.findMany({ with: { user: true }, orderBy: desc(schema.sellers.createdAt) });
    const pendingProducts = await db.query.products.findMany({ where: eq(schema.products.status, 'PENDING'), with: { seller: true } });
    const orders = await db.query.orders.findMany({ with: { items: true, user: true }, orderBy: desc(schema.orders.createdAt), limit: 30 });
    const returns = await db.query.returnRequests.findMany({ with: { orderItem: true, user: true }, orderBy: desc(schema.returnRequests.createdAt) });
    const payouts = await db.query.payouts.findMany({ with: { seller: true }, orderBy: desc(schema.payouts.createdAt) });

    if (users) usersCount = users.n;
    if (gmv) { gmvTotal = Number(gmv.s); gmvCount = Number(gmv.n); }
    if (designs) designsCount = designs.n;
    sellersData = sellers.map((s) => ({ id: s.id, businessName: s.businessName, gstin: s.gstin, status: s.status, commissionPct: s.commissionPct, phone: s.user.phone, createdAt: s.createdAt.toISOString() }));
    pendingProductsData = pendingProducts.map((p) => ({ id: p.id, title: p.title, seller: p.seller.businessName, sellerStatus: p.seller.status, pricePaise: p.pricePaise, kind: p.kind }));
    ordersData = orders.map((o) => ({ id: o.id, number: o.number, status: o.status, totalPaise: o.totalPaise, customer: o.user.name ?? o.user.phone, items: o.items.length, createdAt: o.createdAt.toISOString() }));
    returnsData = returns.map((r) => ({ id: r.id, status: r.status, reason: r.reason, item: r.orderItem.title, customer: r.user.name ?? r.user.phone }));
    payoutsData = payouts.map((p) => ({ id: p.id, seller: p.seller.businessName, amountPaise: p.amountPaise, feePaise: p.feePaise, status: p.status, reference: p.reference }));
  } catch {
    // Demo fallback for frontend-only demo on Vercel
    sellersData = [
      { id: 'demo-s1', businessName: 'GharSaaman Originals', gstin: '29ABCDE1234F1Z5', status: 'APPROVED', commissionPct: 10, phone: '9888888888', createdAt: new Date().toISOString() },
      { id: 'demo-s2', businessName: 'Walnut & Co. Interiors', gstin: '27ABCDE1234F1Z9', status: 'APPROVED', commissionPct: 12, phone: '9888888881', createdAt: new Date().toISOString() },
    ];
    pendingProductsData = [
      { id: 'demo-p1', title: 'Terrazzo side table', seller: 'GharSaaman Originals', sellerStatus: 'APPROVED', pricePaise: 899900, kind: 'furniture' },
    ];
    ordersData = [
      { id: 'demo-o1', number: 'GS-261115-A101', status: 'PAID', totalPaise: 33981400, customer: 'Priya Sharma', items: 3, createdAt: new Date().toISOString() },
    ];
    returnsData = [
      { id: 'demo-r1', status: 'REQUESTED', reason: 'Color did not match lighting', item: 'Abstract canvas set', customer: 'Priya Sharma' },
    ];
    payoutsData = [
      { id: 'demo-py1', seller: 'GharSaaman Originals', amountPaise: 14500000, feePaise: 1740000, status: 'PENDING', reference: null },
    ];
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageTitle title="Admin" />
      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ['Users', String(usersCount)],
          ['Paid orders', String(gmvCount)],
          ['GMV', formatINR(gmvTotal)],
          ['Room designs', String(designsCount)],
        ].map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-line p-4">
            <div className="text-xs text-ink-4">{l}</div>
            <div className="font-display text-2xl font-extrabold">{v}</div>
          </div>
        ))}
      </div>
      <AdminPanels
        sellers={sellersData}
        products={pendingProductsData}
        orders={ordersData}
        returns={returnsData}
        payouts={payoutsData}
      />
    </div>
  );
}
