'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useToast } from '@/components/toast';
import { Button, StatusBadge, Tabs } from '@/components/ui';
import { api } from '@/lib/api';
import { dateLabel, formatINR } from '@/lib/format';

type Tab = 'sellers' | 'products' | 'orders' | 'returns' | 'payouts';

export function AdminPanels(props: {
  sellers: { id: string; businessName: string; gstin: string | null; status: string; commissionPct: number; phone: string; createdAt: string }[];
  products: { id: string; title: string; seller: string; sellerStatus: string; pricePaise: number; kind: string }[];
  orders: { id: string; number: string; status: string; totalPaise: number; customer: string; items: number; createdAt: string }[];
  returns: { id: string; status: string; reason: string; item: string; customer: string }[];
  payouts: { id: string; seller: string; amountPaise: number; feePaise: number; status: string; reference: string | null }[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>(props.products.length ? 'products' : 'sellers');
  const act = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn();
      toast(msg, 'ok');
      router.refresh();
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        className="w-fit"
        tabs={[
          { value: 'products', label: `Product queue (${props.products.length})` },
          { value: 'sellers', label: `Sellers (${props.sellers.length})` },
          { value: 'orders', label: 'Orders' },
          { value: 'returns', label: `Returns (${props.returns.filter((r) => r.status === 'REQUESTED').length})` },
          { value: 'payouts', label: 'Payouts' },
        ]}
      />
      <div className="divide-y divide-line rounded-2xl border border-line">
        {tab === 'products' &&
          (props.products.length ? (
            props.products.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                <div>
                  <div className="font-semibold">{p.title}</div>
                  <div className="text-xs text-ink-4">
                    {p.seller} ({p.sellerStatus.toLowerCase()}) · {p.kind} · {formatINR(p.pricePaise)}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => act(() => api(`/api/admin/products/${p.id}`, { method: 'PATCH', body: { status: 'APPROVED' } }), 'Approved')}>
                    Approve
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => act(() => api(`/api/admin/products/${p.id}`, { method: 'PATCH', body: { status: 'REJECTED' } }), 'Rejected')}>
                    Reject
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-4 text-sm text-ink-4">Nothing waiting.</div>
          ))}
        {tab === 'sellers' &&
          props.sellers.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
              <div>
                <div className="font-semibold">{s.businessName}</div>
                <div className="text-xs text-ink-4">
                  GSTIN {s.gstin ?? '—'} · +91 {s.phone} · {s.commissionPct}% · joined {dateLabel(s.createdAt)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={s.status} />
                {s.status !== 'APPROVED' && (
                  <Button size="sm" onClick={() => act(() => api(`/api/admin/sellers/${s.id}`, { method: 'PATCH', body: { status: 'APPROVED' } }), 'Seller approved')}>
                    Approve
                  </Button>
                )}
                {s.status === 'APPROVED' && (
                  <Button size="sm" variant="danger" onClick={() => act(() => api(`/api/admin/sellers/${s.id}`, { method: 'PATCH', body: { status: 'SUSPENDED' } }), 'Seller suspended')}>
                    Suspend
                  </Button>
                )}
                {s.status === 'PENDING' && (
                  <Button size="sm" variant="secondary" onClick={() => act(() => api(`/api/admin/sellers/${s.id}`, { method: 'PATCH', body: { status: 'REJECTED' } }), 'Seller rejected')}>
                    Reject
                  </Button>
                )}
              </div>
            </div>
          ))}
        {tab === 'orders' &&
          props.orders.map((o) => (
            <Link key={o.id} href={`/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm hover:bg-canvas">
              <div>
                <div className="font-semibold">{o.number}</div>
                <div className="text-xs text-ink-4">
                  {o.customer} · {o.items} items · {dateLabel(o.createdAt)}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={o.status} /> <b>{formatINR(o.totalPaise)}</b>
              </div>
            </Link>
          ))}
        {tab === 'returns' &&
          (props.returns.length ? (
            props.returns.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                <div>
                  <div className="font-semibold">{r.item}</div>
                  <div className="text-xs text-ink-4">
                    {r.customer}: {r.reason}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  {r.status === 'REQUESTED' && (
                    <>
                      <Button size="sm" onClick={() => act(() => api(`/api/admin/returns/${r.id}`, { body: { approve: true } }), 'Refunded')}>
                        Approve
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => act(() => api(`/api/admin/returns/${r.id}`, { body: { approve: false } }), 'Rejected')}>
                        Reject
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="p-4 text-sm text-ink-4">No returns.</div>
          ))}
        {tab === 'payouts' && (
          <>
            <div className="flex items-center justify-between p-4">
              <span className="text-sm text-ink-3">Settle delivered items for every seller, minus commission.</span>
              <Button size="sm" onClick={() => act(() => api('/api/admin/payouts', { method: 'POST' }), 'Payouts created')}>
                Run payouts
              </Button>
            </div>
            {props.payouts.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                <div>
                  <div className="font-semibold">{p.seller}</div>
                  <div className="text-xs text-ink-4">
                    {formatINR(p.amountPaise)} · fee {formatINR(p.feePaise)} {p.reference ? `· ${p.reference}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={p.status === 'PAID' ? 'PAID' : 'PENDING'} />
                  {p.status !== 'PAID' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const ref = prompt('Bank transfer reference (UTR)');
                        if (ref) act(() => api('/api/admin/payouts', { method: 'PATCH', body: { id: p.id, reference: ref } }), 'Marked paid');
                      }}
                    >
                      Mark paid
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
