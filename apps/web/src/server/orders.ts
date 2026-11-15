import { and, eq, inArray, sql } from 'drizzle-orm';
import { computeTotals, deriveOrderStatus, lineAmount, orderNumber, RETURN_WINDOW_DAYS } from '@/lib/pricing';
import { config } from './config';
import { createPaymentOrder, refundPayment, verifyPayment } from './adapters/payments';
import { createShipment } from './adapters/shipping';
import { cartView, clearCart } from './cart';
import { db, schema } from './db';
import { HttpError, json } from './http';
import type { ItemStatus } from './db/schema';

export interface AddressInput {
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

/** Create an order from the cart (or a subset of its lines) and a payment order for it. */
export async function placeOrder(userId: string, cartId: string, address: AddressInput, opts: { itemIds?: string[] } = {}) {
  const cart = await cartView(cartId);
  const items = opts.itemIds?.length ? cart.items.filter((i) => opts.itemIds!.includes(i.id)) : cart.items;
  if (!items.length) throw new HttpError(400, 'Your cart is empty');
  const bad = items.filter((i) => !i.available);
  if (bad.length) throw new HttpError(409, 'Some items are out of stock', bad.map((b) => b.product.title));
  const totals = computeTotals(items.map((i) => ({ pricePaise: i.product.pricePaise, qty: i.qty, sellerId: i.product.sellerId })));
  const number = orderNumber();
  const designId = items.find((i) => i.designId)?.designId ?? null;

  const pay = await createPaymentOrder({ amountPaise: totals.totalPaise, receipt: number, notes: { userId } });

  const order = await db.transaction(async (tx) => {
    const [o] = await tx
      .insert(schema.orders)
      .values({
        number,
        userId,
        status: 'PENDING_PAYMENT',
        subtotalPaise: totals.subtotalPaise,
        shippingPaise: totals.shippingPaise,
        taxPaise: totals.taxPaise,
        totalPaise: totals.totalPaise,
        address: JSON.stringify(address),
        designId,
      })
      .returning();
    await tx.insert(schema.orderItems).values(
      items.map((i) => ({
        orderId: o.id,
        productId: i.product.id,
        sellerId: i.product.sellerId,
        title: i.product.title,
        qty: i.qty,
        unit: i.product.unit,
        unitPricePaise: i.product.pricePaise,
        amountPaise: lineAmount({ pricePaise: i.product.pricePaise, qty: i.qty }),
        variant: i.variant,
      })),
    );
    await tx.insert(schema.payments).values({
      orderId: o.id,
      provider: pay.provider,
      providerOrderId: pay.providerOrderId,
      amountPaise: pay.amountPaise,
    });
    return o;
  });

  return { order, payment: pay.client, provider: pay.provider, cartItemIds: items.map((i) => i.id) };
}

/**
 * Confirm a payment and fulfil the order: decrement stock, open one shipment per
 * seller, clear the purchased lines from the cart. Safe to call twice.
 */
export async function confirmPayment(p: { orderId: string; userId?: string; paymentId: string; signature: string; cartId?: string | null }) {
  const order = await db.query.orders.findFirst({ where: eq(schema.orders.id, p.orderId) });
  if (!order || (p.userId && order.userId !== p.userId)) throw new HttpError(404, 'Order not found');
  const payment = await db.query.payments.findFirst({ where: eq(schema.payments.orderId, order.id) });
  if (!payment) throw new HttpError(404, 'Payment not found');
  if (payment.status === 'CAPTURED') return order;
  const valid =
    payment.provider === 'mock' ? config.payment === 'mock' : verifyPayment({ provider: payment.provider, providerOrderId: payment.providerOrderId, paymentId: p.paymentId, signature: p.signature });
  if (!valid) {
    await db.update(schema.payments).set({ status: 'FAILED' }).where(eq(schema.payments.id, payment.id));
    throw new HttpError(400, 'Payment could not be verified');
  }
  return fulfil(order.id, p.paymentId, p.cartId ?? null);
}

export async function fulfil(orderId: string, providerPaymentId: string, cartId: string | null) {
  const order = (await db.query.orders.findFirst({ where: eq(schema.orders.id, orderId) }))!;
  const items = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
  await db.transaction(async (tx) => {
    await tx.update(schema.payments).set({ status: 'CAPTURED', providerPaymentId }).where(eq(schema.payments.orderId, orderId));
    await tx.update(schema.orders).set({ status: 'PAID' }).where(eq(schema.orders.id, orderId));
    for (const it of items) {
      await tx
        .update(schema.products)
        .set({ stock: sql`max(0, ${schema.products.stock} - ${Math.ceil(it.qty)})` })
        .where(eq(schema.products.id, it.productId));
    }
  });
  if (cartId) {
    const cartLines = await db.select().from(schema.cartItems).where(eq(schema.cartItems.cartId, cartId));
    const bought = new Set(items.map((i) => i.productId));
    await clearCart(
      cartId,
      cartLines.filter((c) => bought.has(c.productId)).map((c) => c.id),
    );
  }
  return (await db.query.orders.findFirst({ where: eq(schema.orders.id, order.id) }))!;
}

export async function orderDetail(orderId: string) {
  const order = await db.query.orders.findFirst({
    where: eq(schema.orders.id, orderId),
    with: { items: { with: { product: true, seller: true, returns: true, shipment: true } }, payment: true, shipments: true },
  });
  if (!order) return null;
  return { ...order, address: json<AddressInput>(order.address, {} as AddressInput) };
}

async function refreshOrderStatus(orderId: string) {
  const order = await db.query.orders.findFirst({ where: eq(schema.orders.id, orderId) });
  if (!order) return;
  const items = await db.select({ status: schema.orderItems.status }).from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
  const status = deriveOrderStatus(order.status, items.map((i) => i.status)) as typeof order.status;
  if (status !== order.status) await db.update(schema.orders).set({ status }).where(eq(schema.orders.id, orderId));
}

const NEXT: Record<string, ItemStatus[]> = {
  PLACED: ['PACKED', 'CANCELLED'],
  PACKED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
};

/** Seller moves their items forward: PLACED → PACKED → SHIPPED → DELIVERED. */
export async function sellerUpdateItems(sellerId: string, orderId: string, status: ItemStatus) {
  const order = await db.query.orders.findFirst({ where: eq(schema.orders.id, orderId) });
  if (!order || order.status === 'PENDING_PAYMENT') throw new HttpError(404, 'Order not found');
  const items = await db
    .select()
    .from(schema.orderItems)
    .where(and(eq(schema.orderItems.orderId, orderId), eq(schema.orderItems.sellerId, sellerId)));
  if (!items.length) throw new HttpError(404, 'No items for this seller');
  const movable = items.filter((i) => NEXT[i.status]?.includes(status));
  if (!movable.length) throw new HttpError(409, `Items cannot move to ${status}`);
  let shipmentId: string | undefined;
  if (status === 'SHIPPED') {
    const seller = (await db.query.sellers.findFirst({ where: eq(schema.sellers.id, sellerId) }))!;
    const addr = json<AddressInput>(order.address, {} as AddressInput);
    const s = await createShipment({
      orderNumber: `${order.number}-${seller.id.slice(0, 4)}`,
      pickupPincode: seller.pickupPincode,
      deliveryPincode: addr.pincode,
      weightKg: 10,
      customer: { name: addr.name, phone: addr.phone, address: [addr.line1, addr.line2].filter(Boolean).join(', '), city: addr.city, state: addr.state },
      items: movable.map((i) => ({ title: i.title, qty: i.qty, pricePaise: i.unitPricePaise })),
    });
    const [row] = await db
      .insert(schema.shipments)
      .values({
        orderId,
        sellerId,
        provider: s.provider,
        awb: s.awb,
        trackingUrl: s.trackingUrl,
        status: 'IN_TRANSIT',
        events: JSON.stringify([{ at: new Date().toISOString(), status: 'PICKED_UP', note: `Picked up from ${seller.businessName}` }]),
      })
      .returning();
    shipmentId = row.id;
  }
  if (status === 'DELIVERED') {
    const shipIds = [...new Set(movable.map((i) => i.shipmentId).filter(Boolean))] as string[];
    for (const sid of shipIds) {
      const sh = await db.query.shipments.findFirst({ where: eq(schema.shipments.id, sid) });
      const events = json<unknown[]>(sh?.events, []);
      events.push({ at: new Date().toISOString(), status: 'DELIVERED', note: 'Delivered' });
      await db.update(schema.shipments).set({ status: 'DELIVERED', events: JSON.stringify(events) }).where(eq(schema.shipments.id, sid));
    }
  }
  await db
    .update(schema.orderItems)
    .set({ status, ...(shipmentId ? { shipmentId } : {}) })
    .where(inArray(schema.orderItems.id, movable.map((i) => i.id)));
  if (status === 'CANCELLED') await refundItems(orderId, movable.map((i) => i.id));
  if (order.status === 'PAID' || order.status === 'PROCESSING' || order.status === 'SHIPPED') {
    if (order.status === 'PAID') await db.update(schema.orders).set({ status: 'PROCESSING' }).where(eq(schema.orders.id, orderId));
  }
  await refreshOrderStatus(orderId);
}

export async function cancelOrderByCustomer(userId: string, orderId: string) {
  const order = await db.query.orders.findFirst({ where: and(eq(schema.orders.id, orderId), eq(schema.orders.userId, userId)) });
  if (!order) throw new HttpError(404, 'Order not found');
  if (order.status === 'PENDING_PAYMENT') {
    await db.update(schema.orders).set({ status: 'CANCELLED' }).where(eq(schema.orders.id, orderId));
    return;
  }
  const items = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
  const cancellable = items.filter((i) => i.status === 'PLACED' || i.status === 'PACKED');
  if (!cancellable.length) throw new HttpError(409, 'Items already shipped. Request a return after delivery.');
  await db.update(schema.orderItems).set({ status: 'CANCELLED' }).where(inArray(schema.orderItems.id, cancellable.map((i) => i.id)));
  await refundItems(orderId, cancellable.map((i) => i.id));
  await refreshOrderStatus(orderId);
}

async function refundItems(orderId: string, itemIds: string[]) {
  const pay = await db.query.payments.findFirst({ where: eq(schema.payments.orderId, orderId) });
  if (!pay || pay.status !== 'CAPTURED') return;
  const items = await db.select().from(schema.orderItems).where(inArray(schema.orderItems.id, itemIds));
  const amount = items.reduce((s, i) => s + i.amountPaise, 0);
  if (amount > 0) await refundPayment({ provider: pay.provider, providerPaymentId: pay.providerPaymentId, amountPaise: amount });
  for (const it of items) {
    await db
      .update(schema.products)
      .set({ stock: sql`${schema.products.stock} + ${Math.ceil(it.qty)}` })
      .where(eq(schema.products.id, it.productId));
  }
}

export async function requestReturn(userId: string, orderItemId: string, reason: string) {
  const item = await db.query.orderItems.findFirst({ where: eq(schema.orderItems.id, orderItemId), with: { order: true, shipment: true } });
  if (!item || item.order.userId !== userId) throw new HttpError(404, 'Item not found');
  if (item.status !== 'DELIVERED') throw new HttpError(409, 'Returns open after delivery');
  const deliveredAt = item.shipment?.updatedAt ?? item.order.updatedAt;
  if (Date.now() - new Date(deliveredAt).getTime() > RETURN_WINDOW_DAYS * 86400000) throw new HttpError(409, `Return window of ${RETURN_WINDOW_DAYS} days has passed`);
  const [r] = await db.insert(schema.returnRequests).values({ orderItemId, userId, reason }).returning();
  await db.update(schema.orderItems).set({ status: 'RETURN_REQUESTED' }).where(eq(schema.orderItems.id, orderItemId));
  return r;
}

export async function resolveReturn(returnId: string, approve: boolean, sellerId?: string) {
  const r = await db.query.returnRequests.findFirst({ where: eq(schema.returnRequests.id, returnId), with: { orderItem: true } });
  if (!r || (sellerId && r.orderItem.sellerId !== sellerId)) throw new HttpError(404, 'Return not found');
  if (r.status !== 'REQUESTED') throw new HttpError(409, 'Already resolved');
  if (approve) {
    await refundItems(r.orderItem.orderId, [r.orderItemId]);
    await db.update(schema.returnRequests).set({ status: 'REFUNDED' }).where(eq(schema.returnRequests.id, returnId));
    await db.update(schema.orderItems).set({ status: 'RETURNED' }).where(eq(schema.orderItems.id, r.orderItemId));
  } else {
    await db.update(schema.returnRequests).set({ status: 'REJECTED' }).where(eq(schema.returnRequests.id, returnId));
    await db.update(schema.orderItems).set({ status: 'DELIVERED' }).where(eq(schema.orderItems.id, r.orderItemId));
  }
  await refreshOrderStatus(r.orderItem.orderId);
}

/** Settle delivered, unreturned items into a payout per seller, minus commission. */
export async function runPayouts() {
  const sellers = await db.select().from(schema.sellers);
  const settled = new Set<string>();
  for (const p of await db.select({ itemIds: schema.payouts.itemIds }).from(schema.payouts)) for (const id of json<string[]>(p.itemIds, [])) settled.add(id);
  const created = [];
  for (const s of sellers) {
    const items = (await db.select().from(schema.orderItems).where(and(eq(schema.orderItems.sellerId, s.id), eq(schema.orderItems.status, 'DELIVERED')))).filter(
      (i) => !settled.has(i.id),
    );
    if (!items.length) continue;
    const gross = items.reduce((sum, i) => sum + i.amountPaise, 0);
    const fee = Math.round((gross * s.commissionPct) / 100);
    const [p] = await db
      .insert(schema.payouts)
      .values({ sellerId: s.id, amountPaise: gross - fee, feePaise: fee, itemIds: JSON.stringify(items.map((i) => i.id)) })
      .returning();
    created.push(p);
  }
  return created;
}
