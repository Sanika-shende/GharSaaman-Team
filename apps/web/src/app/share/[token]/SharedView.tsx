'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import type { Boq, HomePlan, RoomDesign } from '@gs/room-model';
import type { Selection, ViewMode } from '@/components/three/RoomScene';
import { useToast } from '@/components/toast';
import { Button, cx, Spinner, Tabs } from '@/components/ui';
import { api, notifyCartChanged } from '@/lib/api';
import { formatINR, qtyLabel } from '@/lib/format';
import type { ProductDTO } from '@/server/catalog';
import { CommentsPanel } from '@/components/CommentsPanel';

const RoomCanvas = dynamic(() => import('@/components/three/RoomCanvas'), { ssr: false, loading: () => <div className="flex h-full items-center justify-center"><Spinner /></div> });

export function SharedView({ token, design, projectName, plan, scene: initial, boq, products, loggedIn }: { token: string; design: { id: string; name: string }; projectName: string; plan: HomePlan; scene: RoomDesign; boq: Boq; products: ProductDTO[]; loggedIn: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const [scene, setScene] = useState(initial);
  const [view, setView] = useState<ViewMode>('orbit');
  const [sel, setSel] = useState<Selection>(null);
  const [tab, setTab] = useState<'items' | 'comments'>('items');
  const map = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const room = plan.rooms.find((r) => r.id === scene.roomId)!;

  async function shop() {
    try {
      const r = await api<{ added: number; cart: { count: number } }>('/api/cart/from-design', { body: { shareToken: token } });
      notifyCartChanged(r.cart.count);
      toast(`Added ${r.added} items`, 'ok', { label: 'View cart', href: '/cart' });
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  }

  async function copy() {
    if (!loggedIn) return router.push(`/login?next=/share/${token}`);
    const r = await api<{ projectId: string; designId: string }>(`/api/share/${token}/copy`, { method: 'POST' });
    router.push(`/design/${r.projectId}/d/${r.designId}`);
  }

  return (
    <div className="grid h-[calc(100dvh-56px-64px)] grid-rows-[55%_1fr] sm:h-[calc(100dvh-56px)] lg:grid-cols-[1fr_380px] lg:grid-rows-1">
      <div className="relative">
        <RoomCanvas plan={plan} room={room} scene={scene} products={map} selection={sel} onSelect={setSel} view={view} readOnly />
        <div className="absolute bottom-3 left-3 flex gap-2">
          <div className="flex rounded-xl bg-white p-1 shadow">
            {(['orbit', 'top', 'walk'] as ViewMode[]).map((v) => (
              <button key={v} onClick={() => setView(v)} className={cx('h-8 rounded-lg px-3 text-xs font-bold capitalize', view === v ? 'bg-ink text-white' : '')}>
                {v === 'orbit' ? '3D' : v}
              </button>
            ))}
          </div>
          <div className="flex rounded-xl bg-white p-1 shadow">
            {(['day', 'golden', 'night'] as const).map((v) => (
              <button key={v} onClick={() => setScene({ ...scene, lighting: { preset: v } })} className={cx('h-8 rounded-lg px-3 text-xs font-bold capitalize', scene.lighting.preset === v ? 'bg-brand text-white' : '')}>
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>
      <aside className="flex min-h-0 flex-col border-l border-line bg-white">
        <div className="border-b border-line p-4">
          <div className="text-xs text-ink-4">{projectName}</div>
          <h1 className="font-display text-xl font-extrabold">{design.name}</h1>
          <div className="mt-1 text-2xl font-extrabold">{formatINR(boq.totalPaise)}</div>
          <div className="text-xs text-ink-4">Materials {formatINR(boq.materialsPaise)} · Installation {formatINR(boq.labourPaise)}</div>
          <div className="mt-3 flex gap-2">
            <Button onClick={shop}>Shop this look</Button>
            <Button variant="secondary" onClick={copy}>
              Use in my home
            </Button>
          </div>
        </div>
        <div className="p-2">
          <Tabs value={tab} onChange={setTab} tabs={[{ value: 'items', label: 'Items' }, { value: 'comments', label: 'Comments' }]} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {tab === 'items' ? (
            <div className="flex flex-col divide-y divide-line">
              {boq.lines
                .filter((l) => l.category !== 'labour')
                .map((l) => {
                  const p = l.productId ? map.get(l.productId) : undefined;
                  return (
                    <a key={l.key} href={p ? `/shop/p/${p.slug}` : undefined} className="flex items-center gap-3 py-2 text-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {p && <img src={p.images[0]} alt="" className="h-10 w-12 rounded-md object-cover" />}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{l.title}</span>
                        <span className="text-xs text-ink-4">{qtyLabel(l.qty, l.unit)}</span>
                      </span>
                      <span className="font-semibold">{l.owned ? '—' : formatINR(l.amountPaise)}</span>
                    </a>
                  );
                })}
            </div>
          ) : (
            <CommentsPanel designId={design.id} token={token} guest />
          )}
        </div>
      </aside>
    </div>
  );
}
