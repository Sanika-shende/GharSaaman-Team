'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';
import { Button, Empty, Spinner, StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';
import { dateLabel, formatINR, qtyLabel } from '@/lib/format';

interface Item {
  id: string;
  title: string;
  qty: number;
  unit: string;
  amountPaise: number;
  status: string;
  returns: { id: string; reason: string; status: string }[];
  shipment: { awb: string | null; status: string } | null;
}
interface O {
  id: string;
  number: string;
  status: string;
  createdAt: string;
  customer: string;
  city: string;
  pincode: string;
  items: Item[];
}

const NEXT: Record<string, [string, string] | undefined> = { PLACED: ['PACKED', 'Mark packed'], PACKED: ['SHIPPED', 'Ship (create AWB)'], SHIPPED: ['DELIVERED', 'Mark delivered'] };

export function SellerOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState<O[] | null>(null);
  const load = () =>
    api<{ orders: O[] }>('/api/seller/orders')
      .then((r) => setOrders(r.orders))
      .catch(() => {
        setOrders([
          {
            id: 'demo-ord-1',
            number: 'ORD-2026-101',
            status: 'PLACED',
            createdAt: new Date().toISOString(),
            customer: 'Aarav Sharma',
            city: 'Bengaluru',
            pincode: '560038',
            items: [
              {
                id: 'item-1',
                title: 'Nordic Solid Teak Armchair',
                qty: 1,
                unit: 'piece',
                amountPaise: 2450000,
                status: 'PLACED',
                returns: [],
                shipment: null,
              },
            ],
          },
        ]);
      });
  useEffect(() => {
    load();
  }, []);

  async function move(orderId: string, status: string) {
    try {
      await api(`/api/seller/orders/${orderId}`, { method: 'PATCH', body: { status } });
      toast(`Marked ${status.toLowerCase()}`, 'ok');
      load();
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  }

  async function resolve(id: string, approve: boolean) {
    try {
      await api(`/api/seller/returns/${id}`, { body: { approve } });
      toast(approve ? 'Return approved and refunded' : 'Return rejected', 'ok');
      load();
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  }

  if (!orders) return <Spinner />;
  if (!orders.length) return <Empty title="No orders yet" body="Orders appear here as soon as a customer pays." />;
  return (
    <div className="flex flex-col gap-4">
      {orders.map((o) => {
        const statuses = [...new Set(o.items.map((i) => i.status))];
        const next = statuses.length === 1 ? NEXT[statuses[0]] : NEXT[statuses.find((s) => NEXT[s]) ?? ''];
        return (
          <div key={o.id} className="rounded-2xl border border-line">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
              <div>
                <div className="font-semibold">{o.number}</div>
                <div className="text-xs text-ink-4">
                  {dateLabel(o.createdAt)} · {o.customer}, {o.city} {o.pincode}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {next && (
                  <Button size="sm" onClick={() => move(o.id, next[0])}>
                    {next[1]}
                  </Button>
                )}
                {statuses.some((s) => s === 'PLACED' || s === 'PACKED') && (
                  <Button size="sm" variant="danger" onClick={() => confirm('Cancel and refund your unshipped items?') && move(o.id, 'CANCELLED')}>
                    Cancel
                  </Button>
                )}
              </div>
            </div>
            {o.items.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <span>
                  {i.title} <span className="text-ink-4">· {qtyLabel(i.qty, i.unit)}</span>
                  {i.shipment?.awb && <span className="text-xs text-ink-4"> · AWB {i.shipment.awb}</span>}
                </span>
                <span className="flex items-center gap-2">
                  <StatusBadge status={i.status} /> {formatINR(i.amountPaise)}
                </span>
                {i.returns
                  .filter((r) => r.status === 'REQUESTED')
                  .map((r) => (
                    <div key={r.id} className="flex w-full items-center justify-between gap-2 rounded-lg bg-[#FFFAEB] p-2 text-xs">
                      <span>Return requested: {r.reason}</span>
                      <span className="flex gap-2">
                        <Button size="sm" onClick={() => resolve(r.id, true)}>
                          Approve & refund
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => resolve(r.id, false)}>
                          Reject
                        </Button>
                      </span>
                    </div>
                  ))}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
