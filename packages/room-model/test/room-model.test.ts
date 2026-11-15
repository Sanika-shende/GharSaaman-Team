import { describe, expect, it } from 'vitest';
import {
  addRoomFromPolygon,
  autoDesign,
  boqToCSV,
  checkPlacement,
  cm2ToSqft,
  computeBOQ,
  emptyPlan,
  finishQuantity,
  formatFtIn,
  formatINR,
  formatINRShort,
  pointInPolygon,
  polygonArea,
  polygonsOverlap,
  rectangleRoom,
  rectCorners,
  roomWalls,
  singleRoomPlan,
  surfaceArea,
  surfaceKey,
  twoBhkPlan,
  wallNetAreaCm2,
  wallPieces,
  type ProductLite,
  type Wall,
} from '../src';

const wall = (len: number, height = 300): Wall => ({
  id: 'w1',
  a: { x: 0, y: 0 },
  b: { x: len, y: 0 },
  thickness: 15,
  height,
  openings: [],
  features: [],
});

const P = (o: Partial<ProductLite> & Pick<ProductLite, 'id' | 'shape'>): ProductLite => ({
  title: o.id,
  sellerId: 's1',
  categorySlug: 'cat',
  kind: 'furniture',
  pricePaise: 100000,
  width: 100,
  depth: 50,
  height: 80,
  color: '#888',
  styleTags: ['modern-indian'],
  ...o,
});

const CATALOGUE: ProductLite[] = [
  P({ id: 'sofa', shape: 'sofa', width: 220, depth: 90, height: 85, pricePaise: 6500000 }),
  P({ id: 'ct', shape: 'coffee_table', width: 110, depth: 60, height: 40 }),
  P({ id: 'tv', shape: 'tv_unit', width: 180, depth: 40, height: 45 }),
  P({ id: 'rug', shape: 'rug', width: 240, depth: 170, height: 1 }),
  P({ id: 'arm', shape: 'armchair', width: 75, depth: 80, height: 85 }),
  P({ id: 'lamp', shape: 'floor_lamp', width: 40, depth: 40, height: 160 }),
  P({ id: 'plant', shape: 'plant', width: 45, depth: 45, height: 120 }),
  P({ id: 'bed', shape: 'bed', width: 180, depth: 210, height: 100 }),
  P({ id: 'paint', shape: 'finish', kind: 'finish', finishType: 'paint', pricePaise: 45000, coverage: { unit: 'litre', sqftPerUnit: 120, coats: 2, labourPerSqftPaise: 1500 } }),
  P({ id: 'louver', shape: 'finish', kind: 'finish', finishType: 'louver', pricePaise: 85000, coverage: { unit: 'panel', panelWidthCm: 16, panelHeightCm: 290, wastagePct: 5, labourPerSqftPaise: 4000 } }),
  P({ id: 'tile', shape: 'finish', kind: 'finish', finishType: 'tile', pricePaise: 180000, coverage: { unit: 'box', sqftPerUnit: 15.5, wastagePct: 8, labourPerSqftPaise: 3500 } }),
  P({ id: 'ceil', shape: 'finish', kind: 'finish', finishType: 'false_ceiling', pricePaise: 12000, coverage: { unit: 'sqft', wastagePct: 5, labourPerSqftPaise: 0 } }),
];

