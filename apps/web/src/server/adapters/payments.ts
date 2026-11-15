import crypto from 'node:crypto';
import { config } from '../config';

export interface ProviderOrder {
  provider: 'mock' | 'razorpay';
  providerOrderId: string;
  amountPaise: number;
  /** Data the browser needs to open the checkout. */
  client: Record<string, unknown>;
}

export async function createPaymentOrder(opts: { amountPaise: number; receipt: string; notes?: Record<string, string> }): Promise<ProviderOrder> {
  if (config.payment === 'razorpay') {
    const { keyId, keySecret } = config.razorpay;
    if (!keyId || !keySecret) throw new Error('Razorpay keys missing');
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        authorization: 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64'),
        'content-type': 'application/json',
      },
      body: JSON.stringify({ amount: opts.amountPaise, currency: 'INR', receipt: opts.receipt, notes: opts.notes }),
    });
    if (!res.ok) throw new Error(`Razorpay order failed: ${res.status} ${await res.text()}`);
    const o = (await res.json()) as { id: string; amount: number };
    return { provider: 'razorpay', providerOrderId: o.id, amountPaise: o.amount, client: { keyId, orderId: o.id, amount: o.amount, currency: 'INR' } };
  }
  const id = `mock_order_${crypto.randomBytes(8).toString('hex')}`;
  return { provider: 'mock', providerOrderId: id, amountPaise: opts.amountPaise, client: { orderId: id, amount: opts.amountPaise, currency: 'INR' } };
}

/** HMAC used by Razorpay checkout: sha256(order_id|payment_id, key_secret). */
export function razorpaySignature(orderId: string, paymentId: string, secret: string) {
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** Verify the payment the browser reports. Mock payments are signed with the session secret. */
export function verifyPayment(p: { provider: string; providerOrderId: string; paymentId: string; signature: string }): boolean {
  if (p.provider === 'razorpay') {
    return safeEqual(razorpaySignature(p.providerOrderId, p.paymentId, config.razorpay.keySecret), p.signature);
  }
  return safeEqual(mockSignature(p.providerOrderId, p.paymentId), p.signature);
}

export function mockSignature(orderId: string, paymentId: string) {
  return crypto.createHmac('sha256', config.sessionSecret).update(`${orderId}|${paymentId}`).digest('hex');
}

export function verifyWebhook(rawBody: string, signature: string | null): boolean {
  if (!signature || !config.razorpay.webhookSecret) return false;
  const exp = crypto.createHmac('sha256', config.razorpay.webhookSecret).update(rawBody).digest('hex');
  return safeEqual(exp, signature);
}

export async function refundPayment(p: { provider: string; providerPaymentId: string | null; amountPaise: number }) {
  if (p.provider === 'razorpay' && p.providerPaymentId) {
    const { keyId, keySecret } = config.razorpay;
    const res = await fetch(`https://api.razorpay.com/v1/payments/${p.providerPaymentId}/refund`, {
      method: 'POST',
      headers: { authorization: 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64'), 'content-type': 'application/json' },
      body: JSON.stringify({ amount: p.amountPaise }),
    });
    if (!res.ok) throw new Error(`Refund failed: ${res.status}`);
    return (await res.json()) as { id: string };
  }
  return { id: `mock_refund_${Date.now()}` };
}
