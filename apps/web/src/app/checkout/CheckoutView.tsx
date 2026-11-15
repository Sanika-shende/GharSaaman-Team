'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AddressForm, type Address } from '@/components/AddressForm';
import { useToast } from '@/components/toast';
import { Button, Empty, LinkButton, Modal, Spinner } from '@/components/ui';
import { api, notifyCartChanged } from '@/lib/api';
import { formatINR } from '@/lib/format';
import { Summary, type CartData } from '../cart/CartView';

declare global {
  interface Window {
    Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void };
  }
}

interface CheckoutResp {
  orderId: string;
  number: string;
  totalPaise: number;
  provider: 'mock' | 'razorpay';
  payment: { keyId?: string; orderId: string; amount: number; currency: string };
  prefill: { name: string; contact: string };
}

function loadRazorpay() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load Razorpay'));
    document.body.appendChild(s);
  });
}

export function CheckoutView({ addresses, provider, user }: { addresses: (Address & { id: string; isDefault: boolean })[]; provider: string; user: { name: string; phone: string } }) {
  const router = useRouter();
  const toast = useToast();
  const [cart, setCart] = useState<CartData | null>(null);
  const [selected, setSelected] = useState<Address | null>(addresses.find((a) => a.isDefault) ?? addresses[0] ?? null);
  const [adding, setAdding] = useState(addresses.length === 0);
  const [busy, setBusy] = useState(false);
  const [mock, setMock] = useState<CheckoutResp | null>(null);

  useEffect(() => {
    api<CartData>('/api/cart').then(setCart);
  }, []);

  async function finish(orderId: string, paymentId: string, signature: string) {
    await api('/api/payments/verify', { body: { orderId, paymentId, signature } });
    notifyCartChanged();
    router.replace(`/orders/${orderId}?placed=1`);
  }

  async function pay() {
    if (!selected) return toast('Choose a delivery address', 'bad');
    setBusy(true);
    try {
      const r = await api<CheckoutResp>('/api/checkout', { body: { address: { ...selected, line2: selected.line2 || undefined } } });
      if (r.provider === 'razorpay') {
        await loadRazorpay();
        const rz = new window.Razorpay!({
          key: r.payment.keyId,
          order_id: r.payment.orderId,
          amount: r.payment.amount,
          currency: 'INR',
          name: 'GharSaaman Studio',
          description: `Order ${r.number}`,
          prefill: r.prefill,
          theme: { color: '#B93D12' },
          handler: (resp: { razorpay_payment_id: string; razorpay_signature: string }) => finish(r.orderId, resp.razorpay_payment_id, resp.razorpay_signature).catch((e) => toast(e.message, 'bad')),
          modal: { ondismiss: () => router.push(`/orders/${r.orderId}`) },
        });
        rz.open();
      } else {
        setMock(r);
      }
    } catch (e) {
      toast((e as Error).message, 'bad');
    } finally {
      setBusy(false);
    }
  }

  if (!cart) return <Spinner />;
  if (!cart.items.length) return <Empty title="Nothing to check out" action={<LinkButton href="/shop">Browse shop</LinkButton>} />;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="flex flex-col gap-6">
        <section className="rounded-2xl border border-line p-5">
          <h2 className="mb-4 font-display text-lg font-bold">1. Delivery address</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {addresses.map((a) => (
              <label key={a.id} className={`flex cursor-pointer gap-3 rounded-xl border p-3 text-sm ${selected === a ? 'border-ink' : 'border-line'}`}>
                <input type="radio" name="addr" checked={selected === a} onChange={() => setSelected(a)} className="mt-1" />
                <span>
                  <b>{a.name}</b>
                  <br />
                  {a.line1}
                  {a.line2 ? `, ${a.line2}` : ''}, {a.city} {a.pincode}
                  <br />
                  <span className="text-ink-4">+91 {a.phone}</span>
                </span>
              </label>
            ))}
          </div>
          {adding ? (
            <div className="mt-4">
              <AddressForm
                defaults={{ name: user.name, phone: user.phone }}
                onSaved={(a) => {
                  setSelected(a);
                  setAdding(false);
                  router.refresh();
                }}
                onCancel={addresses.length ? () => setAdding(false) : undefined}
              />
            </div>
          ) : (
            <button className="mt-3 text-sm font-semibold text-brand" onClick={() => setAdding(true)}>
              + Add a new address
            </button>
          )}
        </section>
        <section className="rounded-2xl border border-line p-5">
          <h2 className="mb-2 font-display text-lg font-bold">2. Items</h2>
          <ul className="divide-y divide-line text-sm">
            {cart.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3 py-2">
                <span>
                  {i.product.title} <span className="text-ink-4">× {Number.isInteger(i.qty) ? i.qty : i.qty.toFixed(1)}</span>
                </span>
                <span>{formatINR(i.amountPaise)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-4">Items from different sellers arrive in separate shipments.</p>
        </section>
      </div>
      <Summary
        cart={cart}
        action={
          <Button size="lg" onClick={pay} loading={busy} disabled={!selected || cart.issues.length > 0}>
            Pay {formatINR(cart.totals.totalPaise)}
          </Button>
        }
      />
      <Modal open={!!mock} onClose={() => mock && router.push(`/orders/${mock.orderId}`)} title="Test payment">
        {mock && (
          <div className="flex flex-col gap-4 text-sm">
            <p>
              Payments are in <b>test mode</b> ({provider}). No money moves. Add Razorpay keys in <code>.env</code> to take real payments.
            </p>
            <div className="rounded-xl bg-canvas p-4">
              Order <b>{mock.number}</b>
              <div className="font-display text-2xl font-extrabold">{formatINR(mock.totalPaise)}</div>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => finish(mock.orderId, `mock_pay_${Date.now()}`, 'mock').catch((e) => toast(e.message, 'bad'))}>Pay successfully</Button>
              <Button variant="secondary" onClick={() => router.push(`/orders/${mock.orderId}`)}>
                Fail / cancel
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
