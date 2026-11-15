'use client';

import type { Boq } from '@gs/room-model';
import { Button } from '@/components/ui';
import { formatINR, qtyLabel } from '@/lib/format';
import type { EditorCtx } from '../Editor';

export function BoqPanel({ ctx, boq, onShop }: { ctx: EditorCtx; boq: Boq | null; onShop: () => void }) {
  if (!boq) return null;
  const groups = new Map<string, typeof boq.lines>();
  for (const l of boq.lines) {
    const g = l.surface ? ctx.surfaceName(l.surface) : l.owned ? 'Already owned' : 'Furniture & decor';
    groups.set(g, [...(groups.get(g) ?? []), l]);
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl bg-ink p-4 text-white">
        <div className="text-xs text-white/60">Estimated total</div>
        <div className="font-display text-3xl font-extrabold">{formatINR(boq.totalPaise)}</div>
        <div className="mt-1 text-xs text-white/70">
          Materials {formatINR(boq.materialsPaise)} · Installation {formatINR(boq.labourPaise)}
        </div>
      </div>
      {[...groups.entries()].map(([g, lines]) => (
        <div key={g}>
          <div className="mb-1 text-xs font-bold uppercase tracking-wide text-ink-4">{g}</div>
          <div className="flex flex-col divide-y divide-line rounded-xl border border-line">
            {lines.map((l) => (
              <div key={l.key} className="flex items-start justify-between gap-2 p-2.5 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-medium">{l.title}</div>
                  <div className="text-xs text-ink-4">
                    {l.unit === 'job' ? l.note : `${qtyLabel(l.qty, l.unit)} × ${formatINR(l.unitPricePaise)}`}
                    {l.unit !== 'job' && l.note ? ` · ${l.note}` : ''}
                  </div>
                </div>
                <div className="shrink-0 font-semibold">{l.owned ? '—' : formatINR(l.amountPaise)}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <Button size="lg" onClick={onShop}>
          Add all to cart · {formatINR(boq.materialsPaise)}
        </Button>
        <a href={`/api/designs/${ctx.designId}/boq?format=csv`} className="text-center text-sm font-semibold text-brand">
          Download BOQ (CSV)
        </a>
        <p className="text-xs text-ink-4">Installation is shown for budgeting and paid to the installer; the cart contains materials and furniture.</p>
      </div>
    </div>
  );
}
