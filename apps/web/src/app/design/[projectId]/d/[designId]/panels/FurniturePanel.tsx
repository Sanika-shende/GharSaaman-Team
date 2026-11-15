'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { FitIssue, PlacedItem } from '@gs/room-model';
import { useToast } from '@/components/toast';
import { Badge, Button, cx, Input, Modal } from '@/components/ui';
import { api } from '@/lib/api';
import { formatINR } from '@/lib/format';
import type { ProductDTO } from '@/server/catalog';
import type { EditorCtx } from '../Editor';

const ProductViewer = dynamic(() => import('@/components/three/ProductViewer'), { ssr: false });

const GROUPS: [string, string[]][] = [
  ['Sofas', ['sofa']],
  ['Chairs', ['armchair', 'chair']],
  ['Tables', ['coffee_table', 'side_table', 'dining_table', 'study_desk']],
  ['Beds', ['bed']],
  ['Storage', ['tv_unit', 'cabinet', 'wardrobe', 'pooja_unit']],
  ['Rugs', ['rug']],
  ['Plants', ['plant']],
  ['Lights', ['floor_lamp', 'pendant']],
  ['Wall decor', ['wall_art', 'mirror']],
];

export function FurniturePanel({ ctx, issues, updateItem, addItem }: { ctx: EditorCtx; issues: Record<string, FitIssue[]>; updateItem: (id: string, patch: Partial<PlacedItem>) => void; addItem: (p: ProductDTO) => void }) {
  const { scene, products, commit, selection, setSelection } = ctx;
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [group, setGroup] = useState(GROUPS[0][0]);
  const [q, setQ] = useState('');
  const [ar, setAr] = useState<ProductDTO | null>(null);
  const [busy, setBusy] = useState(false);
  const sel = selection?.type === 'item' ? scene.items.find((i) => i.id === selection.id) : undefined;
  const selP = sel ? products.get(sel.productId) : undefined;

  const catalog = useMemo(() => {
    const shapes = GROUPS.find(([g]) => g === group)?.[1] ?? [];
    return [...products.values()].filter((p) => p.kind !== 'finish' && (q ? p.title.toLowerCase().includes(q.toLowerCase()) : shapes.includes(p.shape)));
  }, [products, group, q]);

  async function refurnish() {
    setBusy(true);
    try {
      const r = await api<{ scene: typeof scene }>(`/api/designs/${ctx.designId}/autodesign`, { body: { scene, furnish: true, variant: Math.floor(Math.random() * 5) } });
      commit({ ...scene, items: r.scene.items });
      toast('New furniture layout. Locked and owned items stayed. Undo to go back.', 'ok');
    } catch (e) {
      toast((e as Error).message, 'bad');
    } finally {
      setBusy(false);
    }
  }

  if (sel && selP) {
    const alts = [...products.values()].filter((p) => p.shape === selP.shape && p.id !== selP.id);
    const its = issues[sel.id] ?? [];
    return (
      <div className="flex flex-col gap-4">
        <button onClick={() => setSelection(null)} className="w-fit text-sm text-ink-4">
          ← All furniture
        </button>
        <div className="flex gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={selP.images[0]} alt="" className="h-20 w-24 rounded-xl object-cover" />
          <div>
            <div className="font-semibold">{selP.title}</div>
            <div className="text-sm text-ink-3">{selP.width} × {selP.depth} × {selP.height} cm</div>
            <div className="text-sm font-bold">{sel.owned ? 'Already owned' : formatINR(selP.pricePaise)}</div>
          </div>
        </div>
        {its.map((i, n) => (
          <div key={n} className={cx('rounded-lg p-2 text-xs font-semibold', i.severity === 'error' ? 'bg-[#FEF3F2] text-bad' : 'bg-[#FFFAEB] text-warn')}>
            {i.message}
          </div>
        ))}
        {selP.variants.length > 0 && (
          <div className="flex gap-2">
            {selP.variants.map((v) => (
              <button key={v.name} title={v.name} aria-label={v.name} onClick={() => updateItem(sel.id, { variant: v.name })} className={cx('h-8 w-8 rounded-full border-2', (sel.variant ?? selP.variants[0].name) === v.name ? 'border-ink' : 'border-white ring-1 ring-line-2')} style={{ background: v.hex }} />
            ))}
          </div>
        )}
        <div className="grid grid-cols-4 gap-2">
          <Button size="sm" variant="secondary" onClick={() => updateItem(sel.id, { rotation: (sel.rotation + 345) % 360 })}>
            ⟲ 15°
          </Button>
          <Button size="sm" variant="secondary" onClick={() => updateItem(sel.id, { rotation: (sel.rotation + 15) % 360 })}>
            ⟳ 15°
          </Button>
          <Button size="sm" variant="secondary" onClick={() => updateItem(sel.id, { rotation: (sel.rotation + 90) % 360 })}>
            90°
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const copy = { ...sel, id: `${sel.id}c${Date.now().toString(36)}`, position: { x: sel.position.x + 30, y: sel.position.y + 30 } };
              commit({ ...scene, items: [...scene.items, copy] });
            }}
          >
            Copy
          </Button>
        </div>
        {(selP.wallMounted || selP.shape === 'pendant') && (
          <label className="flex items-center gap-2 text-sm">
            Height from floor
            <Input type="number" className="w-24" value={sel.elevation} onChange={(e) => updateItem(sel.id, { elevation: Math.max(0, Number(e.target.value)) })} /> cm
          </label>
        )}
        <div className="flex flex-col gap-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={!!sel.owned} onChange={(e) => updateItem(sel.id, { owned: e.target.checked })} /> I already own this (leave out of cart)
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={!!sel.locked} onChange={(e) => updateItem(sel.id, { locked: e.target.checked })} /> Lock position (AI keeps it)
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setAr(selP)}>
            View in AR
          </Button>
          <Link href={`/shop/p/${selP.slug}`} target="_blank" className="flex h-8 items-center rounded-lg border border-line-2 px-3 text-[13px] font-semibold">
            Product page ↗
          </Link>
          <Button
            size="sm"
            variant="danger"
            onClick={() => {
              commit({ ...scene, items: scene.items.filter((i) => i.id !== sel.id) });
              setSelection(null);
            }}
          >
            Remove
          </Button>
        </div>
        {alts.length > 0 && (
          <div>
            <div className="mb-2 text-[13px] font-semibold">Swap for</div>
            <div className="grid grid-cols-2 gap-2">
              {alts.map((p) => (
                <button key={p.id} onClick={() => updateItem(sel.id, { productId: p.id, variant: undefined })} className="overflow-hidden rounded-xl border border-line text-left hover:border-ink">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.images[0]} alt="" className="aspect-[4/3] w-full object-cover" />
                  <div className="p-2 text-xs">
                    <div className="line-clamp-1 font-semibold">{p.title}</div>
                    <div className="text-ink-4">
                      {formatINR(p.pricePaise)} · {p.width} cm wide
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="text-xs text-ink-4">Drag in the 3D view to move. Keys: R rotates, Shift+R turns 90°, Delete removes.</p>
        <Modal open={!!ar} onClose={() => setAr(null)} title={ar?.title ?? ''} wide>
          {ar && <ProductViewer p={ar} variantColor={ar.variants.find((v) => v.name === sel.variant)?.hex} />}
        </Modal>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Button size="sm" onClick={() => setAdding(!adding)} variant={adding ? 'dark' : 'primary'}>
          {adding ? 'Done adding' : '+ Add furniture'}
        </Button>
        <Button size="sm" variant="secondary" onClick={refurnish} loading={busy}>
          ✨ Refurnish with AI
        </Button>
      </div>
      {adding && (
        <div className="flex flex-col gap-2 rounded-xl bg-canvas p-3">
          <Input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
          {!q && (
            <div className="scrollbar-none flex gap-1 overflow-x-auto">
              {GROUPS.map(([g]) => (
                <button key={g} onClick={() => setGroup(g)} className={cx('h-7 shrink-0 rounded-full px-3 text-xs font-semibold', group === g ? 'bg-ink text-white' : 'bg-white')}>
                  {g}
                </button>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            {catalog.map((p) => (
              <button key={p.id} onClick={() => addItem(p)} className="overflow-hidden rounded-xl border border-line bg-white text-left hover:border-ink">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.images[0]} alt="" className="aspect-[4/3] w-full object-cover" />
                <div className="p-2 text-xs">
                  <div className="line-clamp-1 font-semibold">{p.title}</div>
                  <div className="text-ink-4">
                    {formatINR(p.pricePaise)} · {p.width}×{p.depth}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-col divide-y divide-line rounded-xl border border-line">
        {scene.items.map((it) => {
          const p = products.get(it.productId);
          if (!p) return null;
          const iss = issues[it.id];
          return (
            <button key={it.id} onClick={() => setSelection({ type: 'item', id: it.id })} className="flex items-center gap-3 p-2.5 text-left hover:bg-canvas">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.images[0]} alt="" className="h-10 w-12 rounded-md object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{p.title}</span>
                {iss?.length ? <span className="block truncate text-xs text-bad">{iss[0].message}</span> : <span className="block text-xs text-ink-4">{p.width} × {p.depth} cm</span>}
              </span>
              {it.owned && <Badge>owned</Badge>}
              {it.locked && <Badge>locked</Badge>}
              <span className="text-xs font-semibold">{it.owned ? '—' : formatINR(p.pricePaise)}</span>
            </button>
          );
        })}
        {!scene.items.length && <div className="p-4 text-sm text-ink-4">No furniture yet.</div>}
      </div>
    </div>
  );
}
