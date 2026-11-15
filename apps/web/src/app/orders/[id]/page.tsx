import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { StatusBadge } from '@/components/ui';
import { dateLabel, formatINR, qtyLabel } from '@/lib/format';
import { json } from '@/server/http';
import { orderDetail } from '@/server/orders';
import { currentUser } from '@/server/session';
import { OrderActions, ItemActions } from './OrderActions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Order' };

const STEPS = ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export default async function OrderPage({ params, searchParams }: { params: { id: string }; searchParams: { placed?: string } }) {
  const u = await currentUser();
  if (!u) redirect(`/login?next=/orders/${params.id}`);
  const o = await orderDetail(params.id);
  if (!o || (o.userId !== u.id && u.role !== 'ADMIN')) notFound();
  const stepIdx = STEPS.indexOf(o.status);
  const bySeller = new Map<string, typeof o.items>();
  for (const it of o.items) bySeller.set(it.sellerId, [...(bySeller.get(it.sellerId) ?? []), it]);
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {searchParams.placed && o.status !== 'PENDING_PAYMENT' && <div className="mb-6 rounded-2xl bg-[#ECFDF3] p-4 text-sm font-semibold text-ok">Order placed! We have sent the details to each seller.</div>}
      <div className="mb-1 text-sm text-ink-4">
        <Link href="/orders">Orders</Link> / {o.number}
      </div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold">Order {o.number}</h1>
        <StatusBadge status={o.status} />
      </div>
      {o.status !== 'PENDING_PAYMENT' && o.status !== 'CANCELLED' && o.status !== 'REFUNDED' && (
        <ol className="mb-8 grid grid-cols-4 gap-2" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-col gap-1.5">
              <span className={`h-1.5 rounded-full ${i <= stepIdx ? 'bg-brand' : 'bg-line'}`} />
              <span className={`text-xs font-semibold ${i <= stepIdx ? 'text-ink' : 'text-ink-4'}`}>{s === 'PAID' ? 'Confirmed' : s.charAt(0) + s.slice(1).toLowerCase()}</span>
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-col gap-4">
        {[...bySeller.entries()].map(([sid, items]) => {
          const sh = items[0].shipment;
          const events = json<{ at: string; status: string; note: string }[]>(sh?.events, []);
          return (
            <div key={sid} className="rounded-2xl border border-line">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 text-sm">
                <span>
                  Shipped by <b>{items[0].seller.businessName}</b>
                </span>
                {sh && (
                  <span className="text-ink-3">
                    AWB {sh.awb} · {sh.status.replace(/_/g, ' ').toLowerCase()}
                  </span>
                )}
              </div>
              {items.map((it) => (
                <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/products/${it.productId}/thumb.svg`} alt="" className="h-14 w-16 rounded-lg bg-canvas object-cover" />
                    <div className="min-w-0">
                      <Link href={`/shop/p/${it.product.slug}`} className="line-clamp-1 text-sm font-semibold">
                        {it.title}
                      </Link>
                      <div className="text-xs text-ink-4">
                        {qtyLabel(it.qty, it.unit)} · {formatINR(it.amountPaise)}
                      </div>
                      {it.returns.map((r) => (
                        <div key={r.id} className="text-xs text-warn">
                          Return {r.status.toLowerCase()}: {r.reason}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={it.status} />
                    <ItemActions itemId={it.id} status={it.status} productSlug={it.product.slug} />
                  </div>
                </div>
              ))}
              {events.length > 0 && (
                <ul className="border-t border-line px-4 py-3 text-xs text-ink-3">
                  {events.map((e, i) => (
                    <li key={i}>
                      {new Date(e.at).toLocaleString('en-IN')} — {e.note}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line p-4 text-sm">
          <div className="mb-1 font-semibold">Delivery address</div>
          {o.address.name}
          <br />
          {o.address.line1}
          {o.address.line2 ? `, ${o.address.line2}` : ''}
          <br />
          {o.address.city}, {o.address.state} {o.address.pincode}
        </div>
        <div className="rounded-2xl border border-line p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-ink-3">Items</span>
            {formatINR(o.subtotalPaise)}
          </div>
          <div className="flex justify-between">
            <span className="text-ink-3">Delivery</span>
            {o.shippingPaise ? formatINR(o.shippingPaise) : 'Free'}
          </div>
          <div className="mt-2 flex justify-between border-t border-line pt-2 font-bold">
            <span>Total</span>
            {formatINR(o.totalPaise)}
          </div>
          <div className="text-xs text-ink-4">
            GST included {formatINR(o.taxPaise)} · placed {dateLabel(o.createdAt)} · payment {o.payment?.status.toLowerCase()} ({o.payment?.provider})
          </div>
        </div>
      </div>
      <OrderActions orderId={o.id} status={o.status} canCancel={o.items.some((i) => i.status === 'PLACED' || i.status === 'PACKED') || o.status === 'PENDING_PAYMENT'} />
    </div>
  );
}
