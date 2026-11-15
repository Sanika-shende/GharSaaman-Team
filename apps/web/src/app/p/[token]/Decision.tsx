'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import { api } from '@/lib/api';

export function Decision({ token, status: initial }: { token: string; status: string }) {
  const [status, setStatus] = useState(initial);
  if (status === 'ACCEPTED') return <span className="font-semibold">Accepted ✓ Your designer will be in touch.</span>;
  if (status === 'DECLINED') return <span className="font-semibold">Declined</span>;
  if (status === 'DRAFT') return <span className="text-sm text-white/70">Draft – not sent yet</span>;
  return (
    <div className="flex gap-2">
      <Button onClick={async () => setStatus((await api<{ status: string }>(`/api/proposals/${token}`, { body: { decision: 'ACCEPTED' } })).status)}>Accept proposal</Button>
      <Button variant="secondary" onClick={async () => setStatus((await api<{ status: string }>(`/api/proposals/${token}`, { body: { decision: 'DECLINED' } })).status)}>
        Decline
      </Button>
    </div>
  );
}
