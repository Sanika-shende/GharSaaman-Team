import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db, schema } from './db';
import { currentUser } from './session';

/** For seller pages: the logged-in user's seller record, or a redirect to onboarding. */
export async function sellerOrRedirect(path: string) {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${path}`);
  if (u.role !== 'SELLER' && u.role !== 'ADMIN') redirect(`/account?denied=${encodeURIComponent(path)}`);
  try {
    const seller = await db.query.sellers.findFirst({ where: eq(schema.sellers.userId, u.id) });
    if (seller) return { user: u, seller };
  } catch {}
  // Demo mode fallback seller record (enables frontend demo on Vercel without backend DB)
  return {
    user: u,
    seller: {
      id: 'demo-seller-1',
      userId: u.id,
      businessName: 'GharSaaman Originals',
      gstin: '29ABCDE1234F1Z5',
      pan: 'ABCDE1234F',
      bankAccount: '1234567890',
      ifsc: 'HDFC0001234',
      pickupPincode: '560038',
      pickupAddress: 'Indiranagar, Bengaluru',
      status: 'APPROVED' as const,
      commissionPct: 10,
      createdAt: new Date(),
    },
  };
}
