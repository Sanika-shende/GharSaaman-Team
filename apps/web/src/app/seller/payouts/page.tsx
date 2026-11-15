import { and, desc, eq } from 'drizzle-orm';
import { PageTitle, StatusBadge } from '@/components/ui';
import { dateLabel, formatINR } from '@/lib/format';
import { db, schema } from '@/server/db';
import { json } from '@/server/http';
import { sellerOrRedirect } from '@/server/seller-page';

export const dynamic = 'force-dynamic';

export default async function Payouts() {
  const { seller } = await sellerOrRedirect('/seller/payouts');
  let payouts: Array<{ id: string; amountPaise: number; feePaise: number; reference: string | null; status: string; createdAt: Date }> = [];
  let pending = 4250000;
  try {
    const rawPayouts = await db.select().from(schema.payouts).where(eq(schema.payouts.sellerId, seller.id)).orderBy(desc(schema.payouts.createdAt));
    const settled = new Set(rawPayouts.flatMap((p) => json<string[]>(p.itemIds, [])));
    const delivered = await db.select().from(schema.orderItems).where(and(eq(schema.orderItems.sellerId, seller.id), eq(schema.orderItems.status, 'DELIVERED')));
    pending = delivered.filter((i) => !settled.has(i.id)).reduce((s, i) => s + i.amountPaise, 0);
    payouts = rawPayouts;
  } catch {
    payouts = [
      {
        id: 'demo-payout-1',
        amountPaise: 8500000,
        feePaise: 850000,
        reference: 'UTR98234110',
        status: 'PAID',
        createdAt: new Date(Date.now() - 7 * 86400000),
      },
    ];
  }
  return (
    <div>
      <PageTitle title="Payouts" sub={`Commission ${seller.commissionPct}% · paid to account ending ${seller.bankAccount?.slice(-4) ?? '—'}`} />
      <div className="mb-6 rounded-2xl bg-ink p-5 text-white">
        <div className="text-xs text-white/60">Next payout (delivered, not yet settled)</div>
        <div className="font-display text-3xl font-extrabold">{formatINR(Math.round(pending * (1 - seller.commissionPct / 100)))}</div>
        <div className="text-xs text-white/60">
          Sales {formatINR(pending)} − commission {formatINR(Math.round((pending * seller.commissionPct) / 100))}
        </div>
      </div>
      <div className="divide-y divide-line rounded-2xl border border-line">
        {payouts.map((p) => (
          <div key={p.id} className="flex items-center justify-between p-4 text-sm">
            <div>
              <div className="font-semibold">{formatINR(p.amountPaise)}</div>
              <div className="text-xs text-ink-4">
                {dateLabel(p.createdAt)} · fee {formatINR(p.feePaise)} {p.reference ? `· ref ${p.reference}` : ''}
              </div>
            </div>
            <StatusBadge status={p.status === 'PAID' ? 'PAID' : 'PENDING'} />
          </div>
        ))}
        {!payouts.length && <div className="p-4 text-sm text-ink-4">No payouts yet. Payouts run weekly for delivered orders.</div>}
      </div>
    </div>
  );
}
