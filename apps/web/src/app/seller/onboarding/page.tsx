import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db, schema } from '@/server/db';
import { currentUser } from '@/server/session';
import { OnboardingForm } from './OnboardingForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Become a seller' };

export default async function Onboarding() {
  const u = await currentUser();
  if (!u) redirect('/login?next=/seller/onboarding');
  const s = await db.query.sellers.findFirst({ where: eq(schema.sellers.userId, u.id) });
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-3xl font-extrabold">Sell on GharSaaman</h1>
      <p className="mb-6 mt-1 text-sm text-ink-3">Tell us about your business. We verify GSTIN and bank details before your products go live.</p>
      <OnboardingForm initial={s ? { businessName: s.businessName, gstin: s.gstin ?? '', pan: s.pan ?? '', ifsc: s.ifsc ?? '', pickupPincode: s.pickupPincode, pickupAddress: s.pickupAddress ?? '' } : undefined} />
    </div>
  );
}
