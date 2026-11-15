'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';
import { Badge, Button, Empty, LinkButton, Spinner } from '@/components/ui';
import { api, notifyCartChanged } from '@/lib/api';
import { formatINR, unitLabel } from '@/lib/format';

export interface CartData {
  id: string | null;
  count: number;
  issues: string[];
  totals: { subtotalPaise: number; shippingPaise: number; taxPaise: number; totalPaise: number; sellers: number };
  items: {
    id: string;
    qty: number;
    variant: string | null;
    designId: string | null;
    surface: string | null;
    amountPaise: number;
    available: boolean;
    product: { id: string; slug: string; title: string; images: string[]; pricePaise: number; unit: string; sellerName?: string; stock: number; kind: string };
  }[];
}

export function CartView() {
  const toast = useToast();
  const [cart, setCart] = useState<CartData | null>(null);
  useEffect(() => {
    api<CartData>('/api/cart').then(setCart);
  }, []);

  async function setQty(id: string, qty: number) {
    try {
      const c = await api<CartData>(`/api/cart/${id}`, { method: qty > 0 ? 'PATCH' : 'DELETE', body: qty > 0 ? { qty } : undefined });
      setCart(c);
      notifyCartChanged(c.count);
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  }

  if (!cart) return <Spinner />;
  if (!cart.items.length)
    return (
      <Empty
        title="Your cart is empty"
        body="Add products from the shop, or open one of your room designs and tap “Shop this room” to add everything at once."
        action={
          <div className="flex gap-2">
            <LinkButton href="/shop">Browse shop</LinkButton>
            <LinkButton href="/design" variant="secondary">
              My designs
            </LinkButton>
          </div>
        }
      />
    );

  const fromDesign = cart.items.some((i) => i.designId);
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="flex flex-col divide-y divide-line rounded-2xl border border-line">
        {fromDesign && <div className="bg-brand-soft px-4 py-2 text-xs font-semibold text-brand-dark">Quantities from your room design are calculated from wall and floor areas, including wastage.</div>}
        {cart.items.map((i) => (
          <div key={i.id} className="flex gap-4 p-4">
            <Link href={`/shop/p/${i.product.slug}`} className="shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.product.images[0]} alt="" className="h-20 w-24 rounded-xl bg-canvas object-cover" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link href={`/shop/p/${i.product.slug}`} className="line-clamp-2 text-sm font-semibold">
                {i.product.title}
              </Link>
              <div className="flex flex-wrap gap-1 text-xs text-ink-4">
                {i.variant && <span>{i.variant} ·</span>}
                <span>Sold by {i.product.sellerName}</span>
                {i.surface && <Badge>{i.surface.split(':')[0]}</Badge>}
              </div>
              {!i.available && <span className="text-xs font-semibold text-bad">Only {i.product.stock} available</span>}
              <div className="mt-1 flex items-center gap-3">
                <div className="flex items-center rounded-lg border border-line-2">
                  <button className="h-8 w-8" onClick={() => setQty(i.id, i.product.kind === 'finish' && !Number.isInteger(i.qty) ? Math.max(0, +(i.qty - 1).toFixed(1)) : i.qty - 1)} aria-label="Decrease">
                    −
                  </button>
                  <span className="min-w-12 text-center text-sm font-semibold">
                    {Number.isInteger(i.qty) ? i.qty : i.qty.toFixed(1)} {i.product.unit !== 'piece' ? unitLabel(i.product.unit) : ''}
                  </span>
                  <button className="h-8 w-8" onClick={() => setQty(i.id, i.qty + 1)} aria-label="Increase">
                    +
                  </button>
                </div>
                <button className="text-xs text-ink-4 underline" onClick={() => setQty(i.id, 0)}>
                  Remove
                </button>
              </div>
            </div>
            <div className="text-right text-sm font-bold">{formatINR(i.amountPaise)}</div>
          </div>
        ))}
      </div>
      <Summary cart={cart} />
    </div>
  );
}

export function Summary({ cart, action }: { cart: CartData; action?: React.ReactNode }) {
  const t = cart.totals;
  return (
    <aside className="flex h-fit flex-col gap-3 rounded-2xl border border-line p-5 lg:sticky lg:top-20">
      <h2 className="font-display text-lg font-bold">Order summary</h2>
      <Row k={`Items (${cart.items.length})`} v={formatINR(t.subtotalPaise)} />
      <Row k={`Delivery${t.sellers > 1 ? ` · ${t.sellers} sellers` : ''}`} v={t.shippingPaise ? formatINR(t.shippingPaise) : 'Free'} />
      <div className="border-t border-line pt-3">
        <Row k={<b>Total</b>} v={<b className="text-lg">{formatINR(t.totalPaise)}</b>} />
        <div className="mt-1 text-xs text-ink-4">Includes GST of {formatINR(t.taxPaise)}</div>
      </div>
      {cart.issues.length > 0 && <div className="rounded-lg bg-[#FEF3F2] p-2 text-xs text-bad">{cart.issues.join('. ')}</div>}
      {action ?? (
        <LinkButton href="/checkout" size="lg" className={cart.issues.length ? 'pointer-events-none opacity-50' : ''}>
          Checkout
        </LinkButton>
      )}
      <p className="text-xs text-ink-4">Free delivery on each seller’s items above ₹5,000. Installation for finishes is arranged separately by the seller.</p>
    </aside>
  );
}

function Row({ k, v }: { k: React.ReactNode; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-ink-3">{k}</span>
      <span>{v}</span>
    </div>
  );
}

export { Button };
