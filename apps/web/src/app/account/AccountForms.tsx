'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AddressForm, type Address } from '@/components/AddressForm';
import { useToast } from '@/components/toast';
import { Badge, Button, Card, Field, Input, StatusBadge } from '@/components/ui';
import { api } from '@/lib/api';
import { clearDemoSession } from '@/lib/demo-auth';

export function AccountForms({ user, addresses, seller }: { user: { name: string; email: string; phone: string; role: string }; addresses: (Address & { id: string; isDefault: boolean })[]; seller: { status: string; businessName: string } | null }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [adding, setAdding] = useState(false);

  async function save() {
    try {
      await api('/api/me', { method: 'PATCH', body: { name, email } });
      toast('Saved', 'ok');
      router.refresh();
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  }

  async function setRole(role: 'CUSTOMER' | 'DESIGNER') {
    try {
      await api('/api/me/role', { body: { role } });
      toast(role === 'DESIGNER' ? 'Pro workspace switched on' : 'Pro workspace switched off', 'ok');
      router.refresh();
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  }

  async function logout() {
    clearDemoSession();
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {}
    window.location.href = '/login';
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Profile</h2>
          <Badge tone="dark">{user.role.toLowerCase()}</Badge>
        </div>
        <Field label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email (for invoices)">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Mobile">
          <Input value={`+91 ${user.phone}`} disabled />
        </Field>
        <div className="flex gap-2">
          <Button onClick={save}>Save</Button>
          <Button variant="secondary" onClick={logout}>
            Log out
          </Button>
        </div>
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <h2 className="font-display text-lg font-bold">Work with GharSaaman</h2>
        {(user.role === 'CUSTOMER' || user.role === 'DESIGNER') && (
          <div className="flex items-start justify-between gap-3 rounded-xl bg-canvas p-4">
            <div>
              <div className="font-semibold">I am an interior designer</div>
              <div className="text-sm text-ink-3">Clients, proposals, BOQ export and share links.</div>
            </div>
            {user.role === 'DESIGNER' ? (
              <div className="flex flex-col gap-2">
                <Link href="/pro" className="text-sm font-semibold text-brand">Open Pro →</Link>
                <button className="text-xs text-ink-4 underline" onClick={() => setRole('CUSTOMER')}>Switch off</button>
              </div>
            ) : (
              <Button size="sm" onClick={() => setRole('DESIGNER')}>Switch on</Button>
            )}
          </div>
        )}
        <div className="flex items-start justify-between gap-3 rounded-xl bg-canvas p-4">
          <div>
            <div className="font-semibold">Sell on GharSaaman</div>
            <div className="text-sm text-ink-3">{seller ? seller.businessName : 'List furniture, decor and finishes.'}</div>
          </div>
          {seller ? (
            <div className="flex flex-col items-end gap-2">
              <StatusBadge status={seller.status} />
              <Link href="/seller" className="text-sm font-semibold text-brand">Seller hub →</Link>
            </div>
          ) : (
            <Link href="/seller/onboarding" className="text-sm font-semibold text-brand">Register →</Link>
          )}
        </div>
      </Card>

      <Card className="flex flex-col gap-4 p-5 md:col-span-2">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Addresses</h2>
          {!adding && (
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              Add address
            </Button>
          )}
        </div>
        {adding && (
          <AddressForm
            onSaved={() => {
              setAdding(false);
              router.refresh();
            }}
            onCancel={() => setAdding(false)}
            defaults={{ name, phone: user.phone }}
          />
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {addresses.map((a) => (
            <div key={a.id} className="rounded-xl border border-line p-4 text-sm">
              <div className="font-semibold">
                {a.name} {a.isDefault && <Badge>default</Badge>}
              </div>
              <div className="text-ink-3">
                {a.line1}
                {a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.pincode}
              </div>
              <div className="text-ink-3">+91 {a.phone}</div>
              <button
                className="mt-2 text-xs text-bad underline"
                onClick={async () => {
                  await api(`/api/me/addresses?id=${a.id}`, { method: 'DELETE' });
                  router.refresh();
                }}
              >
                Remove
              </button>
            </div>
          ))}
          {!addresses.length && !adding && <div className="text-sm text-ink-4">No saved addresses yet.</div>}
        </div>
      </Card>
    </div>
  );
}
