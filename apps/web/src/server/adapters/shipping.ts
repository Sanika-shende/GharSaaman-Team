import { config } from '../config';

export interface ShipmentRequest {
  orderNumber: string;
  pickupPincode: string;
  deliveryPincode: string;
  weightKg: number;
  customer: { name: string; phone: string; address: string; city: string; state: string };
  items: { title: string; qty: number; pricePaise: number }[];
}

export interface ShipmentResult {
  provider: string;
  awb: string;
  trackingUrl: string;
}

export interface Serviceability {
  serviceable: boolean;
  etaDays: number;
  codAvailable: boolean;
}

let srToken: { token: string; at: number } | null = null;

async function shiprocketToken() {
  if (srToken && Date.now() - srToken.at < 9 * 24 * 3600 * 1000) return srToken.token;
  const res = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: config.shiprocket.email, password: config.shiprocket.password }),
  });
  if (!res.ok) throw new Error(`Shiprocket auth failed ${res.status}`);
  const j = (await res.json()) as { token: string };
  srToken = { token: j.token, at: Date.now() };
  return j.token;
}

export async function checkServiceability(pickup: string, delivery: string, weightKg = 5): Promise<Serviceability> {
  if (!/^\d{6}$/.test(delivery)) return { serviceable: false, etaDays: 0, codAvailable: false };
  if (config.shipping === 'shiprocket') {
    const t = await shiprocketToken();
    const url = new URL('https://apiv2.shiprocket.in/v1/external/courier/serviceability/');
    url.searchParams.set('pickup_postcode', pickup);
    url.searchParams.set('delivery_postcode', delivery);
    url.searchParams.set('weight', String(weightKg));
    url.searchParams.set('cod', '0');
    const res = await fetch(url, { headers: { authorization: `Bearer ${t}` } });
    const j = (await res.json()) as { data?: { available_courier_companies?: { estimated_delivery_days?: string; cod?: number }[] } };
    const c = j.data?.available_courier_companies ?? [];
    if (!c.length) return { serviceable: false, etaDays: 0, codAvailable: false };
    return { serviceable: true, etaDays: Number(c[0].estimated_delivery_days ?? 5), codAvailable: c.some((x) => x.cod === 1) };
  }
  // Mock: same first digit (zone) = 3 days, else 6 days.
  const eta = pickup[0] === delivery[0] ? 3 : 6;
  return { serviceable: true, etaDays: eta, codAvailable: false };
}

export async function createShipment(req: ShipmentRequest): Promise<ShipmentResult> {
  if (config.shipping === 'shiprocket') {
    const t = await shiprocketToken();
    const res = await fetch('https://apiv2.shiprocket.in/v1/external/orders/create/adhoc', {
      method: 'POST',
      headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        order_id: req.orderNumber,
        order_date: new Date().toISOString().slice(0, 16).replace('T', ' '),
        pickup_location: 'Primary',
        billing_customer_name: req.customer.name,
        billing_last_name: '',
        billing_address: req.customer.address,
        billing_city: req.customer.city,
        billing_pincode: req.deliveryPincode,
        billing_state: req.customer.state,
        billing_country: 'India',
        billing_phone: req.customer.phone,
        shipping_is_billing: true,
        order_items: req.items.map((i, n) => ({ name: i.title, sku: `${req.orderNumber}-${n}`, units: Math.ceil(i.qty), selling_price: i.pricePaise / 100 })),
        payment_method: 'Prepaid',
        sub_total: req.items.reduce((s, i) => s + (i.pricePaise * i.qty) / 100, 0),
        length: 100,
        breadth: 60,
        height: 60,
        weight: req.weightKg,
      }),
    });
    if (!res.ok) throw new Error(`Shiprocket order failed ${res.status}`);
    const j = (await res.json()) as { shipment_id: number; awb_code?: string };
    const awb = j.awb_code || String(j.shipment_id);
    return { provider: 'shiprocket', awb, trackingUrl: `https://shiprocket.co/tracking/${awb}` };
  }
  const awb = `GS${Date.now().toString().slice(-9)}${Math.floor(Math.random() * 90 + 10)}`;
  return { provider: 'mock', awb, trackingUrl: `/orders?track=${awb}` };
}
