import { z } from 'zod';
import { addToCart, cartView, getCartId } from '@/server/cart';
import { body, ok, route } from '@/server/http';

export const GET = route(async () => ok(await cartView(await getCartId(false))));

export const POST = route(async (req) => {
  const data = await body(
    req,
    z.object({ productId: z.string(), qty: z.number().positive().max(10000).default(1), variant: z.string().max(40).optional(), designId: z.string().optional(), surface: z.string().optional() }),
  );
  const cartId = (await getCartId(true))!;
  await addToCart(cartId, data);
  return ok(await cartView(cartId));
});

export const dynamic = 'force-dynamic';
