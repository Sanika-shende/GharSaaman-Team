import { z } from 'zod';
import { autoDesign, type RoomDesign, type SurfaceKey } from '@gs/room-model';
import { catalogueLite } from '@/server/catalog';
import { designBoq, loadDesign } from '@/server/designs';
import { body, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

/**
 * Re-run the designer on part of a room, e.g. only the TV wall, or "give me
 * another option for the floor". Returns a proposed scene; the editor decides to keep it.
 */
export const POST = route(async (req, { params }) => {
  const u = await requireUser();
  const d = await loadDesign(params.id, u);
  const data = await body(
    req,
    z.object({
      scene: z.any().optional(),
      style: z.string().optional(),
      budget: z.enum(['value', 'mid', 'premium']).optional(),
      scope: z.array(z.string()).optional(),
      furnish: z.boolean().optional(),
      variant: z.number().int().min(0).max(20).optional(),
    }),
  );
  const base = (data.scene as RoomDesign) ?? d.scene;
  const products = await catalogueLite();
  const scope = data.scope as SurfaceKey[] | undefined;
  const scene = autoDesign({
    plan: d.plan,
    roomId: d.design.roomId,
    products,
    base: data.furnish ? { ...base, items: base.items.filter((i) => i.locked || i.owned) } : base,
    style: data.style ?? base.style,
    budget: data.budget,
    scope,
    furnish: data.furnish ?? false,
    variant: data.variant,
  });
  if (!data.furnish) scene.items = base.items;
  const { boq } = await designBoq(d.plan, scene);
  return ok({ scene, boq });
});

export const dynamic = 'force-dynamic';
