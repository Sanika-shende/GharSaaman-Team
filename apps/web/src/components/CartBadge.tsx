'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export function CartBadge() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const load = () =>
      fetch('/api/cart')
        .then((r) => r.json())
        .then((c) => setN(c.count ?? 0))
        .catch(() => {});
    load();
    const on = (e: Event) => {
      const d = (e as CustomEvent<number | undefined>).detail;
      if (typeof d === 'number') setN(d);
      else load();
    };
    window.addEventListener('gs:cart', on);
    return () => window.removeEventListener('gs:cart', on);
  }, []);
  return (
    <Link href="/cart" className="relative rounded-lg p-2 text-ink-2 hover:bg-canvas" aria-label={`Cart, ${n} items`}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 4h2l2.4 11h11l2-8H6.2" /><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /></svg>
      {n > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">{n}</span>}
    </Link>
  );
}