describe('geometry', () => {
  it('computes polygon area and sqft', () => {
    const r = rectangleRoom(400, 300);
    expect(polygonArea(r)).toBe(120000);
    expect(cm2ToSqft(120000)).toBeCloseTo(129.17, 1);
  });

  it('formats feet and inches', () => {
    expect(formatFtIn(30.48 * 13)).toBe(`13' 0"`);
    expect(formatFtIn(400)).toBe(`13' 1"`);
  });

  it('point in polygon including edges', () => {
    const r = rectangleRoom(100, 100);
    expect(pointInPolygon({ x: 50, y: 50 }, r)).toBe(true);
    expect(pointInPolygon({ x: 100, y: 50 }, r)).toBe(true);
    expect(pointInPolygon({ x: 150, y: 50 }, r)).toBe(false);
  });

  it('splits wall pieces around a window', () => {
    const w = wall(400);
    w.openings.push({ id: 'o', kind: 'window', offset: 100, width: 150, height: 120, sill: 90 });
    const pieces = wallPieces(w);
    expect(pieces).toHaveLength(4);
    const area = pieces.reduce((s, p) => s + (p.x1 - p.x0) * (p.y1 - p.y0), 0);
    expect(area).toBe(400 * 300 - 150 * 120);
    expect(wallNetAreaCm2(w)).toBe(area);
  });

  it('door pieces have no sill piece', () => {
    const w = wall(300);
    w.openings.push({ id: 'd', kind: 'door', offset: 0, width: 90, height: 210, sill: 0 });
    const pieces = wallPieces(w);
    expect(pieces).toHaveLength(2);
  });

  it('shares walls between adjacent rooms', () => {
    let plan = addRoomFromPolygon(emptyPlan(), rectangleRoom(300, 300), { name: 'A', type: 'living' });
    plan = addRoomFromPolygon(plan, rectangleRoom(300, 300, { x: 300, y: 0 }), { name: 'B', type: 'bedroom' });
    expect(plan.walls).toHaveLength(7);
    expect(roomWalls(plan, plan.rooms[0])).toHaveLength(4);
    expect(roomWalls(plan, plan.rooms[1])).toHaveLength(4);
  });

  it('splits a long wall when a smaller room is added against it', () => {
    let plan = addRoomFromPolygon(emptyPlan(), rectangleRoom(600, 300), { name: 'A', type: 'living' });
    plan = addRoomFromPolygon(plan, rectangleRoom(200, 200, { x: 0, y: 300 }), { name: 'B', type: 'bathroom' });
    const b = plan.rooms[1];
    const walls = roomWalls(plan, b);
    expect(walls).toHaveLength(4);
    expect(roomWalls(plan, plan.rooms[0])).toHaveLength(5);
  });

  it('2BHK template has closed rooms', () => {
    const plan = twoBhkPlan();
    expect(plan.rooms).toHaveLength(7);
    for (const r of plan.rooms) expect(roomWalls(plan, r).length).toBeGreaterThanOrEqual(4);
    const doors = plan.walls.flatMap((w) => w.openings).filter((o) => o.kind === 'door');
    expect(doors.length).toBeGreaterThanOrEqual(4);
  });

  it('SAT overlap', () => {
    const a = rectCorners({ x: 0, y: 0 }, 100, 100, 0);
    const b = rectCorners({ x: 90, y: 0 }, 100, 100, 45);
    const c = rectCorners({ x: 300, y: 0 }, 100, 100, 0);
    expect(polygonsOverlap(a, b)).toBe(true);
    expect(polygonsOverlap(a, c)).toBe(false);
  });
});

describe('quantities and BOQ', () => {
  const plan = singleRoomPlan(400, 360);
  const room = plan.rooms[0];
  const walls = roomWalls(plan, room);

  it('paint litres from net area', () => {
    const k = surfaceKey.wall(walls[0].id);
    const area = surfaceArea(plan, k)!;
    expect(area.sqft).toBeCloseTo((400 * 300) / 929.0304, 1);
    const q = finishQuantity(CATALOGUE.find((p) => p.id === 'paint')!, area);
    expect(q.unit).toBe('litre');
    expect(q.qty).toBeCloseTo(Math.ceil(((area.sqft * 2) / 120) * 10) / 10, 5);
  });

  it('tile boxes include wastage and round up', () => {
    const area = surfaceArea(plan, surfaceKey.floor(room.id))!;
    const q = finishQuantity(CATALOGUE.find((p) => p.id === 'tile')!, area);
    expect(q.qty).toBe(Math.ceil((area.sqft * 1.08) / 15.5));
  });

  it('louver panel count from coverage width', () => {
    const k = surfaceKey.wall(walls[0].id);
    const area = surfaceArea(plan, k, { productId: 'louver', finishType: 'louver', coverage: { offset: 50, width: 240, elevation: 0, height: 290 } })!;
    const q = finishQuantity(CATALOGUE.find((p) => p.id === 'louver')!, area);
    expect(q.qty).toBe(Math.ceil(15 * 1 * 1.05));
  });

  it('a full-height wall (300 cm) still needs one row of 290 cm panels', () => {
    const k = surfaceKey.wall(walls[0].id);
    const area = surfaceArea(plan, k, { productId: 'louver', finishType: 'louver', coverage: { offset: 0, width: 160, elevation: 0, height: 300 } })!;
    expect(finishQuantity(CATALOGUE.find((p) => p.id === 'louver')!, area).note).toContain('10 × 1');
    const tall = surfaceArea(plan, k, { productId: 'louver', finishType: 'louver', coverage: { offset: 0, width: 160, elevation: 0, height: 340 } })!;
    expect(tall.heightCm).toBe(340);
  });

  it('BOQ totals and owned items', () => {
    const design = {
      roomId: room.id,
      finishes: { [surfaceKey.floor(room.id)]: { productId: 'tile', finishType: 'tile' as const } },
      items: [
        { id: 'a', productId: 'sofa', position: { x: 200, y: 200 }, elevation: 0, rotation: 0 },
        { id: 'b', productId: 'arm', position: { x: 100, y: 100 }, elevation: 0, rotation: 0, owned: true },
      ],
      lighting: { preset: 'day' as const },
      keep: [],
    };
    const boq = computeBOQ(plan, design, CATALOGUE);
    const sofa = boq.lines.find((l) => l.key === 'item:sofa')!;
    expect(sofa.amountPaise).toBe(6500000);
    expect(boq.lines.find((l) => l.key === 'owned:arm')!.amountPaise).toBe(0);
    expect(boq.totalPaise).toBe(boq.lines.reduce((s, l) => s + l.amountPaise, 0));
    expect(boq.labourPaise).toBeGreaterThan(0);
    expect(boqToCSV(boq)).toContain('Total');
  });

  it('formats rupees', () => {
    expect(formatINR(12345600)).toBe('₹1,23,456');
    expect(formatINRShort(26000000)).toBe('₹2.6L');
    expect(formatINRShort(4600000)).toBe('₹46k');
  });
});

