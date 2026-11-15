'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useToast } from './toast';

export function WishlistButton({ productId, initial }: { productId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const toast = useToast();
  async function toggle() {
    try {
      if (on) await api(`/api/wishlist?productId=${productId}`, { method: 'DELETE' });
      else await api('/api/wishlist', { body: { productId } });
      setOn(!on);
    } catch (e) {
      if ((e as { status?: number }).status === 401) window.location.href = `/login?next=${encodeURIComponent(location.pathname)}`;
      else toast((e as Error).message, 'bad');
    }
  }
  return (
    <button onClick={toggle} aria-pressed={on} className="flex h-12 items-center justify-center gap-2 rounded-xl border border-line-2 px-4 text-sm font-semibold text-ink-2 hover:bg-canvas">
      <svg width="18" height="18" viewBox="0 0 24 24" fill={on ? '#B93D12' : 'none'} stroke={on ? '#B93D12' : 'currentColor'} strokeWidth="2" aria-hidden="true">
        <path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0112 6a5.5 5.5 0 019.5 6c-2.5 4.5-9.5 9-9.5 9z" />
      </svg>
      {on ? 'Saved' : 'Save'}
    </button>
  );
}
