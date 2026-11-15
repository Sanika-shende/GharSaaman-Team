'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useToast } from '@/components/toast';
import { Button, Field, Modal, Textarea } from '@/components/ui';
import { api } from '@/lib/api';

export function OrderActions({ orderId, status, canCancel }: { orderId: string; status: string; canCancel: boolean }) {
  const router = useRouter();
  const toast = useToast();
  if (!canCancel || status === 'CANCELLED') return null;
  return (
    <div className="mt-6 flex gap-2">
      <Button
        variant="danger"
        onClick={async () => {
          if (!confirm('Cancel the items that have not shipped yet? You will be refunded for them.')) return;
          try {
            await api(`/api/orders/${orderId}/cancel`, { method: 'POST' });
            toast('Cancelled. Refund started.', 'ok');
            router.refresh();
          } catch (e) {
            toast((e as Error).message, 'bad');
          }
        }}
      >
        {status === 'PENDING_PAYMENT' ? 'Cancel order' : 'Cancel unshipped items'}
      </Button>
    </div>
  );
}

export function ItemActions({ itemId, status, productSlug }: { itemId: string; status: string; productSlug: string }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  if (status !== 'DELIVERED') return null;
  return (
    <>
      <Link href={`/shop/p/${productSlug}#reviews`} className="text-xs font-semibold text-brand">
        Review
      </Link>
      <button className="text-xs font-semibold text-ink-3 underline" onClick={() => setOpen(true)}>
        Return
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Return this item">
        <form
          className="flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api(`/api/orders/items/${itemId}/return`, { body: { reason } });
              toast('Return requested. The seller will arrange pickup.', 'ok');
              setOpen(false);
              router.refresh();
            } catch (err) {
              toast((err as Error).message, 'bad');
            }
          }}
        >
          <Field label="What went wrong?">
            <Textarea rows={3} required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Damaged in transit, wrong colour, does not fit…" />
          </Field>
          <Button>Request return</Button>
        </form>
      </Modal>
    </>
  );
}
