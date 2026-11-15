import { finishQuantity, surfaceArea } from './quantities';
import type { Boq, BoqLine, FinishSpec, HomePlan, ProductLite, RoomDesign, SurfaceKey } from './types';

/**
 * Bill of quantities for one room design: one line per furniture product (grouped),
 * one line per finished surface, and labour lines. Items marked `owned` are listed
 * at zero so the user sees them but they never go to the cart.
 */
export function computeBOQ(plan: HomePlan, design: RoomDesign, products: ProductLite[] | Map<string, ProductLite>): Boq {
  const byId = products instanceof Map ? products : new Map(products.map((p) => [p.id, p]));
  const lines: BoqLine[] = [];
  const bySurface: Partial<Record<SurfaceKey, number>> = {};

  const grouped = new Map<string, { count: number; owned: number }>();
  for (const it of design.items) {
    const g = grouped.get(it.productId) ?? { count: 0, owned: 0 };
    if (it.owned) g.owned++;
    else g.count++;
    grouped.set(it.productId, g);
  }
  for (const [pid, g] of grouped) {
    const p = byId.get(pid);
    if (!p) continue;
    if (g.count > 0) {
      lines.push({
        key: `item:${pid}`,
        productId: pid,
        sellerId: p.sellerId,
        title: p.title,
        category: p.categorySlug,
        qty: g.count,
        unit: 'piece',
        unitPricePaise: p.pricePaise,
        amountPaise: p.pricePaise * g.count,
      });
    }
    if (g.owned > 0) {
      lines.push({
        key: `owned:${pid}`,
        productId: pid,
        sellerId: p.sellerId,
        title: p.title,
        category: p.categorySlug,
        qty: g.owned,
        unit: 'piece',
        unitPricePaise: 0,
        amountPaise: 0,
        owned: true,
        note: 'Already owned',
      });
    }
  }

  let labour = 0;
  for (const [key, spec] of Object.entries(design.finishes) as [SurfaceKey, FinishSpec | undefined][]) {
    if (!spec) continue;
    const p = byId.get(spec.productId);
    if (!p) continue;
    const area = surfaceArea(plan, key, spec);
    if (!area || area.sqft <= 0) continue;
    const q = finishQuantity(p, area);
    const amount = Math.round(q.qty * p.pricePaise);
    lines.push({
      key: `finish:${key}`,
      productId: p.id,
      sellerId: p.sellerId,
      title: p.title,
      category: p.categorySlug,
      surface: key,
      qty: q.qty,
      unit: q.unit,
      unitPricePaise: p.pricePaise,
      amountPaise: amount,
      note: q.note,
    });
    bySurface[key] = (bySurface[key] ?? 0) + amount;
    if (q.labourPaise > 0) {
      lines.push({
        key: `labour:${key}`,
        title: `Installation – ${p.title}`,
        category: 'labour',
        surface: key,
        qty: q.coveredSqft,
        unit: 'job',
        unitPricePaise: p.coverage?.labourPerSqftPaise ?? 0,
        amountPaise: q.labourPaise,
        note: `${q.coveredSqft} sq ft`,
      });
      labour += q.labourPaise;
      bySurface[key] = (bySurface[key] ?? 0) + q.labourPaise;
    }
  }

  const total = lines.reduce((s, l) => s + l.amountPaise, 0);
  return { lines, materialsPaise: total - labour, labourPaise: labour, totalPaise: total, bySurface };
}

/** Lines that can be added to a shopping cart (real products, not owned, not labour). */
export function cartableLines(boq: Boq): BoqLine[] {
  return boq.lines.filter((l) => l.productId && !l.owned && l.category !== 'labour' && l.amountPaise > 0);
}

/** ₹ formatting in Indian digit grouping. */
export function formatINR(paise: number, opts: { decimals?: boolean } = {}): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: opts.decimals ? 2 : 0,
    minimumFractionDigits: opts.decimals ? 2 : 0,
  }).format(rupees);
}

/** Short form: ₹2.6L, ₹46k. */
export function formatINRShort(paise: number): string {
  const r = paise / 100;
  if (r >= 1e7) return `₹${(r / 1e7).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (r >= 1e5) return `₹${(r / 1e5).toFixed(1).replace(/\.0$/, '')}L`;
  if (r >= 1e3) return `₹${Math.round(r / 1e3)}k`;
  return `₹${Math.round(r)}`;
}

export function boqToCSV(boq: Boq): string {
  const esc = (s: string | number | undefined) => {
    const v = String(s ?? '');
    return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  };
  const rows = [['Item', 'Category', 'Surface', 'Qty', 'Unit', 'Rate (₹)', 'Amount (₹)', 'Note']];
  for (const l of boq.lines) {
    rows.push([l.title, l.category, l.surface ?? '', String(l.qty), l.unit, (l.unitPricePaise / 100).toFixed(2), (l.amountPaise / 100).toFixed(2), l.note ?? '']);
  }
  rows.push(['Materials', '', '', '', '', '', (boq.materialsPaise / 100).toFixed(2), '']);
  rows.push(['Labour', '', '', '', '', '', (boq.labourPaise / 100).toFixed(2), '']);
  rows.push(['Total', '', '', '', '', '', (boq.totalPaise / 100).toFixed(2), '']);
  return rows.map((r) => r.map(esc).join(',')).join('\n');
}
