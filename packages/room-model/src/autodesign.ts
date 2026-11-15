/**
 * Rule-based room designer. It produces a complete RoomDesign (finishes for every
 * surface plus furniture placed against the right walls) from catalogue products.
 *
 * This is what "AI designs the whole room" uses for the 3D model. Image-generation
 * models (services/ai) then render photoreal variants; the structured design here is
 * what keeps the result editable, measurable and shoppable.
 */
import { checkPlacement } from './fit';
import { newId, pointAlongWall, pointInPolygon, roomWalls, surfaceKey, wallAngle, wallLength } from './geometry';
import { styleBySlug } from './styles';
import type { FinishType, HomePlan, PlacedItem, ProductLite, Room, RoomDesign, SurfaceKey, Vec2, Wall } from './types';

export type BudgetTier = 'value' | 'mid' | 'premium';

export interface AutoDesignInput {
  plan: HomePlan;
  roomId: string;
  style?: string;
  budget?: BudgetTier;
  products: ProductLite[];
  /** Existing design to build on (kept surfaces and locked/owned items are preserved). */
  base?: RoomDesign;
  /** Only these surfaces get new finishes. Default: every surface not in base.keep. */
  scope?: SurfaceKey[];
  /** Whether to place furniture (false when the user only redesigns surfaces). */
  furnish?: boolean;
  /** 0, 1, 2… gives alternative picks for "show me options". */
  variant?: number;
}

interface Frame {
  wall: Wall;
  mid: Vec2;
  u: Vec2; // along wall a→b
  n: Vec2; // into the room
  len: number;
  depth: number; // room extent along n from this wall
}

function wallFrame(room: Room, w: Wall): Frame {
  const ang = wallAngle(w);
  const u = { x: Math.cos(ang), y: Math.sin(ang) };
  let n = { x: -u.y, y: u.x };
  const len = wallLength(w);
  const mid = pointAlongWall(w, len / 2);
  if (!pointInPolygon({ x: mid.x + n.x * 20, y: mid.y + n.y * 20 }, room.polygon, 0)) n = { x: -n.x, y: -n.y };
  const depth = Math.max(...room.polygon.map((v) => (v.x - mid.x) * n.x + (v.y - mid.y) * n.y));
  return { wall: w, mid, u, n, len, depth };
}

/** Rotation (deg) so that an item faces direction d. At rotation 0 items face +y. */
const facing = (d: Vec2) => Math.round((Math.atan2(-d.x, d.y) * 180) / Math.PI);

const at = (f: Frame, along: number, out: number): Vec2 => ({
  x: Math.round(f.mid.x + f.u.x * along + f.n.x * out),
  y: Math.round(f.mid.y + f.u.y * along + f.n.y * out),
});

function rank(products: ProductLite[], tags: string[], budget: BudgetTier, variant: number): ProductLite[] {
  const score = (p: ProductLite) => (p.styleTags ?? []).filter((t) => tags.includes(t)).length;
  const sorted = [...products].sort((a, b) => {
    const s = score(b) - score(a);
    if (s !== 0) return s;
    return budget === 'premium' ? b.pricePaise - a.pricePaise : budget === 'value' ? a.pricePaise - b.pricePaise : 0;
  });
  if (budget === 'mid' && sorted.length > 2) {
    // mid: prefer the median-priced among the best style matches
    const top = sorted.filter((p) => score(p) === score(sorted[0]));
    top.sort((a, b) => a.pricePaise - b.pricePaise);
    const m = top[Math.floor(top.length / 2)];
    sorted.splice(sorted.indexOf(m), 1);
    sorted.unshift(m);
  }
  if (variant > 0 && sorted.length > 1) {
    const k = variant % sorted.length;
    return [...sorted.slice(k), ...sorted.slice(0, k)];
  }
  return sorted;
}

