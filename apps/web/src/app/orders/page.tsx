import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { Empty, LinkButton, StatusBadge } from '@/components/ui';
import { dateLabel, formatINR } from '@/lib/format';
import { db, schema } from '@/server/db';
import { currentUser } from '@/server/session';

export const metadata = { title: 'Orders' };
export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  const u = await currentUser();
  if (!u) redirect('/login?next=/orders');
  const orders = await db.query.orders.findMany({ where: eq(schema.orders.userId, u.id), with: { items: true }, orderBy: desc(schema.orders.createdAt) });
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 font-display text-3xl font-extrabold">Your orders</h1>
      {orders.length ? (
        <div className="flex flex-col gap-3">
          {orders.map((o) => (
            <Link key={o.id} href={`/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-4 hover:border-ink">
              <div>
                <div className="font-semibold">{o.number}</div>
                <div className="text-sm text-ink-3">
                  {dateLabel(o.createdAt)} · {o.items.length} item{o.items.length > 1 ? 's' : ''} · {o.items.slice(0, 2).map((i) => i.title).join(', ')}
                  {o.items.length > 2 ? '…' : ''}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={o.status} />
                <span className="font-bold">{formatINR(o.totalPaise)}</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <Empty title="No orders yet" action={<LinkButton href="/shop">Start shopping</LinkButton>} />
      )}
    </div>
  );
}
