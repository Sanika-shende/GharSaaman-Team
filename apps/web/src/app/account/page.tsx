import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db, schema } from '@/server/db';
import { currentUser } from '@/server/session';
import { AccountForms } from './AccountForms';

export const metadata = { title: 'Account' };
export const dynamic = 'force-dynamic';

export default async function AccountPage({ searchParams }: { searchParams: { welcome?: string; denied?: string } }) {
  const u = await currentUser();
  if (!u) redirect('/login?next=/account');

  let addresses: any[] = [];
  let seller: { status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'; businessName: string } | null = null;

  try {
    addresses = await db.select().from(schema.addresses).where(eq(schema.addresses.userId, u.id));
    const sellerRow = await db.query.sellers.findFirst({ where: eq(schema.sellers.userId, u.id) });
    if (sellerRow) seller = { status: sellerRow.status, businessName: sellerRow.businessName };
  } catch {
    // Demo fallback for frontend-only Vercel deployment
    addresses = [
      {
        id: 'demo-addr-1',
        userId: u.id,
        name: u.name || 'Priya Sharma',
        phone: u.phone || '9666666666',
        line1: 'Flat 1204, Prestige Lakeside',
        line2: 'Varthur Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560087',
        isDefault: true,
      },
    ];
    if (u.role === 'SELLER') {
      seller = { status: 'APPROVED', businessName: 'GharSaaman Originals' };
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {searchParams.welcome && <div className="mb-6 rounded-xl bg-brand-soft p-4 text-sm">Welcome! Add your name so designers and sellers know who you are.</div>}
      {searchParams.denied && <div className="mb-6 rounded-xl bg-[#FFFAEB] p-4 text-sm">That area needs a different account type. Switch below if it applies to you.</div>}
      <h1 className="mb-6 font-display text-3xl font-extrabold">Your account</h1>
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['/design', 'My designs'],
          ['/orders', 'My orders'],
          ['/wishlist', 'Wishlist'],
          ['/cart', 'Cart'],
        ].map(([h, l]) => (
          <Link key={h} href={h} className="rounded-2xl border border-line p-4 text-sm font-semibold hover:border-ink">
            {l} →
          </Link>
        ))}
      </div>
      <AccountForms user={{ name: u.name ?? '', email: u.email ?? '', phone: u.phone, role: u.role }} addresses={addresses} seller={seller ? { status: seller.status, businessName: seller.businessName } : null} />
    </div>
  );
}
