import {
  checkPlacement,
  newId,
  pointAlongWall,
  pointInPolygon,
  polygonCentroid,
  projectOnWall,
  roomWalls,
  wallAngle,
  wallLength,
  type FinishSpec,
  type FinishType,
  type HomePlan,
  type PlacedItem,
  type ProductLite,
  type Room,
  type RoomDesign,
  type SurfaceKey,
  type Vec2,
} from '@gs/room-model';

export const WALL_FINISHES: FinishType[] = ['paint', 'louver', 'panel', 'wallpaper', 'stone', 'tile'];
export const FLOOR_FINISHES: FinishType[] = ['tile', 'wood', 'laminate', 'stone'];
export const CEILING_FINISHES: FinishType[] = ['false_ceiling', 'paint'];

export const finishesFor = (key: SurfaceKey) => (key.startsWith('wall:') ? WALL_FINISHES : key.startsWith('floor:') ? FLOOR_FINISHES : CEILING_FINISHES);

export const FINISH_LABEL: Record<string, string> = {
  paint: 'Paint',
  louver: 'Louvers',
  panel: 'Panels',
  wallpaper: 'Wallpaper',
  stone: 'Stone',
  tile: 'Tiles',
  wood: 'Wood',
  laminate: 'Laminate',
  false_ceiling: 'False ceiling',
};

export function applyFinish(scene: RoomDesign, key: SurfaceKey, p: { id: string; finishType?: FinishType | null; material?: string | null }): RoomDesign {
  const prev = scene.finishes[key];
  const spec: FinishSpec = {
    productId: p.id,
    finishType: (p.finishType ?? 'paint') as FinishType,
    coverage: key.startsWith('wall:') && p.finishType !== 'paint' ? prev?.coverage : undefined,
    params: p.finishType === 'false_ceiling' ? { ceiling: p.material ?? 'cove' } : undefined,
  };
  return { ...scene, finishes: { ...scene.finishes, [key]: spec } };
}

export function removeFinish(scene: RoomDesign, key: SurfaceKey): RoomDesign {
  const f = { ...scene.finishes };
  delete f[key];
  return { ...scene, finishes: f };
}

/** Inward normal and frame for each wall of the room. */
export function wallFrames(plan: HomePlan, room: Room) {
  return roomWalls(plan, room).map((w) => {
    const ang = wallAngle(w);
    const u = { x: Math.cos(ang), y: Math.sin(ang) };
    let n = { x: -u.y, y: u.x };
    const len = wallLength(w);
    const mid = pointAlongWall(w, len / 2);
    if (!pointInPolygon({ x: mid.x + n.x * 20, y: mid.y + n.y * 20 }, room.polygon, 0)) n = { x: -n.x, y: -n.y };
    return { wall: w, u, n, len };
  });
}

/** Wall-mounted items stick to the nearest wall, facing into the room. */
export function snapToWall(plan: HomePlan, room: Room, item: PlacedItem, p: ProductLite): PlacedItem {
  const frames = wallFrames(plan, room);
  let best: { f: (typeof frames)[number]; off: number; d: number } | null = null;
  for (const f of frames) {
    const pr = projectOnWall(item.position, f.wall);
    if (!best || pr.distance < best.d) best = { f, off: pr.offset, d: pr.distance };
  }
  if (!best) return item;
  const off = Math.max(p.width / 2, Math.min(best.f.len - p.width / 2, best.off));
  const on = pointAlongWall(best.f.wall, off);
  const rot = Math.round((Math.atan2(-best.f.n.x, best.f.n.y) * 180) / Math.PI);
  return { ...item, position: { x: Math.round(on.x + best.f.n.x * (p.depth / 2 + 1)), y: Math.round(on.y + best.f.n.y * (p.depth / 2 + 1)) }, rotation: rot };
}

/** First free spot near the room centre for a new item. */
export function placeNew(plan: HomePlan, room: Room, items: PlacedItem[], p: ProductLite, products: Map<string, ProductLite>): PlacedItem {
  const map = new Map(products);
  map.set(p.id, p);
  const c = polygonCentroid(room.polygon);
  for (let r = 0; r <= 400; r += 25) {
    for (let a = 0; a < 360; a += r === 0 ? 360 : 30) {
      const pos: Vec2 = { x: Math.round(c.x + r * Math.cos((a * Math.PI) / 180)), y: Math.round(c.y + r * Math.sin((a * Math.PI) / 180)) };
      let cand: PlacedItem = { id: newId('it'), productId: p.id, position: pos, elevation: p.wallMounted ? (p.shape === 'tv_unit' ? 40 : 120) : p.shape === 'pendant' ? Math.max(0, room.ceilingHeight - 110) : 0, rotation: 0 };
      if (p.wallMounted) cand = snapToWall(plan, room, cand, p);
      if (!checkPlacement(plan, room, cand, items, map).some((i) => i.severity === 'error')) return cand;
    }
  }
  return { id: newId('it'), productId: p.id, position: c, elevation: 0, rotation: 0 };
}

export const snap5 = (v: number) => Math.round(v / 5) * 5;