describe('fit checks', () => {
  const plan = singleRoomPlan(400, 360);
  const room = plan.rooms[0];
  const map = new Map(CATALOGUE.map((p) => [p.id, p]));

  it('flags items outside the room', () => {
    const it1 = { id: 'x', productId: 'sofa', position: { x: 390, y: 100 }, elevation: 0, rotation: 0 };
    const iss = checkPlacement(plan, room, it1, [it1], map);
    expect(iss.some((i) => i.kind === 'outside_room')).toBe(true);
  });

  it('flags overlaps but not with rugs', () => {
    const a = { id: 'a', productId: 'sofa', position: { x: 200, y: 200 }, elevation: 0, rotation: 0 };
    const b = { id: 'b', productId: 'arm', position: { x: 250, y: 200 }, elevation: 0, rotation: 0 };
    const r = { id: 'r', productId: 'rug', position: { x: 200, y: 200 }, elevation: 0, rotation: 0 };
    const iss = checkPlacement(plan, room, a, [a, b, r], map);
    expect(iss.filter((i) => i.kind === 'overlap')).toHaveLength(1);
  });
});

describe('autoDesign', () => {
  it('designs a whole living room inside its bounds', () => {
    const plan = singleRoomPlan(450, 400);
    const room = plan.rooms[0];
    const d = autoDesign({ plan, roomId: room.id, products: CATALOGUE, style: 'modern-indian' });
    expect(d.items.length).toBeGreaterThanOrEqual(4);
    const map = new Map(CATALOGUE.map((p) => [p.id, p]));
    for (const it of d.items) {
      const iss = checkPlacement(plan, room, it, d.items, map);
      expect(iss.filter((i) => i.kind === 'outside_room')).toHaveLength(0);
    }
    expect(d.finishes[surfaceKey.floor(room.id)]?.productId).toBe('tile');
    const louvered = Object.values(d.finishes).filter((f) => f?.finishType === 'louver');
    expect(louvered).toHaveLength(1);
  });

  it('respects kept surfaces and scope', () => {
    const plan = singleRoomPlan(450, 400);
    const room = plan.rooms[0];
    const floorKey = surfaceKey.floor(room.id);
    const base = {
      roomId: room.id,
      finishes: { [floorKey]: { productId: 'existing-floor', finishType: 'wood' as const } },
      items: [],
      lighting: { preset: 'day' as const },
      keep: [floorKey],
    };
    const d = autoDesign({ plan, roomId: room.id, products: CATALOGUE, base });
    expect(d.finishes[floorKey]?.productId).toBe('existing-floor');
    const w = roomWalls(plan, room)[0];
    const only = autoDesign({ plan, roomId: room.id, products: CATALOGUE, scope: [surfaceKey.wall(w.id)], furnish: false });
    expect(Object.keys(only.finishes)).toEqual([surfaceKey.wall(w.id)]);
    expect(only.items).toHaveLength(0);
  });
});
