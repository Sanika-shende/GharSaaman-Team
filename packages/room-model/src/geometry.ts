import type { HomePlan, Opening, Room, SurfaceKey, Vec2, Wall } from './types';

export const SQCM_PER_SQFT = 929.0304;
export const CM_PER_FT = 30.48;

export const dist = (a: Vec2, b: Vec2) => Math.hypot(b.x - a.x, b.y - a.y);
export const wallLength = (w: Wall) => dist(w.a, w.b);
export const wallAngle = (w: Wall) => Math.atan2(w.b.y - w.a.y, w.b.x - w.a.x);
export const cm2ToSqft = (cm2: number) => cm2 / SQCM_PER_SQFT;
export const round = (v: number, step = 1) => Math.round(v / step) * step;

/** 1234 cm -> 40' 6" */
export function formatFtIn(cm: number): string {
  const totalIn = Math.round(cm / 2.54);
  const ft = Math.floor(totalIn / 12);
  const inch = totalIn - ft * 12;
  return `${ft}' ${inch}"`;
}

/** Signed area by the shoelace formula; absolute value is the polygon area in cm². */
export function polygonArea(poly: Vec2[]): number {
  if (!poly || poly.length < 3) return 0;
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    s += p.x * q.y - q.x * p.y;
  }
  return Math.abs(s) / 2;
}

export function polygonPerimeter(poly: Vec2[]): number {
  if (!poly || poly.length === 0) return 0;
  let s = 0;
  for (let i = 0; i < poly.length; i++) s += dist(poly[i], poly[(i + 1) % poly.length]);
  return s;
}

export function polygonCentroid(poly: Vec2[]): Vec2 {
  if (!poly || poly.length === 0) return { x: 0, y: 0 };
  let x = 0;
  let y = 0;
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const f = p.x * q.y - q.x * p.y;
    x += (p.x + q.x) * f;
    y += (p.y + q.y) * f;
    a += f;
  }
  if (Math.abs(a) < 1e-9) {
    const n = poly.length || 1;
    return { x: poly.reduce((s, p) => s + p.x, 0) / n, y: poly.reduce((s, p) => s + p.y, 0) / n };
  }
  return { x: x / (3 * a), y: y / (3 * a) };
}

