import Link from 'next/link';
import type { ReactNode } from 'react';

const NAV = [
  ['/seller', 'Dashboard'],
  ['/seller/products', 'Products'],
  ['/seller/orders', 'Orders'],
  ['/seller/payouts', 'Payouts'],
];

export default function SellerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <nav className="scrollbar-none mb-6 flex gap-1 overflow-x-auto border-b border-line pb-2" aria-label="Seller">
        <span className="mr-3 shrink-0 self-center text-xs font-bold uppercase tracking-wide text-brand">Seller hub</span>
        {NAV.map(([h, l]) => (
          <Link key={h} href={h} className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold text-ink-2 hover:bg-canvas">
            {l}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
