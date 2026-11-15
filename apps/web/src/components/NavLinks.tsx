'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="hidden items-center gap-1 sm:flex" aria-label="Main">
      {links.map((l) => {
        const active = path === l.href || path.startsWith(l.href + '/');
        return (
          <Link key={l.href} href={l.href} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${active ? 'bg-canvas text-ink' : 'text-ink-3 hover:text-ink'}`}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
