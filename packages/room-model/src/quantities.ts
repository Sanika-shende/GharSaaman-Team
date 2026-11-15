import { cm2ToSqft, coverageNetAreaCm2, polygonArea, polygonPerimeter, wallLength, wallNetAreaCm2 } from './geometry';
import type { FinishSpec, HomePlan, PriceUnit, ProductLite, SurfaceKey } from './types';
import { parseSurfaceKey } from './geometry';

export interface SurfaceArea {
  key: SurfaceKey;
  sqft: number;
  /** Width and height used for panel counts (cm). */
  widthCm: number;
  heightCm: number;
  perimeterCm: number;
}

/** Area of a surface that a finish will cover, honouring partial coverage. */
export function surfaceArea(plan: HomePlan, key: SurfaceKey, finish?: FinishSpec): SurfaceArea | null {
  const { kind, id } = parseSurfaceKey(key);
  if (kind === 'wall') {
    const w = plan.walls.find((x) => x.id === id);
    if (!w) return null;
    const len = wallLength(w);
    if (finish?.coverage) {
      const c = finish.coverage;
      return {
        key,
        sqft: cm2ToSqft(coverageNetAreaCm2(w, c)),
        widthCm: c.width,
        heightCm: c.height,
        perimeterCm: 2 * (c.width + c.height),
      };
    }
    return { key, sqft: cm2ToSqft(wallNetAreaCm2(w)), widthCm: len, heightCm: w.height, perimeterCm: len };
  }
  const room = plan.rooms.find((r) => r.id === id);
  if (!room) return null;
  const area = polygonArea(room.polygon);
  const per = polygonPerimeter(room.polygon);
  return { key, sqft: cm2ToSqft(area), widthCm: Math.sqrt(area), heightCm: Math.sqrt(area), perimeterCm: per };
}

export interface FinishQty {
  qty: number;
  unit: PriceUnit;
  coveredSqft: number;
  labourPaise: number;
  note: string;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Convert a surface area into a purchasable quantity for a finish product.
 * - sqft: area × (1 + wastage)
 * - litre: area × coats ÷ sqft-per-litre
 * - box: ceil(area × (1 + wastage) ÷ sqft-per-box)
 * - panel: columns × rows of panels of the given size
 * - rft: running feet of the perimeter (skirting, moulding, cove profile)
 */
export function finishQuantity(product: ProductLite, area: SurfaceArea): FinishQty {
  const cov = product.coverage ?? { unit: 'sqft' as PriceUnit };
  const wastage = (cov.wastagePct ?? 0) / 100;
  const sqft = area.sqft;
  const labourPaise = Math.round(sqft * (cov.labourPerSqftPaise ?? 0));
  switch (cov.unit) {
    case 'litre': {
      const coats = cov.coats ?? 2;
      const per = cov.sqftPerUnit ?? 120;
      const qty = Math.max(1, Math.ceil(((sqft * coats) / per) * 10) / 10);
      return { qty, unit: 'litre', coveredSqft: r2(sqft), labourPaise, note: `${r2(sqft)} sq ft × ${coats} coats` };
    }
    case 'box': {
      const per = cov.sqftPerUnit ?? 10;
      const qty = Math.max(1, Math.ceil((sqft * (1 + wastage)) / per));
      return { qty, unit: 'box', coveredSqft: r2(sqft), labourPaise, note: `${r2(sqft)} sq ft + ${cov.wastagePct ?? 0}% wastage, ${per} sq ft/box` };
    }
    case 'panel': {
      const pw = cov.panelWidthCm ?? 15;
      const ph = cov.panelHeightCm ?? 270;
      const cols = Math.ceil(area.widthCm / pw);
      // Up to 15 cm above a panel run is closed with trim / ceiling cove, not a second row.
      const rows = Math.max(1, Math.ceil((area.heightCm - 15) / ph));
      const qty = Math.ceil(cols * rows * (1 + wastage));
      return { qty, unit: 'panel', coveredSqft: r2(sqft), labourPaise, note: `${cols} × ${rows} panels of ${pw}×${ph} cm` };
    }
    case 'rft': {
      const qty = Math.ceil((area.perimeterCm / 30.48) * (1 + wastage));
      return { qty, unit: 'rft', coveredSqft: r2(sqft), labourPaise, note: `${qty} running ft` };
    }
    case 'piece':
    case 'set':
      return { qty: 1, unit: cov.unit, coveredSqft: r2(sqft), labourPaise, note: '' };
    case 'sqft':
    default: {
      const qty = Math.ceil(sqft * (1 + wastage));
      return { qty, unit: 'sqft', coveredSqft: r2(sqft), labourPaise, note: `${r2(sqft)} sq ft + ${cov.wastagePct ?? 0}% wastage` };
    }
  }
}
