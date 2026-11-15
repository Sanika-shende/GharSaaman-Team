'use client';

import { useMemo, useState } from 'react';
import type { CoverageSpec } from '@gs/room-model';
import { finishQuantity } from '@gs/room-model';
import { api, notifyCartChanged } from '@/lib/api';
import { formatINR, unitLabel } from '@/lib/format';
import { Button, Field, Input } from './ui';
import { useToast } from './toast';

interface Props {
  product: { id: string; title: string; pricePaise: number; unit: string; stock: number; kind: string; coverage: CoverageSpec | null; variants: { name: string; hex: string }[]; width: number; depth: number; height: number; sellerId: string; shape: string; color: string; categorySlug?: string };
}

/** Add-to-cart with variant picker; finishes get an area calculator that converts sq ft into boxes / litres / panels. */
export function AddToCart({ product }: Props) {
  const toast = useToast();
  const [variant, setVariant] = useState(product.variants[0]?.name);
  const [qty, setQty] = useState(1);
  const [area, setArea] = useState('');
  const [wallW, setWallW] = useState('');
  const [busy, setBusy] = useState(false);
  const isFinish = product.kind === 'finish' && product.coverage;

  const calc = useMemo(() => {
    if (!isFinish) return null;
    const sqft = Number(area);
    if (!sqft || sqft <= 0) return null;
    const side = Math.sqrt(sqft) * 30.48;
    const w = Number(wallW) > 0 ? Number(wallW) * 30.48 : side;
    const h = (sqft * 929.0304) / w;
    return finishQuantity(
      { id: product.id, title: product.title, sellerId: product.sellerId, categorySlug: '', kind: 'finish', pricePaise: product.pricePaise, width: product.width, depth: product.depth, height: product.height, shape: product.shape, color: product.color, coverage: product.coverage! },
      { key: 'wall:calc', sqft, widthCm: w, heightCm: h, perimeterCm: 4 * side },
    );
  }, [isFinish, area, wallW, product]);

  const finalQty = calc ? calc.qty : qty;

  async function add() {
    setBusy(true);
    try {
      const cart = await api<{ count: number }>('/api/cart', { body: { productId: product.id, qty: finalQty, variant } });
      notifyCartChanged(cart.count);
      toast(`Added ${product.title}`, 'ok', { label: 'View cart', href: '/cart' });
    } catch (e) {
      toast((e as Error).message, 'bad');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {product.variants.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold text-ink-2">Colour: {variant}</span>
          <div className="flex gap-2">
            {product.variants.map((v) => (
              <button key={v.name} onClick={() => setVariant(v.name)} title={v.name} aria-label={v.name} aria-pressed={v.name === variant} className={`h-9 w-9 rounded-full border-2 ${v.name === variant ? 'border-ink' : 'border-white ring-1 ring-line-2'}`} style={{ background: v.hex }} />
            ))}
          </div>
        </div>
      )}
      {isFinish ? (
        <div className="flex flex-col gap-3 rounded-xl bg-canvas p-3">
          <div className="text-[13px] font-semibold">How much do I need?</div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Area (sq ft)">
              <Input inputMode="decimal" value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. 120" />
            </Field>
            {product.coverage?.unit === 'panel' && (
              <Field label="Wall width (ft)">
                <Input inputMode="decimal" value={wallW} onChange={(e) => setWallW(e.target.value)} placeholder="e.g. 10" />
              </Field>
            )}
          </div>
          {calc ? (
            <div className="text-sm">
              You need <b>{calc.qty} {unitLabel(calc.unit)}</b> · {formatINR(Math.round(calc.qty * product.pricePaise))}
              <div className="text-xs text-ink-4">{calc.note}</div>
              {calc.labourPaise > 0 && <div className="text-xs text-ink-4">Installation ≈ {formatINR(calc.labourPaise)} (paid to installer)</div>}
            </div>
          ) : (
            <Field label={`Or enter quantity (${unitLabel(product.unit)})`}>
              <Input type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value)))} />
            </Field>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <span className="text-[13px] font-semibold text-ink-2">Qty</span>
          <div className="flex items-center rounded-[10px] border border-line-2">
            <button className="h-10 w-10 text-lg" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease">−</button>
            <span className="w-8 text-center text-sm font-semibold">{qty}</span>
            <button className="h-10 w-10 text-lg" onClick={() => setQty(Math.min(product.stock || 1, qty + 1))} aria-label="Increase">+</button>
          </div>
        </div>
      )}
      <Button size="lg" onClick={add} loading={busy} disabled={product.stock < Math.ceil(finalQty)}>
        {product.stock < Math.ceil(finalQty) ? 'Out of stock' : `Add to cart · ${formatINR(Math.round(finalQty * product.pricePaise))}`}
      </Button>
    </div>
  );
}