const FURNITURE: Record<string, { shape: string; slot: string; count?: number }[]> = {
  living: [
    { shape: 'sofa', slot: 'opposite' },
    { shape: 'rug', slot: 'center' },
    { shape: 'coffee_table', slot: 'center' },
    { shape: 'tv_unit', slot: 'feature' },
    { shape: 'armchair', slot: 'side' },
    { shape: 'floor_lamp', slot: 'corner' },
    { shape: 'plant', slot: 'corner2' },
  ],
  bedroom: [
    { shape: 'bed', slot: 'feature-bed' },
    { shape: 'rug', slot: 'center' },
    { shape: 'side_table', slot: 'bed-sides', count: 2 },
    { shape: 'wardrobe', slot: 'opposite' },
    { shape: 'plant', slot: 'corner' },
  ],
  kids: [
    { shape: 'bed', slot: 'feature-bed' },
    { shape: 'rug', slot: 'center' },
    { shape: 'side_table', slot: 'bed-sides', count: 1 },
    { shape: 'study_desk', slot: 'opposite' },
  ],
  dining: [
    { shape: 'rug', slot: 'center' },
    { shape: 'dining_table', slot: 'center' },
    { shape: 'cabinet', slot: 'feature' },
    { shape: 'pendant', slot: 'center-ceiling' },
    { shape: 'plant', slot: 'corner' },
  ],
  study: [
    { shape: 'study_desk', slot: 'feature' },
    { shape: 'chair', slot: 'desk-chair' },
    { shape: 'cabinet', slot: 'opposite' },
    { shape: 'floor_lamp', slot: 'corner' },
  ],
  kitchen: [{ shape: 'cabinet', slot: 'feature' }],
  pooja: [{ shape: 'pooja_unit', slot: 'feature' }],
  balcony: [
    { shape: 'armchair', slot: 'center' },
    { shape: 'plant', slot: 'corner' },
    { shape: 'plant', slot: 'corner2' },
  ],
};

function pick(products: ProductLite[], shape: string, tags: string[], budget: BudgetTier, variant: number) {
  return rank(products.filter((p) => p.shape === shape), tags, budget, variant)[0];
}

function pickFinish(products: ProductLite[], types: FinishType[], tags: string[], budget: BudgetTier, variant: number) {
  return rank(products.filter((p) => p.kind === 'finish' && p.finishType && types.includes(p.finishType)), tags, budget, variant)[0];
}

