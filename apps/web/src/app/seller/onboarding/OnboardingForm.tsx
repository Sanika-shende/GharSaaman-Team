'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Field, Input, Textarea } from '@/components/ui';
import { api } from '@/lib/api';

export function OnboardingForm({ initial }: { initial?: Record<string, string> }) {
  const router = useRouter();
  const [f, setF] = useState({ businessName: '', gstin: '', pan: '', bankAccount: '', ifsc: '', pickupPincode: '', pickupAddress: '', ...initial });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: k === 'gstin' || k === 'pan' || k === 'ifsc' ? e.target.value.toUpperCase() : e.target.value });
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setErr('');
        setBusy(true);
        try {
          await api('/api/seller', { body: f });
          router.push('/seller');
          router.refresh();
        } catch (e) {
          setErr((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="Business name" className="sm:col-span-2">
        <Input required value={f.businessName} onChange={set('businessName')} />
      </Field>
      <Field label="GSTIN" hint="15 characters, e.g. 29ABCDE1234F1Z5">
        <Input value={f.gstin} onChange={set('gstin')} maxLength={15} />
      </Field>
      <Field label="PAN">
        <Input value={f.pan} onChange={set('pan')} maxLength={10} />
      </Field>
      <Field label="Bank account number">
        <Input required inputMode="numeric" value={f.bankAccount} onChange={set('bankAccount')} />
      </Field>
      <Field label="IFSC">
        <Input required value={f.ifsc} onChange={set('ifsc')} maxLength={11} />
      </Field>
      <Field label="Pickup PIN code">
        <Input required inputMode="numeric" maxLength={6} value={f.pickupPincode} onChange={set('pickupPincode')} />
      </Field>
      <Field label="Pickup address" className="sm:col-span-2">
        <Textarea required rows={2} value={f.pickupAddress} onChange={set('pickupAddress')} />
      </Field>
      {err && <div className="text-sm text-bad sm:col-span-2">{err}</div>}
      <Button size="lg" loading={busy} className="sm:col-span-2">
        Submit for review
      </Button>
    </form>
  );
}