export function boundingBox(poly: Vec2[]) {
  if (!poly || poly.length === 0) return { minX: 0, minY: 0, maxX: 100, maxY: 100 };
  const xs = poly.map((p) => p.x);
  const ys = poly.map((p) => p.y);
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

/** Ray casting point-in-polygon. Points on the edge count as inside (with tolerance). */
export function pointInPolygon(pt: Vec2, poly: Vec2[], tol = 0.5): boolean {
  for (let i = 0; i < poly.length; i++) {
    if (distToSegment(pt, poly[i], poly[(i + 1) % poly.length]) <= tol) return true;
  }
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function distToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return dist(p, { x: a.x + t * dx, y: a.y + t * dy });
}

/** Parameter t (0..1) of the projection of p on segment ab, and the projected distance along it. */
export function projectOnWall(p: Vec2, w: Wall): { t: number; offset: number; distance: number } {
  const dx = w.b.x - w.a.x;
  const dy = w.b.y - w.a.y;
  const len = Math.hypot(dx, dy) || 1;
  const t = ((p.x - w.a.x) * dx + (p.y - w.a.y) * dy) / (len * len);
  const tc = Math.max(0, Math.min(1, t));
  return { t: tc, offset: tc * len, distance: distToSegment(p, w.a, w.b) };
}

export function pointAlongWall(w: Wall, offset: number): Vec2 {
  const len = wallLength(w) || 1;
  const t = offset / len;
  return { x: w.a.x + (w.b.x - w.a.x) * t, y: w.a.y + (w.b.y - w.a.y) * t };
}

export const snap = (v: number, grid = 5) => Math.round(v / grid) * grid;

/** Snap a point so the segment from `from` is horizontal or vertical when within `degTol` degrees. */
export function snapOrtho(from: Vec2, to: Vec2, degTol = 8): Vec2 {
  const ang = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  const a = ((ang % 180) + 180) % 180;
  if (a < degTol || a > 180 - degTol) return { x: to.x, y: from.y };
  if (Math.abs(a - 90) < degTol) return { x: from.x, y: to.y };
  return to;
}

export interface WallPiece {
  /** Along-wall start and end (cm from point a). */
  x0: number;
  x1: number;
  /** Bottom and top (cm above floor). */
  y0: number;
  y1: number;
}

/**
 * Split a wall face into solid rectangles around its openings. Used to build 3D walls
 * and to draw elevations. Openings are clamped to the wall and sorted.
 */
export function wallPieces(w: Wall, height = w.height): WallPiece[] {
  const len = wallLength(w);
  const ops = [...(w.openings ?? [])]
    .map((o) => ({ ...o, offset: Math.max(0, Math.min(len - 1, o.offset)) }))
    .map((o) => ({ ...o, width: Math.min(o.width, len - o.offset) }))
    .sort((p, q) => p.offset - q.offset);
  const pieces: WallPiece[] = [];
  let cursor = 0;
  for (const o of ops) {
    if (o.offset > cursor) pieces.push({ x0: cursor, x1: o.offset, y0: 0, y1: height });
    const top = Math.min(height, o.sill + o.height);
    if (o.sill > 0) pieces.push({ x0: o.offset, x1: o.offset + o.width, y0: 0, y1: o.sill });
    if (top < height) pieces.push({ x0: o.offset, x1: o.offset + o.width, y0: top, y1: height });
    cursor = Math.max(cursor, o.offset + o.width);
  }
  if (cursor < len) pieces.push({ x0: cursor, x1: len, y0: 0, y1: height });
  return pieces.filter((p) => p.x1 - p.x0 > 0.01 && p.y1 - p.y0 > 0.01);
}

export const openingArea = (o: Opening) => o.width * o.height;

/** Area of one face of the wall, minus openings, in cm². */
export function wallNetAreaCm2(w: Wall, height = w.height): number {
  return wallPieces(w, height).reduce((s, p) => s + (p.x1 - p.x0) * (p.y1 - p.y0), 0);
}

/** Net area of a rectangle on the wall (coverage) after removing overlapping openings. */
export function coverageNetAreaCm2(w: Wall, c: { offset: number; width: number; elevation: number; height: number }): number {
  const rect = { x0: c.offset, x1: c.offset + c.width, y0: c.elevation, y1: c.elevation + c.height };
  let area = (rect.x1 - rect.x0) * (rect.y1 - rect.y0);
  for (const o of (w.openings ?? [])) {
    const ox0 = Math.max(rect.x0, o.offset);
    const ox1 = Math.min(rect.x1, o.offset + o.width);
    const oy0 = Math.max(rect.y0, o.sill);
    const oy1 = Math.min(rect.y1, o.sill + o.height);
    if (ox1 > ox0 && oy1 > oy0) area -= (ox1 - ox0) * (oy1 - oy0);
  }
  return Math.max(0, area);
}

const roundPt = (p: Vec2): Vec2 => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 });

/**
 * Walls that bound a room: walls whose both end points lie on the room polygon boundary.
 */
export function roomWalls(plan: HomePlan, room?: Room | null, tol = 3): Wall[] {
  if (!room || !Array.isArray(room.polygon) || !room.polygon.length) return [];
  const onEdge = (p: Vec2) => room.polygon.some((q, i) => distToSegment(p, q, room.polygon[(i + 1) % room.polygon.length]) <= tol);
  return (plan.walls ?? []).filter((w) => onEdge(w.a) && onEdge(w.b) && wallLength(w) > tol);
}

