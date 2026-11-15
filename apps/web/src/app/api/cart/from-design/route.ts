import { z } from 'zod';
import { cartableLines } from '@gs/room-model';
import { addToCart, cartView, getCartId } from '@/server/cart';
import { designBoq, loadDesign, loadDesignByToken } from '@/server/designs';
import { body, HttpError, ok, route } from '@/server/http';
import { currentUser } from '@/server/session';

/** "Shop this room": every purchasable BOQ line of a design goes into the cart with the computed quantity. */
export const POST = route(async (req) => {
  const { designId, shareToken, lineKeys } = await body(req, z.object({ designId: z.string().optional(), shareToken: z.string().optional(), lineKeys: z.array(z.string()).optional() }));
  const loaded = shareToken ? await loadDesignByToken(shareToken) : designId ? await loadDesign(designId, await currentUser()) : null;
  if (!loaded) throw new HttpError(422, 'designId or shareToken required');
  const { boq, products } = await designBoq(loaded.plan, loaded.scene);
  const approved = new Set(products.filter((p) => p.status === 'APPROVED').map((p) => p.id));
  const lines = cartableLines(boq).filter((l) => approved.has(l.productId!) && (!lineKeys || lineKeys.includes(l.key)));
  if (!lines.length) throw new HttpError(409, 'Nothing to add: all items are marked as owned or unavailable');
  const cartId = (await getCartId(true))!;
  for (const l of lines) await addToCart(cartId, { productId: l.productId!, qty: l.qty, designId: loaded.design.id, surface: l.surface ?? null });
  return ok({ added: lines.length, cart: await cartView(cartId) });
});

export const dynamic = 'force-dynamic';
