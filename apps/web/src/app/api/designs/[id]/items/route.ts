import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { checkPlacement, newId, polygonCentroid, type PlacedItem } from '@gs/room-model';
import { db, schema } from '@/server/db';
import { toDTO, toLite } from '@/server/catalog';
import { loadDesign, saveScene, productsMapForScene } from '@/server/designs';
import { body, HttpError, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

/** Drop a catalogue product into a design at the first free spot near the room centre. */
export const POST = route(async (req, { params }) => {
  const u = await requireUser();
  const d = await loadDesign(params.id, u);
  const { productId } = await body(req, z.object({ productId: z.string() }));
  const row = await db.query.products.findFirst({ where: eq(schema.products.id, productId) });
  if (!row || row.status !== 'APPROVED') throw new HttpError(404, 'Product not found');
  if (row.kind === 'finish') throw new HttpError(422, 'Finishes are applied to a wall, floor or ceiling in the editor');
  const room = d.plan.rooms.find((r) => r.id === d.design.roomId)!;
  const map = await productsMapForScene(d.scene, [toLite(toDTO(row))]);
  const c = polygonCentroid(room.polygon);
  let placed: PlacedItem | null = null;
  outer: for (let r = 0; r <= 300; r += 30) {
    for (let a = 0; a < 360; a += r === 0 ? 360 : 45) {
      const pos = { x: Math.round(c.x + r * Math.cos((a * Math.PI) / 180)), y: Math.round(c.y + r * Math.sin((a * Math.PI) / 180)) };
      const cand: PlacedItem = { id: newId('it'), productId, position: pos, elevation: row.wallMounted ? 90 : 0, rotation: 0 };
      if (!checkPlacement(d.plan, room, cand, d.scene.items, map).some((i) => i.severity === 'error')) {
        placed = cand;
        break outer;
      }
    }
  }
  placed ??= { id: newId('it'), productId, position: c, elevation: 0, rotation: 0 };
  const scene = { ...d.scene, items: [...d.scene.items, placed] };
  await saveScene(d.design.id, scene);
  return ok({ item: placed, designId: d.design.id, projectId: d.project.id });
});

export const dynamic = 'force-dynamic';