export function autoDesign(input: AutoDesignInput): RoomDesign {
  const { plan, products } = input;
  const room = plan.rooms.find((r) => r.id === input.roomId);
  if (!room) throw new Error(`Room ${input.roomId} not found`);
  const style = styleBySlug(input.style ?? input.base?.style);
  const budget = input.budget ?? 'mid';
  const variant = input.variant ?? 0;
  const tags = style.tags;
  const base: RoomDesign = input.base ?? { roomId: room.id, finishes: {}, items: [], lighting: { preset: 'day' }, keep: [] };

  const walls = roomWalls(plan, room);
  const frames = walls.map((w) => wallFrame(room, w));
  // Feature wall: longest wall with the least opening width.
  const featureFrame = [...frames].sort((a, b) => {
    const oa = a.wall.openings.reduce((s, o) => s + o.width, 0) / a.len;
    const ob = b.wall.openings.reduce((s, o) => s + o.width, 0) / b.len;
    if (Math.abs(oa - ob) > 0.15) return oa - ob;
    return b.len - a.len;
  })[0];

  const allSurfaces: SurfaceKey[] = [...walls.map((w) => surfaceKey.wall(w.id)), surfaceKey.floor(room.id), surfaceKey.ceiling(room.id)];
  const scope = new Set((input.scope ?? allSurfaces).filter((k) => !base.keep.includes(k)));

  const finishes: RoomDesign['finishes'] = { ...base.finishes };
  for (const k of allSurfaces) {
    if (!scope.has(k)) continue;
    const [kind, id] = k.split(':');
    if (kind === 'floor') {
      const types: FinishType[] = room.type === 'bathroom' || room.type === 'kitchen' || room.type === 'balcony' ? ['tile'] : ['tile', 'wood', 'laminate'];
      const p = pickFinish(products, types, tags, budget, variant);
      if (p) finishes[k] = { productId: p.id, finishType: p.finishType! };
    } else if (kind === 'ceiling') {
      const p = pickFinish(products, ['false_ceiling'], tags, budget, variant) ?? pickFinish(products, ['paint'], tags, budget, variant);
      if (p) finishes[k] = { productId: p.id, finishType: p.finishType!, params: { ceiling: 'cove' } };
    } else if (featureFrame && id === featureFrame.wall.id && room.type !== 'bathroom') {
      const p = pickFinish(products, ['louver', 'panel', 'wallpaper', 'stone'], tags, budget, variant);
      if (p) {
        const w = featureFrame.wall;
        const width = Math.min(featureFrame.len, Math.max(240, Math.round(featureFrame.len * 0.6)));
        finishes[k] = {
          productId: p.id,
          finishType: p.finishType!,
          coverage: { offset: Math.round((featureFrame.len - width) / 2), width, elevation: 0, height: w.height },
        };
      }
    } else {
      const types: FinishType[] = room.type === 'bathroom' || room.type === 'kitchen' ? ['tile'] : ['paint'];
      // Plain walls stay quiet: cheapest well-matched paint is usually the neutral one.
      const p = pickFinish(products, types, tags, types[0] === 'paint' ? 'value' : budget, variant);
      if (p) {
        const w = walls.find((x) => x.id === id)!;
        finishes[k] =
          room.type === 'kitchen' && p.finishType === 'tile'
            ? { productId: p.id, finishType: 'tile', coverage: { offset: 0, width: wallLength(w), elevation: 85, height: 60 } }
            : { productId: p.id, finishType: p.finishType! };
      }
    }
  }

  let items: PlacedItem[] = base.items.filter((i) => i.locked || i.owned);
  const furnish = input.furnish ?? true;
  if (furnish && featureFrame) {
    const byId = new Map(products.map((p) => [p.id, p]));
    const f = featureFrame;
    const plan2: { p: ProductLite; pos: Vec2; rot: number; elev: number; anchor?: 'sofa' | 'bed' | 'desk'; role?: 'sofa' | 'bed' | 'desk' }[] = [];
    const recipe = FURNITURE[room.type] ?? [{ shape: 'plant', slot: 'corner' }];
    const center = at(f, 0, f.depth / 2);
    const intoRoom = facing(f.n);
    const towardFeature = facing({ x: -f.n.x, y: -f.n.y });
    let sofa: ProductLite | undefined;
    let bed: ProductLite | undefined;
    let desk: ProductLite | undefined;
    for (const r of recipe) {
      // Skip shapes already present via locked / owned items.
      if (items.some((i) => byId.get(i.productId)?.shape === r.shape)) continue;
      const p = pick(products, r.shape, tags, budget, variant);
      if (!p) continue;
      const count = r.count ?? 1;
      for (let c = 0; c < count; c++) {
        switch (r.slot) {
          case 'feature':
            plan2.push({ p, pos: at(f, 0, p.depth / 2 + 2), rot: intoRoom, elev: p.wallMounted ? 40 : 0 });
            break;
          case 'feature-bed':
            bed = p;
            plan2.push({ p, pos: at(f, 0, p.depth / 2 + 2), rot: intoRoom, elev: 0, role: 'bed' });
            break;
          case 'bed-sides': {
            const bw = bed?.width ?? 180;
            const side = c === 0 ? 1 : -1;
            plan2.push({ p, pos: at(f, side * (bw / 2 + p.width / 2 + 5), p.depth / 2 + 2), rot: intoRoom, elev: 0, anchor: 'bed' });
            break;
          }
          case 'opposite':
            if (r.shape === 'sofa') sofa = p;
            if (r.shape === 'study_desk') desk = p;
            plan2.push({ p, pos: at(f, 0, f.depth - p.depth / 2 - 10), rot: towardFeature, elev: 0, role: r.shape === 'sofa' ? 'sofa' : r.shape === 'study_desk' ? 'desk' : undefined });
            break;
          case 'center': {
            if (r.shape === 'coffee_table' && sofa) {
              const sofaFront = f.depth - sofa.depth - 10;
              plan2.push({ p, pos: at(f, 0, sofaFront - 45 - p.depth / 2), rot: towardFeature, elev: 0, anchor: 'sofa' });
            } else if (r.shape === 'rug' && room.type === 'living') {
              plan2.push({ p, pos: at(f, 0, f.depth * 0.55), rot: towardFeature, elev: 0, anchor: 'sofa' });
            } else if (r.shape === 'rug' && (room.type === 'bedroom' || room.type === 'kids')) {
              plan2.push({ p, pos: at(f, 0, Math.min(f.depth * 0.5, 160)), rot: intoRoom, elev: 0, anchor: 'bed' });
            } else {
              plan2.push({ p, pos: center, rot: towardFeature, elev: 0 });
            }
            break;
          }
          case 'center-ceiling':
            plan2.push({ p, pos: center, rot: 0, elev: Math.max(0, room.ceilingHeight - p.height - 10) });
            break;
          case 'side': {
            const sofaW = sofa?.width ?? 200;
            const along = Math.min(f.len / 2 - p.width / 2 - 15, sofaW / 2 + p.width / 2 + 25);
            plan2.push({ p, pos: at(f, along, f.depth * 0.5), rot: facing({ x: -f.u.x, y: -f.u.y }), elev: 0 });
            break;
          }
          case 'desk-chair': {
            const dd = desk?.depth ?? 60;
            plan2.push({ p, pos: at(f, 0, dd + 2 + p.depth / 2 - 10), rot: towardFeature, elev: 0, anchor: 'desk' });
            break;
          }
          case 'corner':
            plan2.push({ p, pos: at(f, -(f.len / 2 - p.width / 2 - 15), f.depth - p.depth / 2 - 15), rot: towardFeature, elev: 0 });
            break;
          case 'corner2':
            plan2.push({ p, pos: at(f, f.len / 2 - p.width / 2 - 15, p.depth / 2 + 15), rot: intoRoom, elev: 0 });
            break;
        }
      }
    }
    // Place each item, nudging it along its wall when it would block a door or overlap.
    const shifts: Record<string, number> = {};
    const tries = [0, 30, -30, 60, -60, 90, -90, 120, -120, 160, -160, 200, -200];
    for (const it of plan2) {
      const baseShift = it.anchor ? shifts[it.anchor] ?? 0 : 0;
      const candidates = it.anchor ? [baseShift] : tries.map((t) => baseShift + t);
      let placed = false;
      for (const s of candidates) {
        const pos = { x: Math.round(it.pos.x + f.u.x * s), y: Math.round(it.pos.y + f.u.y * s) };
        const cand: PlacedItem = { id: newId('it'), productId: it.p.id, position: pos, elevation: it.elev, rotation: it.rot };
        const issues = checkPlacement(plan, room, cand, items, byId).filter((x) => x.severity === 'error');
        if (issues.length) continue;
        items = [...items, cand];
        if (it.role) shifts[it.role] = s;
        placed = true;
        break;
      }
      if (!placed && it.p.shape === 'rug') {
        const pos = { x: Math.round(it.pos.x + f.u.x * baseShift), y: Math.round(it.pos.y + f.u.y * baseShift) };
        const cand: PlacedItem = { id: newId('it'), productId: it.p.id, position: pos, elevation: it.elev, rotation: it.rot };
        if (!checkPlacement(plan, room, cand, items, byId).some((x) => x.kind === 'outside_room')) items = [...items, cand];
      }
    }
  }

  return {
    roomId: room.id,
    finishes,
    items,
    lighting: base.lighting ?? { preset: 'day' },
    keep: base.keep,
    style: style.slug,
  };
}
