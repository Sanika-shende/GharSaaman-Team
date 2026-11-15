import Link from 'next/link';
import { currentUser } from '@/server/session';
import { CartBadge } from './CartBadge';
import { HeaderUser } from './HeaderUser';
import { Logo } from './Logo';
import { NavLinks } from './NavLinks';

export async function Header() {
  const user = await currentUser().catch(() => null);
  const links = [
    { href: '/design', label: 'Design' },
    { href: '/studio', label: 'AI Studio' },
    { href: '/shop', label: 'Shop' },
    ...(user?.role === 'DESIGNER' || user?.role === 'ADMIN' ? [{ href: '/pro', label: 'Pro' }] : []),
    ...(user?.role === 'SELLER' ? [{ href: '/seller', label: 'Seller' }] : []),
    ...(user?.role === 'ADMIN' ? [{ href: '/admin', label: 'Admin' }] : []),
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Logo />
        <NavLinks links={links} />
        <form action="/shop/search" className="ml-auto hidden max-w-xs flex-1 md:block">
          <label className="flex h-9 items-center gap-2 rounded-[10px] border border-line-2 px-3 text-sm">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#667085" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
            <input name="q" placeholder="Search sofas, louvers, tiles…" className="w-full bg-transparent outline-none" aria-label="Search products" />
          </label>
        </form>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <Link href="/wishlist" className="hidden rounded-lg p-2 text-ink-2 hover:bg-canvas sm:block" aria-label="Wishlist">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0112 6a5.5 5.5 0 019.5 6c-2.5 4.5-9.5 9-9.5 9z" /></svg>
          </Link>
          <CartBadge />
          <HeaderUser initialUser={user ? { name: user.name, phone: user.phone, role: user.role } : null} />
        </div>
      </div>
    </header>
  );
}
