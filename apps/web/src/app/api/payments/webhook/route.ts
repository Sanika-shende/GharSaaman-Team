import { eq } from 'drizzle-orm';
import { verifyWebhook } from '@/server/adapters/payments';
import { db, schema } from '@/server/db';
import { fulfil } from '@/server/orders';

/** Razorpay webhook (payment.captured). Backs up the browser-side verify call. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get('x-razorpay-signature'))) return new Response('bad signature', { status: 400 });
  const evt = JSON.parse(raw) as { event: string; payload?: { payment?: { entity?: { id: string; order_id: string } } } };
  const ent = evt.payload?.payment?.entity;
  if (evt.event === 'payment.captured' && ent) {
    const pay = await db.query.payments.findFirst({ where: eq(schema.payments.providerOrderId, ent.order_id) });
    if (pay && pay.status !== 'CAPTURED') await fulfil(pay.orderId, ent.id, null);
  }
  return new Response('ok');
}

export const dynamic = 'force-dynamic';
