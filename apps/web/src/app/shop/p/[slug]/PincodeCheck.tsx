'use client';

import { useState } from 'react';
import { Button, Input } from '@/components/ui';
import { api } from '@/lib/api';

export function PincodeCheck({ from }: { from: string }) {
  const [pin, setPin] = useState('');
  const [res, setRes] = useState<string>();
  async function check(e: React.FormEvent) {
    e.preventDefault();
    const r = await api<{ serviceable: boolean; etaDays: number }>(`/api/shipping/check?from=${from}&pincode=${pin}`);
    const d = new Date(Date.now() + r.etaDays * 86400000);
    setRes(r.serviceable ? `Delivery by ${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}` : 'Not deliverable to this PIN code yet');
  }
  return (
    <form onSubmit={check} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input placeholder="Delivery PIN code" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} aria-label="Delivery PIN code" />
        <Button variant="secondary" disabled={pin.length !== 6}>
          Check
        </Button>
      </div>
      {res && <span className="text-sm text-ink-2">{res}</span>}
    </form>
  );
}
