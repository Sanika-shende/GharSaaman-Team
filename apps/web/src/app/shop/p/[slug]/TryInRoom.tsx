'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useToast } from '@/components/toast';
import { Button, Modal, Spinner } from '@/components/ui';
import { api } from '@/lib/api';

export function TryInRoom({ productId, isFinish, loggedIn }: { productId: string; isFinish: boolean; loggedIn: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [designs, setDesigns] = useState<{ id: string; name: string; project: string; projectId: string }[] | null>(null);

  async function show() {
    if (!loggedIn) return router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
    setOpen(true);
    const r = await api<{ designs: typeof designs }>('/api/designs');
    setDesigns(r.designs);
  }

  async function pick(d: { id: string; projectId: string }) {
    if (isFinish) {
      router.push(`/design/${d.projectId}/d/${d.id}?apply=${productId}`);
      return;
    }
    try {
      await api(`/api/designs/${d.id}/items`, { body: { productId } });
      router.push(`/design/${d.projectId}/d/${d.id}`);
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  }

  return (
    <>
      <Button variant="secondary" size="lg" onClick={show}>
        Try in my room
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={isFinish ? 'Apply to which room?' : 'Place in which room?'}>
        {!designs ? (
          <Spinner />
        ) : designs.length ? (
          <div className="flex flex-col gap-2">
            {designs.map((d) => (
              <button key={d.id} onClick={() => pick(d)} className="flex flex-col rounded-xl border border-line p-3 text-left hover:border-ink">
                <span className="font-semibold">{d.name}</span>
                <span className="text-xs text-ink-4">{d.project}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3 text-sm">
            <p>You have no room designs yet. Start one from a floor plan or a single room size.</p>
            <Button onClick={() => router.push('/design/new')}>Design a room</Button>
          </div>
        )}
      </Modal>
    </>
  );
}
