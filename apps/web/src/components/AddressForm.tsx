'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { Button, Field, Input, Select } from './ui';

export interface Address {
  name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
}

export const STATES = ['Andhra Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

export function AddressForm({ onSaved, onCancel, defaults, saveToBook = true }: { onSaved: (a: Address) => void; onCancel?: () => void; defaults?: Partial<Address>; saveToBook?: boolean }) {
  const [a, setA] = useState<Address>({ name: '', phone: '', line1: '', line2: '', city: '', state: 'Karnataka', pincode: '', ...defaults });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setA({ ...a, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (saveToBook) await api('/api/me/addresses', { body: { ...a, line2: a.line2 || undefined, isDefault: true } });
      onSaved(a);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <Field label="Full name">
        <Input required value={a.name} onChange={set('name')} autoComplete="name" />
      </Field>
      <Field label="Mobile">
        <Input required value={a.phone} onChange={set('phone')} inputMode="numeric" autoComplete="tel-national" />
      </Field>
      <Field label="Flat, building" className="sm:col-span-2">
        <Input required value={a.line1} onChange={set('line1')} autoComplete="address-line1" />
      </Field>
      <Field label="Area, landmark" className="sm:col-span-2">
        <Input value={a.line2 ?? ''} onChange={set('line2')} autoComplete="address-line2" />
      </Field>
      <Field label="City">
        <Input required value={a.city} onChange={set('city')} autoComplete="address-level2" />
      </Field>
      <Field label="PIN code">
        <Input required value={a.pincode} onChange={set('pincode')} inputMode="numeric" maxLength={6} autoComplete="postal-code" />
      </Field>
      <Field label="State" className="sm:col-span-2">
        <Select value={a.state} onChange={set('state')}>
          {STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </Field>
      {err && <div className="text-sm text-bad sm:col-span-2">{err}</div>}
      <div className="flex gap-2 sm:col-span-2">
        <Button loading={busy}>Save address</Button>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
