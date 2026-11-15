'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/', label: 'Home', d: 'M3 11l9-7 9 7v9h-6v-6H9v6H3z' },
  { href: '/design', label: 'Design', d: 'M4 4h16v16H4zM4 12h8M12 4v16' },
  { href: '/studio', label: 'AI Studio', d: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z' },
  { href: '/shop', label: 'Shop', d: 'M5 8h14l-1 12H6zM9 8a3 3 0 016 0' },
  { href: '/account', label: 'Account', d: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0' },
];

export function MobileNav() {
  const path = usePathname();
  if (/^\/design\/[^/]+\/d\//.test(path)) return null; // full-screen editor
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-white sm:hidden" aria-label="Bottom">
      {items.map((i) => {
        const active = i.href === '/' ? path === '/' : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active ? 'text-brand' : 'text-ink-4'}`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
              <path d={i.d} />
            </svg>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
