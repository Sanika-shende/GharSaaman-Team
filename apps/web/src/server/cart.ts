import { and, eq, inArray } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { computeTotals, lineAmount } from '@/lib/pricing';
import { toDTO } from './catalog';
import { db, schema } from './db';
import { HttpError } from './http';
import { getSession } from './session';

export const CART_COOKIE = 'gs_cart';

/** The cart for this browser: the user's cart when logged in, else a guest cart in a cookie. */
export async function getCartId(create: boolean): Promise<string | null> {
  const s = await getSession();
  const guestId = cookies().get(CART_COOKIE)?.value;
  if (s) {
    let cart = await db.query.carts.findFirst({ where: eq(schema.carts.userId, s.sub) });
    if (!cart) {
      if (!create && !guestId) return null;
      [cart] = await db.insert(schema.carts).values({ userId: s.sub }).returning();
    }
    if (guestId && guestId !== cart.id) {
      await mergeCarts(guestId, cart.id);
      cookies().delete(CART_COOKIE);
    }
    return cart.id;
  }
  if (guestId) {
    const c = await db.query.carts.findFirst({ where: eq(schema.carts.id, guestId) });
    if (c && !c.userId) return c.id;
  }
  if (!create) return null;
  const [c] = await db.insert(schema.carts).values({}).returning();
  cookies().set(CART_COOKIE, c.id, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 60 });
  return c.id;
}

async function mergeCarts(fromId: string, toId: string) {
  const from = await db.query.carts.findFirst({ where: eq(schema.carts.id, fromId) });
  if (!from || from.userId) return;
  const items = await db.select().from(schema.cartItems).where(eq(schema.cartItems.cartId, fromId));
  for (const it of items) await addToCart(toId, { productId: it.productId, qty: it.qty, variant: it.variant, designId: it.designId, surface: it.surface });
  await db.delete(schema.carts).where(eq(schema.carts.id, fromId));
}

export async function addToCart(
  cartId: string,
  it: { productId: string; qty: number; variant?: string | null; designId?: string | null; surface?: string | null },
) {
  const product = await db.query.products.findFirst({ where: eq(schema.products.id, it.productId) });
  if (!product || product.status !== 'APPROVED') throw new HttpError(404, 'Product not available');
  if (it.qty <= 0) throw new HttpError(422, 'Quantity must be positive');
  const existing = await db
    .select()
    .from(schema.cartItems)
    .where(and(eq(schema.cartItems.cartId, cartId), eq(schema.cartItems.productId, it.productId)));
  const same = existing.find((e) => (e.variant ?? null) === (it.variant ?? null));
  if (same) {
    await db
      .update(schema.cartItems)
      .set({ qty: same.qty + it.qty, designId: it.designId ?? same.designId, surface: it.surface ?? same.surface })
      .where(eq(schema.cartItems.id, same.id));
  } else {
    await db.insert(schema.cartItems).values({ cartId, productId: it.productId, qty: it.qty, variant: it.variant ?? null, designId: it.designId ?? null, surface: it.surface ?? null });
  }
  await db.update(schema.carts).set({ updatedAt: new Date() }).where(eq(schema.carts.id, cartId));
}

export async function cartView(cartId: string | null) {
  if (!cartId) return { id: null, items: [], totals: computeTotals([]), count: 0, issues: [] as string[] };
  const rows = await db
    .select({ item: schema.cartItems, product: schema.products, sellerName: schema.sellers.businessName })
    .from(schema.cartItems)
    .innerJoin(schema.products, eq(schema.products.id, schema.cartItems.productId))
    .innerJoin(schema.sellers, eq(schema.sellers.id, schema.products.sellerId))
    .where(eq(schema.cartItems.cartId, cartId));
  const issues: string[] = [];
  const items = rows.map((r) => {
    const p = toDTO(r.product, { sellerName: r.sellerName });
    const available = r.product.status === 'APPROVED' && r.product.stock >= Math.ceil(r.item.qty);
    if (!available) issues.push(`${p.title}: only ${r.product.stock} ${p.unit} in stock`);
    return {
      id: r.item.id,
      qty: r.item.qty,
      variant: r.item.variant,
      designId: r.item.designId,
      surface: r.item.surface,
      amountPaise: lineAmount({ pricePaise: p.pricePaise, qty: r.item.qty }),
      available,
      product: p,
    };
  });
  const totals = computeTotals(items.map((i) => ({ pricePaise: i.product.pricePaise, qty: i.qty, sellerId: i.product.sellerId })));
  return { id: cartId, items, totals, count: items.length, issues };
}

export async function updateCartItem(cartId: string, itemId: string, qty: number) {
  if (qty <= 0) {
    await db.delete(schema.cartItems).where(and(eq(schema.cartItems.id, itemId), eq(schema.cartItems.cartId, cartId)));
  } else {
    await db.update(schema.cartItems).set({ qty }).where(and(eq(schema.cartItems.id, itemId), eq(schema.cartItems.cartId, cartId)));
  }
}

export async function clearCart(cartId: string, itemIds?: string[]) {
  if (itemIds?.length) await db.delete(schema.cartItems).where(and(eq(schema.cartItems.cartId, cartId), inArray(schema.cartItems.id, itemIds)));
  else await db.delete(schema.cartItems).where(eq(schema.cartItems.cartId, cartId));
}
