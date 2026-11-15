import { addRoomFromPolygon, emptyPlan, newId, rectangleRoom, wallLength } from './geometry';
import type { HomePlan, Opening, Wall } from './types';

function findWall(plan: HomePlan, ax: number, ay: number, bx: number, by: number): Wall | undefined {
  return plan.walls.find(
    (w) => (w.a.x === ax && w.a.y === ay && w.b.x === bx && w.b.y === by) || (w.a.x === bx && w.a.y === by && w.b.x === ax && w.b.y === ay),
  );
}

function addOpening(plan: HomePlan, wall: Wall | undefined, o: Omit<Opening, 'id'>, fromA = true) {
  if (!wall) return;
  const len = wallLength(wall);
  const offset = fromA ? o.offset : len - o.offset - o.width;
  wall.openings.push({ ...o, offset, id: newId('o') });
}

/** A single rectangular room with one door and one window: the "blank room" flow. */
export function singleRoomPlan(widthCm = 400, depthCm = 360, type: HomePlan['rooms'][number]['type'] = 'living', name = 'Living room'): HomePlan {
  let plan = addRoomFromPolygon(emptyPlan(), rectangleRoom(widthCm, depthCm), { name, type, ceilingHeight: 300 });
  plan = { ...plan, source: { kind: 'template' } };
  addOpening(plan, findWall(plan, 0, depthCm, 0, 0) ?? plan.walls[3], { kind: 'door', offset: 40, width: 90, height: 210, sill: 0, swing: 'left' });
  addOpening(plan, plan.walls[1], { kind: 'window', offset: Math.round(depthCm / 2 - 75), width: 150, height: 135, sill: 90 });
  return plan;
}

/**
 * 2BHK template (about 950 sq ft). Coordinates are in cm with origin top-left.
 *
 *  +-----------+---------+---------+
 *  |  Living   | Dining  | Kitchen |
 *  |  520x420  | 320x420 | 260x420 |
 *  +-----+-----+--+------+---------+
 *  |Bath | Passage  | Bedroom 2    |
 *  +-----+----------+              |
 *  | Bedroom 1      |              |
 *  +----------------+--------------+
 */
export function twoBhkPlan(): HomePlan {
  let plan = emptyPlan();
  const rooms: [string, HomePlan['rooms'][number]['type'], number, number, number, number][] = [
    ['Living room', 'living', 0, 0, 520, 420],
    ['Dining', 'dining', 520, 0, 320, 420],
    ['Kitchen', 'kitchen', 840, 0, 260, 420],
    ['Bathroom', 'bathroom', 0, 420, 200, 200],
    ['Passage', 'passage', 200, 420, 420, 200],
    ['Bedroom 1', 'bedroom', 0, 620, 620, 380],
    ['Bedroom 2', 'bedroom', 620, 420, 480, 580],
  ];
  for (const [name, type, x, y, w, h] of rooms) {
    plan = addRoomFromPolygon(plan, rectangleRoom(w, h, { x, y }), { name, type, ceilingHeight: 300 });
  }
  const W = (ax: number, ay: number, bx: number, by: number) => findWall(plan, ax, ay, bx, by);
  // Living: main door on west wall, window on north wall.
  addOpening(plan, W(0, 420, 0, 0), { kind: 'door', offset: 60, width: 100, height: 210, sill: 0, swing: 'right' });
  addOpening(plan, W(0, 0, 520, 0), { kind: 'window', offset: 160, width: 200, height: 150, sill: 75 });
  addOpening(plan, W(520, 0, 840, 0), { kind: 'window', offset: 100, width: 120, height: 135, sill: 90 });
  addOpening(plan, W(840, 0, 1100, 0), { kind: 'window', offset: 70, width: 120, height: 100, sill: 110 });
  addOpening(plan, W(840, 420, 840, 0), { kind: 'opening', offset: 140, width: 120, height: 210, sill: 0 });
  // Bedroom 1 window south, door from passage.
  addOpening(plan, W(620, 1000, 0, 1000), { kind: 'window', offset: 210, width: 180, height: 135, sill: 90 });
  addOpening(plan, W(200, 620, 620, 620), { kind: 'door', offset: 260, width: 90, height: 210, sill: 0, swing: 'left' });
  // Bedroom 2 window east, door from passage.
  addOpening(plan, W(1100, 420, 1100, 1000), { kind: 'window', offset: 200, width: 180, height: 135, sill: 90 });
  addOpening(plan, W(620, 420, 620, 620), { kind: 'door', offset: 15, width: 90, height: 210, sill: 0, swing: 'right' });
  // Bathroom door from passage, ventilator.
  addOpening(plan, W(200, 420, 200, 620), { kind: 'door', offset: 15, width: 75, height: 210, sill: 0 });
  addOpening(plan, W(0, 620, 0, 420), { kind: 'window', offset: 70, width: 60, height: 45, sill: 170 });
  // Passage opens to living.
  addOpening(plan, W(200, 420, 520, 420), { kind: 'opening', offset: 100, width: 120, height: 210, sill: 0 });
  // Living feature beam
  const north = W(200, 420, 520, 420);
  if (north) north.features.push({ id: newId('f'), kind: 'switchboard', offset: 30, width: 20, height: 12, elevation: 110 });
  return { ...plan, source: { kind: 'template' } };
}

export const PLAN_TEMPLATES = [
  { slug: '2bhk', name: '2BHK apartment', sqft: 950, build: twoBhkPlan },
  { slug: 'single-living', name: 'Single living room 13×12 ft', sqft: 156, build: () => singleRoomPlan(400, 360, 'living', 'Living room') },
  { slug: 'single-bedroom', name: 'Single bedroom 12×11 ft', sqft: 132, build: () => singleRoomPlan(370, 340, 'bedroom', 'Bedroom') },
];
