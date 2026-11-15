import { z } from 'zod';
import { cartView, getCartId, updateCartItem } from '@/server/cart';
import { body, HttpError, ok, route } from '@/server/http';

export const PATCH = route(async (req, { params }) => {
  const { qty } = await body(req, z.object({ qty: z.number().min(0).max(10000) }));
  const cartId = await getCartId(false);
  if (!cartId) throw new HttpError(404, 'No cart');
  await updateCartItem(cartId, params.itemId, qty);
  return ok(await cartView(cartId));
});

export const DELETE = route(async (_req, { params }) => {
  const cartId = await getCartId(false);
  if (!cartId) throw new HttpError(404, 'No cart');
  await updateCartItem(cartId, params.itemId, 0);
  return ok(await cartView(cartId));
});

export const dynamic = 'force-dynamic';
