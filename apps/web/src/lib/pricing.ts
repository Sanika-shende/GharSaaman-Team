/** Cart and order totals. Shared by the server (authoritative) and the UI (display). */
export interface PriceLine {
  pricePaise: number;
  qty: number;
  sellerId: string;
}

export interface Totals {
  subtotalPaise: number;
  shippingPaise: number;
  taxPaise: number;
  totalPaise: number;
  sellers: number;
}

export const PRICING = { freeShippingAbovePaise: 500000, shippingPerSellerPaise: 19900, gstPct: 18 };

export const lineAmount = (l: Pick<PriceLine, 'pricePaise' | 'qty'>) => Math.round(l.pricePaise * l.qty);

/**
 * Prices include GST. Shipping is charged per seller whose part of the order is below
 * the free-shipping threshold, because each seller ships separately.
 */
export function computeTotals(lines: PriceLine[]): Totals {
  const bySeller = new Map<string, number>();
  for (const l of lines) bySeller.set(l.sellerId, (bySeller.get(l.sellerId) ?? 0) + lineAmount(l));
  const subtotal = [...bySeller.values()].reduce((s, v) => s + v, 0);
  let shipping = 0;
  for (const v of bySeller.values()) if (v < PRICING.freeShippingAbovePaise) shipping += PRICING.shippingPerSellerPaise;
  const total = subtotal + shipping;
  const tax = Math.round((total * PRICING.gstPct) / (100 + PRICING.gstPct));
  return { subtotalPaise: subtotal, shippingPaise: shipping, taxPaise: tax, totalPaise: total, sellers: bySeller.size };
}

export function orderNumber(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  const rand = Math.floor(Math.random() * 1e6)
    .toString(36)
    .toUpperCase()
    .padStart(4, '0');
  return `GS-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${rand}`;
}

/** Order status from the statuses of its items. */
export function deriveOrderStatus(current: string, itemStatuses: string[]): string {
  if (current === 'PENDING_PAYMENT' || current === 'CANCELLED' || current === 'REFUNDED') return current;
  const live = itemStatuses.filter((s) => s !== 'CANCELLED' && s !== 'RETURNED');
  if (!live.length) return itemStatuses.every((s) => s === 'RETURNED') ? 'REFUNDED' : 'CANCELLED';
  if (live.every((s) => s === 'DELIVERED' || s === 'RETURN_REQUESTED')) return 'DELIVERED';
  if (live.some((s) => s === 'SHIPPED' || s === 'DELIVERED')) return 'SHIPPED';
  if (live.some((s) => s === 'PACKED')) return 'PROCESSING';
  return 'PAID';
}

export const RETURN_WINDOW_DAYS = 7;