let idCounter = 0;
export const newId = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}${(idCounter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * Add a room drawn as a polygon. Creates walls along each edge, reusing an existing wall
 * when one already covers the same edge (shared walls between rooms are not duplicated).
 */
export function addRoomFromPolygon(
  plan: HomePlan,
  polygon: Vec2[],
  opts: { name: string; type: Room['type']; ceilingHeight?: number; wallThickness?: number },
): HomePlan {
  const height = opts.ceilingHeight ?? 300;
  const tol = 1;
  // 1. Split existing walls where a corner of the new room lands in their middle,
  //    so every wall runs between two room corners and can be finished on its own.
  let walls: Wall[] = [];
  for (const w of plan.walls) {
    const len = wallLength(w);
    const cuts = polygon
      .filter((p) => distToSegment(p, w.a, w.b) <= tol)
      .map((p) => projectOnWall(p, w).offset)
      .filter((o) => o > tol && o < len - tol)
      .sort((x, y) => x - y);
    if (!cuts.length) {
      walls.push(w);
      continue;
    }
    const stops = [0, ...cuts, len];
    for (let i = 0; i < stops.length - 1; i++) {
      const s0 = stops[i];
      const s1 = stops[i + 1];
      walls.push({
        ...w,
        id: i === 0 ? w.id : newId('w'),
        a: roundPt(pointAlongWall(w, s0)),
        b: roundPt(pointAlongWall(w, s1)),
        openings: (w.openings ?? []).filter((o) => o.offset >= s0 - tol && o.offset < s1).map((o) => ({ ...o, offset: o.offset - s0 })),
        features: (w.features ?? []).filter((f) => f.offset >= s0 - tol && f.offset < s1).map((f) => ({ ...f, offset: f.offset - s0 })),
      });
    }
  }
  // 2. Add each polygon edge, split at existing wall end points, skipping parts that
  //    an existing wall already covers (shared walls are not duplicated).
  const covered = (a: Vec2, b: Vec2) => {
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    return walls.some((w) => distToSegment(m, w.a, w.b) <= tol && distToSegment(a, w.a, w.b) <= tol && distToSegment(b, w.a, w.b) <= tol);
  };
  polygon.forEach((p, i) => {
    const q = polygon[(i + 1) % polygon.length];
    if (dist(p, q) < tol) return;
    const edge: Wall = { id: '', a: p, b: q, thickness: 0, height: 0, openings: [], features: [] };
    const len = dist(p, q);
    const stops = [0, len];
    for (const w of walls) {
      for (const e of [w.a, w.b]) {
        if (distToSegment(e, p, q) <= tol) {
          const o = projectOnWall(e, edge).offset;
          if (o > tol && o < len - tol) stops.push(o);
        }
      }
    }
    stops.sort((x, y) => x - y);
    for (let s = 0; s < stops.length - 1; s++) {
      const a = roundPt(pointAlongWall(edge, stops[s]));
      const b = roundPt(pointAlongWall(edge, stops[s + 1]));
      if (dist(a, b) < tol || covered(a, b)) continue;
      walls = [...walls, { id: newId('w'), a, b, thickness: opts.wallThickness ?? 15, height, openings: [], features: [] }];
    }
  });
  const room: Room = { id: newId('r'), name: opts.name, type: opts.type, polygon: polygon.map((p) => ({ ...p })), ceilingHeight: height };
  return { ...plan, walls, rooms: [...plan.rooms, room] };
}

export const surfaceKey = {
  wall: (wallId: string) => `wall:${wallId}` as SurfaceKey,
  floor: (roomId: string) => `floor:${roomId}` as SurfaceKey,
  ceiling: (roomId: string) => `ceiling:${roomId}` as SurfaceKey,
};

export function parseSurfaceKey(k: SurfaceKey): { kind: 'wall' | 'floor' | 'ceiling'; id: string } {
  const [kind, id] = k.split(':') as ['wall' | 'floor' | 'ceiling', string];
  return { kind, id };
}

/** Name a wall by what is on it when the user has not named it. */
export function describeWall(plan: HomePlan, w: Wall, index: number): string {
  if (w.name) return w.name;
  const openings = w.openings ?? [];
  if (openings.some((o) => o.kind === 'window')) return `Window wall ${index + 1}`;
  if (openings.some((o) => o.kind === 'door')) return `Door wall ${index + 1}`;
  return `Wall ${index + 1}`;
}

/** Corners of a rotated rectangle footprint. Rotation in degrees. */
export function rectCorners(center: Vec2, width: number, depth: number, rotationDeg: number): Vec2[] {
  const r = (rotationDeg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  const hw = width / 2;
  const hd = depth / 2;
  return [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ].map(([x, y]) => ({ x: center.x + x * c - y * s, y: center.y + x * s + y * c }));
}

/** Separating axis test for two convex polygons. */
export function polygonsOverlap(p: Vec2[], q: Vec2[]): boolean {
  for (const poly of [p, q]) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const nx = b.y - a.y;
      const ny = a.x - b.x;
      let minP = Infinity;
      let maxP = -Infinity;
      let minQ = Infinity;
      let maxQ = -Infinity;
      for (const v of p) {
        const d = v.x * nx + v.y * ny;
        minP = Math.min(minP, d);
        maxP = Math.max(maxP, d);
      }
      for (const v of q) {
        const d = v.x * nx + v.y * ny;
        minQ = Math.min(minQ, d);
        maxQ = Math.max(maxQ, d);
      }
      if (maxP <= minQ + 1e-6 || maxQ <= minP + 1e-6) return false;
    }
  }
  return true;
}

export function emptyPlan(): HomePlan {
  return { version: 1, walls: [], rooms: [] };
}

/** Rectangular room helper used by templates, tests and the "blank room" flow. */
export function rectangleRoom(widthCm: number, depthCm: number, origin: Vec2 = { x: 0, y: 0 }): Vec2[] {
  return [
    { x: origin.x, y: origin.y },
    { x: origin.x + widthCm, y: origin.y },
    { x: origin.x + widthCm, y: origin.y + depthCm },
    { x: origin.x, y: origin.y + depthCm },
  ];
}
