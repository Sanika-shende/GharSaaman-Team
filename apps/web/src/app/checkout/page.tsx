import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { config } from '@/server/config';
import { db, schema } from '@/server/db';
import { currentUser } from '@/server/session';
import { CheckoutView } from './CheckoutView';

export const metadata = { title: 'Checkout' };
export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const u = await currentUser();
  if (!u) redirect('/login?next=/checkout');
  const addresses = await db.select().from(schema.addresses).where(eq(schema.addresses.userId, u.id));
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 font-display text-3xl font-extrabold">Checkout</h1>
      <CheckoutView addresses={addresses} provider={config.payment} user={{ name: u.name ?? '', phone: u.phone }} />
    </div>
  );
}
