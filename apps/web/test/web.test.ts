import { describe, expect, it } from 'vitest';
import { roomWalls } from '@gs/room-model';
import { computeTotals, deriveOrderStatus, orderNumber } from '@/lib/pricing';
import { planFromDetection } from '@/server/adapters/ai';
import { razorpaySignature } from '@/server/adapters/payments';
import { productThumbSvg } from '@/server/thumbs';
import { applyFinish, placeNew, snapToWall } from '@/lib/editor';
import { singleRoomPlan, surfaceKey, type ProductLite, type RoomDesign } from '@gs/room-model';

describe('pricing', () => {
  it('charges shipping per seller below the free threshold and splits GST out of the total', () => {
    const t = computeTotals([
      { pricePaise: 600000, qty: 1, sellerId: 'a' },
      { pricePaise: 45000, qty: 2, sellerId: 'b' },
    ]);
    expect(t.subtotalPaise).toBe(690000);
    expect(t.shippingPaise).toBe(19900);
    expect(t.totalPaise).toBe(709900);
    expect(t.taxPaise).toBe(Math.round((709900 * 18) / 118));
    expect(t.sellers).toBe(2);
  });

  it('handles fractional quantities for litres and sq ft', () => {
    expect(computeTotals([{ pricePaise: 45000, qty: 2.5, sellerId: 'a' }]).subtotalPaise).toBe(112500);
  });

  it('derives order status from item statuses', () => {
    expect(deriveOrderStatus('PAID', ['PLACED', 'PACKED'])).toBe('PROCESSING');
    expect(deriveOrderStatus('PROCESSING', ['SHIPPED', 'PACKED'])).toBe('SHIPPED');
    expect(deriveOrderStatus('SHIPPED', ['DELIVERED', 'DELIVERED'])).toBe('DELIVERED');
    expect(deriveOrderStatus('PAID', ['CANCELLED'])).toBe('CANCELLED');
    expect(deriveOrderStatus('DELIVERED', ['RETURNED'])).toBe('REFUNDED');
    expect(deriveOrderStatus('PENDING_PAYMENT', ['PLACED'])).toBe('PENDING_PAYMENT');
  });

  it('order numbers look like GS-YYMMDD-XXXX', () => {
    expect(orderNumber(new Date('2026-10-30'))).toMatch(/^GS-261030-[0-9A-Z]{4,}$/);
  });
});

describe('payments', () => {
  it('computes the Razorpay checkout signature', () => {
    // documented formula: HMAC_SHA256(order_id + "|" + payment_id, key_secret)
    expect(razorpaySignature('order_1', 'pay_1', 'secret')).toBe('52115a0d3400de9e86aade1f1b6eba9e8974604f4e267a9e9a16633a4c8dd2cb');
    expect(razorpaySignature('order_1', 'pay_1', 'secret')).toHaveLength(64);
    expect(razorpaySignature('order_1', 'pay_1', 'secret')).not.toBe(razorpaySignature('order_1', 'pay_2', 'secret'));
  });
});

describe('floor plan detection -> plan', () => {
  it('builds rooms with shared walls and puts openings on the right walls', () => {
    const plan = planFromDetection({
      rooms: [
        { polygon: [{ x: 0, y: 0 }, { x: 500, y: 0 }, { x: 500, y: 400 }, { x: 0, y: 400 }] },
        { polygon: [{ x: 500, y: 0 }, { x: 800, y: 0 }, { x: 800, y: 400 }, { x: 500, y: 400 }] },
      ],
      openings: [
        { kind: 'door', a: { x: 500, y: 150 }, b: { x: 500, y: 240 } },
        { kind: 'window', a: { x: 150, y: 2 }, b: { x: 300, y: 2 } },
      ],
    });
    expect(plan.rooms.map((r) => r.type)).toEqual(['living', 'bedroom']);
    expect(plan.walls).toHaveLength(7);
    const shared = plan.walls.find((w) => w.a.x === 500 && w.b.x === 500)!;
    expect(shared.openings[0]).toMatchObject({ kind: 'door', width: 90 });
    const top = plan.walls.find((w) => w.a.y === 0 && w.b.y === 0 && Math.min(w.a.x, w.b.x) === 0)!;
    expect(top.openings[0]).toMatchObject({ kind: 'window', width: 150, sill: 90 });
    for (const r of plan.rooms) expect(roomWalls(plan, r)).toHaveLength(4);
  });
});

describe('editor helpers', () => {
  const plan = singleRoomPlan(400, 360);
  const room = plan.rooms[0];
  const tv: ProductLite = { id: 'tv', title: 'TV unit', sellerId: 's', categorySlug: 'tv', kind: 'furniture', pricePaise: 1, width: 180, depth: 40, height: 40, shape: 'tv_unit', color: '#000', wallMounted: true };

  it('snaps wall-mounted items flat against the nearest wall, facing in', () => {
    const it = snapToWall(plan, room, { id: 'x', productId: 'tv', position: { x: 200, y: 30 }, elevation: 40, rotation: 33 }, tv);
    expect(it.position.y).toBe(21);
    expect(it.rotation % 360).toBe(0);
  });

  it('places new items in a free spot', () => {
    const it = placeNew(plan, room, [], tv, new Map([[tv.id, tv]]));
    expect(it.elevation).toBe(40);
  });

  it('applying a finish keeps the wall coverage', () => {
    const k = surfaceKey.wall(plan.walls[0].id);
    const scene: RoomDesign = { roomId: room.id, finishes: { [k]: { productId: 'a', finishType: 'louver' as const, coverage: { offset: 10, width: 100, elevation: 0, height: 290 } } }, items: [], lighting: { preset: 'day' }, keep: [] };
    const next = applyFinish(scene, k, { id: 'b', finishType: 'panel' });
    expect(next.finishes[k]?.coverage?.width).toBe(100);
    expect(applyFinish(scene, k, { id: 'c', finishType: 'paint' }).finishes[k]?.coverage).toBeUndefined();
  });
});

describe('thumbnails', () => {
  it('draws an SVG for every shape and escapes the title', () => {
    for (const shape of ['sofa', 'armchair', 'bed', 'rug', 'plant', 'floor_lamp', 'pendant', 'tv_unit', 'wall_art', 'mirror', 'finish']) {
      const svg = productThumbSvg({ shape, color: '#886644', finishType: 'louver', material: 'louver', title: 'A <b> & co' });
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg).toContain('A &lt;b> &amp; co');
    }
  });
});
