import { distToSegment, pointAlongWall, pointInPolygon, polygonsOverlap, rectCorners, roomWalls, wallAngle } from './geometry';
import type { HomePlan, PlacedItem, ProductLite, Room, Vec2 } from './types';

export type FitIssueKind = 'outside_room' | 'overlap' | 'blocks_door' | 'tight_walkway' | 'blocks_window';

export interface FitIssue {
  kind: FitIssueKind;
  message: string;
  otherId?: string;
  severity: 'error' | 'warning';
}

export const WALKWAY_CM = 60;

export function footprint(item: PlacedItem, p: Pick<ProductLite, 'width' | 'depth'>): Vec2[] {
  return rectCorners(item.position, p.width, p.depth, item.rotation);
}

/** Quarter circle (approximated by a square) in front of each door, where nothing should stand. */
export function doorSwingZones(plan: HomePlan, room: Room): { id: string; poly: Vec2[] }[] {
  const zones: { id: string; poly: Vec2[] }[] = [];
  for (const w of roomWalls(plan, room)) {
    const ang = wallAngle(w);
    for (const o of w.openings.filter((x) => x.kind === 'door')) {
      const mid = pointAlongWall(w, o.offset + o.width / 2);
      // pick the normal that points into the room
      const n = { x: -Math.sin(ang), y: Math.cos(ang) };
      const probe = { x: mid.x + n.x * 20, y: mid.y + n.y * 20 };
      const sign = pointInPolygon(probe, room.polygon) ? 1 : -1;
      const center = { x: mid.x + sign * n.x * (o.width / 2), y: mid.y + sign * n.y * (o.width / 2) };
      zones.push({ id: o.id, poly: rectCorners(center, o.width, o.width, (ang * 180) / Math.PI) });
    }
  }
  return zones;
}

/** Check one item against the room, other items and door swings. */
export function checkPlacement(
  plan: HomePlan,
  room: Room,
  item: PlacedItem,
  items: PlacedItem[],
  products: Map<string, ProductLite>,
): FitIssue[] {
  const p = products.get(item.productId);
  if (!p) return [];
  const issues: FitIssue[] = [];
  const fp = footprint(item, p);

  if (!fp.every((c) => pointInPolygon(c, room.polygon, 1))) {
    issues.push({ kind: 'outside_room', severity: 'error', message: `${p.title} goes outside the room` });
  }

  const onFloor = item.elevation < 40 && !p.wallMounted;
  for (const other of items) {
    if (other.id === item.id) continue;
    const op = products.get(other.productId);
    if (!op) continue;
    // Rugs sit under furniture; wall-mounted items above floor items.
    if (p.shape === 'rug' || op.shape === 'rug') continue;
    const verticalOverlap = item.elevation < other.elevation + op.height && other.elevation < item.elevation + p.height;
    if (!verticalOverlap) continue;
    if (polygonsOverlap(fp, footprint(other, op))) {
      issues.push({ kind: 'overlap', severity: 'error', otherId: other.id, message: `${p.title} overlaps ${op.title}` });
    }
  }

  if (onFloor && p.shape !== 'rug') {
    for (const z of doorSwingZones(plan, room)) {
      if (polygonsOverlap(fp, z.poly)) {
        issues.push({ kind: 'blocks_door', severity: 'error', otherId: z.id, message: `${p.title} blocks the door swing` });
      }
    }
    // walkway: gap between this item and walls/other items that is > 0 but < WALKWAY_CM
    for (const other of items) {
      if (other.id === item.id) continue;
      const op = products.get(other.productId);
      if (!op || op.shape === 'rug' || op.wallMounted || other.elevation >= 40) continue;
      const gap = polygonGap(fp, footprint(other, op));
      if (gap > 5 && gap < WALKWAY_CM && p.height > 50 && op.height > 50) {
        issues.push({
          kind: 'tight_walkway',
          severity: 'warning',
          otherId: other.id,
          message: `Only ${Math.round(gap)} cm between ${p.title} and ${op.title} (aim for ${WALKWAY_CM} cm)`,
        });
      }
    }
  }
  return issues;
}

/** Minimum distance between two polygons that do not overlap. */
export function polygonGap(p: Vec2[], q: Vec2[]): number {
  if (polygonsOverlap(p, q)) return 0;
  let m = Infinity;
  for (let i = 0; i < p.length; i++) {
    for (const v of q) m = Math.min(m, distToSegment(v, p[i], p[(i + 1) % p.length]));
  }
  for (let i = 0; i < q.length; i++) {
    for (const v of p) m = Math.min(m, distToSegment(v, q[i], q[(i + 1) % q.length]));
  }
  return m;
}

export function checkAll(plan: HomePlan, room: Room, items: PlacedItem[], products: Map<string, ProductLite>) {
  const out: Record<string, FitIssue[]> = {};
  for (const it of items) {
    const iss = checkPlacement(plan, room, it, items, products);
    if (iss.length) out[it.id] = iss;
  }
  return out;
}

/** Does a product fit inside a room at all (any rotation of 0/90°)? Used by "fits my room" filter. */
export function productFitsRoom(p: Pick<ProductLite, 'width' | 'depth'>, room: Room): boolean {
  const xs = room.polygon.map((v) => v.x);
  const ys = room.polygon.map((v) => v.y);
  const w = Math.max(...xs) - Math.min(...xs);
  const d = Math.max(...ys) - Math.min(...ys);
  return (p.width <= w && p.depth <= d) || (p.depth <= w && p.width <= d);
}
