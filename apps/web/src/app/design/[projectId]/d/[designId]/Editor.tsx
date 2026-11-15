'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Component, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { checkAll, computeBOQ, describeWall, roomWalls, surfaceKey, type HomePlan, type LightingPreset, type PlacedItem, type ProductLite, type RoomDesign, type SurfaceKey } from '@gs/room-model';
import type { RoomCanvasHandle } from '@/components/three/RoomCanvas';
import type { Selection, ViewMode } from '@/components/three/RoomScene';
import { useToast } from '@/components/toast';
import { Button, cx, Modal, Spinner, Tabs } from '@/components/ui';
import { api, notifyCartChanged } from '@/lib/api';
import { applyFinish, placeNew, snapToWall } from '@/lib/editor';
import { formatINR } from '@/lib/format';
import type { ProductDTO } from '@/server/catalog';
import { BoqPanel } from './panels/BoqPanel';
import { CommentsPanel } from '@/components/CommentsPanel';
import { FurniturePanel } from './panels/FurniturePanel';
import { SurfacesPanel } from './panels/SurfacesPanel';
import { VersionsPanel } from './panels/VersionsPanel';

const RoomCanvas = dynamic(() => import('@/components/three/RoomCanvas'), { ssr: false, loading: () => <div className="flex h-full items-center justify-center bg-[#EEF0F3]"><Spinner /></div> });

type Tab = 'surfaces' | 'furniture' | 'boq' | 'versions' | 'comments';

export interface EditorCtx {
  plan: HomePlan;
  scene: RoomDesign;
  products: Map<string, ProductDTO>;
  lite: Map<string, ProductLite>;
  commit: (scene: RoomDesign, plan?: HomePlan) => void;
  selection: Selection;
  setSelection: (s: Selection) => void;
  focus: SurfaceKey | null;
  setFocus: (k: SurfaceKey | null) => void;
  designId: string;
  roomId: string;
  surfaceName: (k: SurfaceKey) => string;
}

const toLite = (p: ProductDTO): ProductLite => ({
  id: p.id,
  title: p.title,
  sellerId: p.sellerId,
  categorySlug: p.categorySlug ?? '',
  kind: p.kind,
  pricePaise: p.pricePaise,
  width: p.width,
  depth: p.depth,
  height: p.height,
  shape: p.shape,
  color: p.color,
  finishType: p.finishType ?? undefined,
  coverage: p.coverage ?? undefined,
  wallMounted: p.wallMounted,
  styleTags: p.styleTags,
});

class CanvasErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error) {
    console.error('RoomCanvas error:', error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-canvas p-6 text-center">
          <p className="text-sm font-semibold text-ink">3D Canvas encountered an issue on this device</p>
          <p className="mt-1 text-xs text-ink-3">You can still edit surfaces, furniture, and view the BOQ.</p>
          <button
            onClick={() => this.setState({ hasError: false })}
            className="mt-3 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white"
          >
            Retry 3D view
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function Editor({ projectId, design, initialPlan, initialScene, applyProductId }: { projectId: string; design: { id: string; name: string; version: number; shareToken: string | null; roomId: string }; initialPlan: HomePlan; initialScene: RoomDesign; applyProductId?: string }) {
  const toast = useToast();
  const canvas = useRef<RoomCanvasHandle>(null);
  const normalizedPlan: HomePlan = useMemo(() => {
    const raw = initialPlan || { version: 1, walls: [], rooms: [] };
    const walls = (Array.isArray(raw.walls) ? raw.walls : []).map((w) => ({
      ...w,
      openings: Array.isArray(w.openings) ? w.openings : [],
      features: Array.isArray(w.features) ? w.features : [],
    }));
    const rooms = Array.isArray(raw.rooms) ? raw.rooms : [];
    return { ...raw, walls, rooms };
  }, [initialPlan]);

  const [plan, setPlan] = useState<HomePlan>(normalizedPlan);
  const [scene, setScene] = useState<RoomDesign>(() => ({
    roomId: design.roomId,
    finishes: initialScene?.finishes ?? {},
    items: initialScene?.items ?? [],
    lighting: initialScene?.lighting ?? { preset: 'day' },
    keep: initialScene?.keep ?? [],
  }));
  const [past, setPast] = useState<{ plan: HomePlan; scene: RoomDesign }[]>([]);
  const [future, setFuture] = useState<{ plan: HomePlan; scene: RoomDesign }[]>([]);
  const [products, setProducts] = useState<Map<string, ProductDTO>>(new Map());
  const [selection, setSelection] = useState<Selection>(null);
  const [focus, setFocus] = useState<SurfaceKey | null>(null);
  const [view, setView] = useState<ViewMode>('orbit');
  const [tab, setTab] = useState<Tab>(applyProductId ? 'surfaces' : 'surfaces');
  const [name, setName] = useState(design.name);
  const [status, setStatus] = useState<'saved' | 'saving' | 'dirty' | 'error'>('saved');
  const version = useRef(design.version);
  const planDirty = useRef(false);
  const [share, setShare] = useState<string | null>(design.shareToken);
  const [shareOpen, setShareOpen] = useState(false);
  const [applying, setApplying] = useState<string | undefined>(applyProductId);

  const room = useMemo(() => {
    return (
      (plan.rooms ?? []).find((r) => r.id === design.roomId) ||
      (plan.rooms ?? [])[0] || {
        id: design.roomId || 'room-1',
        name: 'Room',
        type: 'living' as const,
        polygon: [
          { x: 0, y: 0 },
          { x: 400, y: 0 },
          { x: 400, y: 360 },
          { x: 0, y: 360 },
        ],
        ceilingHeight: 300,
      }
    );
  }, [plan.rooms, design.roomId]);
  const changeSeq = useRef(0);
  const dragOrigin = useRef<{ plan: HomePlan; scene: RoomDesign } | null>(null);
  const markDirty = () => {
    changeSeq.current++;
    setStatus('dirty');
  };

  useEffect(() => {
    api<{ products: ProductDTO[] }>('/api/catalogue').then((r) => setProducts(new Map(r.products.map((p) => [p.id, p]))));
  }, []);

  const lite = useMemo(() => new Map([...products.values()].map((p) => [p.id, toLite(p)])), [products]);

  const commit = useCallback(
    (next: RoomDesign, nextPlan?: HomePlan) => {
      setPast((p) => [...p.slice(-49), { plan, scene }]);
      setFuture([]);
      setScene(next);
      if (nextPlan) {
        setPlan(nextPlan);
        planDirty.current = true;
      }
      markDirty();
    },
    [plan, scene],
  );

  const undo = useCallback(() => {
    const last = past[past.length - 1];
    if (!last) return;
    setFuture((f) => [{ plan, scene }, ...f]);
    setPast((p) => p.slice(0, -1));
    if (last.plan !== plan) planDirty.current = true;
    setPlan(last.plan);
    setScene(last.scene);
    markDirty();
  }, [past, plan, scene]);

  const redo = useCallback(() => {
    const next = future[0];
    if (!next) return;
    setPast((p) => [...p, { plan, scene }]);
    setFuture((f) => f.slice(1));
    if (next.plan !== plan) planDirty.current = true;
    setPlan(next.plan);
    setScene(next.scene);
    markDirty();
  }, [future, plan, scene]);

  // Autosave one second after the last change.
  useEffect(() => {
    if (status !== 'dirty') return;
    const t = setTimeout(async () => {
      setStatus('saving');
      const seq = changeSeq.current;
      try {
        if (planDirty.current) {
          await api(`/api/projects/${projectId}`, { method: 'PATCH', body: { plan } });
          planDirty.current = false;
        }
        const r = await api<{ version: number }>(`/api/designs/${design.id}`, { method: 'PATCH', body: { scene, expectedVersion: version.current } });
        version.current = r.version;
        setStatus(changeSeq.current === seq ? 'saved' : 'dirty');
      } catch (e) {
        setStatus('error');
        toast((e as Error).message, 'bad');
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [status, scene, plan, projectId, design.id, toast]);

  const issues = useMemo(() => (lite.size ? checkAll(plan, room, scene.items, lite) : {}), [plan, room, scene.items, lite]);
  const errorCount = useMemo(() => Object.values(issues).filter((l) => l.some((i) => i.severity === 'error')).length, [issues]);
  const boq = useMemo(() => (lite.size ? computeBOQ(plan, scene, lite) : null), [plan, scene, lite]);

  const walls = useMemo(() => roomWalls(plan, room), [plan, room]);
  const surfaceName = useCallback(
    (k: SurfaceKey) => {
      if (k.startsWith('floor:')) return 'Floor';
      if (k.startsWith('ceiling:')) return 'Ceiling';
      const i = walls.findIndex((w) => surfaceKey.wall(w.id) === k);
      return i >= 0 ? describeWall(plan, walls[i], i) : 'Wall';
    },
    [walls, plan],
  );

  const onSelect = useCallback(
    (s: Selection) => {
      if (s?.type === 'surface' && applying) {
        const p = products.get(applying);
        if (p) {
          const ok = (s.key.startsWith('wall:') && ['paint', 'louver', 'panel', 'wallpaper', 'stone', 'tile'].includes(p.finishType ?? '')) || (s.key.startsWith('floor:') && ['tile', 'wood', 'laminate', 'stone'].includes(p.finishType ?? '')) || (s.key.startsWith('ceiling:') && ['false_ceiling', 'paint'].includes(p.finishType ?? ''));
          if (ok) {
            commit(applyFinish(scene, s.key, p));
            toast(`${p.title} applied to ${surfaceName(s.key)}`, 'ok');
            setApplying(undefined);
          } else toast(`${p.title} can't go on the ${surfaceName(s.key).toLowerCase()}`, 'bad');
        }
      }
      setSelection(s);
      if (s?.type === 'surface') setTab('surfaces');
      if (s?.type === 'item') setTab('furniture');
    },
    [applying, products, scene, commit, toast, surfaceName],
  );

  const onMoveItem = useCallback(
    (id: string, pos: { x: number; y: number }, done: boolean) => {
      const items = scene.items.map((i) => (i.id === id ? { ...i, position: { x: Math.round(pos.x / 5) * 5, y: Math.round(pos.y / 5) * 5 } } : i));
      if (!done) {
        if (!dragOrigin.current) dragOrigin.current = { plan, scene };
        setScene({ ...scene, items });
        return;
      }
      let it = items.find((i) => i.id === id)!;
      const p = lite.get(it.productId);
      if (p?.wallMounted) it = snapToWall(plan, room, it, p);
      const origin = dragOrigin.current ?? { plan, scene };
      dragOrigin.current = null;
      setPast((h) => [...h.slice(-49), origin]);
      setFuture([]);
      setScene({ ...scene, items: items.map((i) => (i.id === id ? it : i)) });
      markDirty();
    },
    [scene, lite, plan, room],
  );

  const updateItem = useCallback((id: string, patch: Partial<PlacedItem>) => commit({ ...scene, items: scene.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }), [scene, commit]);

  // Keyboard shortcuts
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if (selection?.type === 'item') {
        const it = scene.items.find((i) => i.id === selection.id);
        if (!it) return;
        if (e.key === 'Delete' || e.key === 'Backspace') {
          commit({ ...scene, items: scene.items.filter((i) => i.id !== it.id) });
          setSelection(null);
        }
        if (e.key.toLowerCase() === 'r') updateItem(it.id, { rotation: (it.rotation + (e.shiftKey ? 90 : 15)) % 360 });
      }
      if (e.key === 'Escape') {
        setSelection(null);
        setFocus(null);
        setApplying(undefined);
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [selection, scene, commit, undo, redo, updateItem]);

  async function snapshot() {
    const url = canvas.current?.capture();
    if (!url) return;
    try {
      await api(`/api/designs/${design.id}/render`, { body: { dataUrl: url } });
      const a = document.createElement('a');
      a.href = url;
      a.download = `${name.replace(/[^a-z0-9]+/gi, '-')}.png`;
      a.click();
      toast('Snapshot saved as the cover and downloaded', 'ok');
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  }

  async function shopRoom() {
    try {
      if (status !== 'saved') await new Promise((r) => setTimeout(r, 1200));
      const r = await api<{ added: number; cart: { count: number } }>('/api/cart/from-design', { body: { designId: design.id } });
      notifyCartChanged(r.cart.count);
      toast(`Added ${r.added} items with calculated quantities`, 'ok', { label: 'View cart', href: '/cart' });
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  }

  async function toggleShare(enabled: boolean) {
    const r = await api<{ shareToken: string | null }>(`/api/designs/${design.id}/share`, { body: { enabled } });
    setShare(r.shareToken);
  }

  const ctx: EditorCtx = { plan, scene, products, lite, commit, selection, setSelection: onSelect, focus, setFocus, designId: design.id, roomId: room.id, surfaceName };
  const applyingProduct = applying ? products.get(applying) : undefined;

  return (
    <div className="flex h-[100dvh] flex-col sm:h-[calc(100dvh-56px)]">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-3 py-2">
        <Link href={`/design/${projectId}`} className="text-sm text-ink-4" title="Back to floor plan">
          ← Plan
        </Link>
        <input
          aria-label="Design name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name !== design.name && api(`/api/designs/${design.id}`, { method: 'PATCH', body: { name } })}
          className="min-w-0 max-w-[260px] flex-1 rounded-lg px-2 py-1 font-display font-bold outline-none hover:bg-canvas focus:bg-canvas"
        />
        <span className={cx('text-xs', status === 'error' ? 'text-bad' : 'text-ink-4')}>{status === 'saved' ? 'Saved' : status === 'saving' ? 'Saving…' : status === 'error' ? 'Not saved' : 'Editing…'}</span>
        <div className="flex gap-1">
          <button className="h-8 rounded-lg px-2 text-sm hover:bg-canvas disabled:opacity-40" onClick={undo} disabled={!past.length} title="Undo (Ctrl+Z)">
            ↶
          </button>
          <button className="h-8 rounded-lg px-2 text-sm hover:bg-canvas disabled:opacity-40" onClick={redo} disabled={!future.length} title="Redo (Ctrl+Shift+Z)">
            ↷
          </button>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setShareOpen(true)}>
            Share
          </Button>
          <Button size="sm" variant="secondary" onClick={snapshot}>
            Snapshot
          </Button>
          <Button size="sm" onClick={shopRoom} disabled={!boq}>
            Shop this room{boq ? ` · ${formatINR(boq.materialsPaise)}` : ''}
          </Button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(260px,52%)_1fr] lg:grid-cols-[1fr_400px] lg:grid-rows-1">
        <div className="relative min-h-0">
          {room && (
            <CanvasErrorBoundary>
              <RoomCanvas ref={canvas} plan={plan} room={room} scene={scene} products={products} selection={selection} onSelect={onSelect} onMoveItem={onMoveItem} view={view} focus={focus} issues={issues} />
            </CanvasErrorBoundary>
          )}
          {applyingProduct && (
            <div className="absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-3 rounded-full bg-ink px-4 py-2 text-sm text-white shadow-lg">
              Tap a wall, the floor or the ceiling to apply <b>{applyingProduct.title}</b>
              <button className="text-white/70 underline" onClick={() => setApplying(undefined)}>
                Cancel
              </button>
            </div>
          )}
          <div className="absolute bottom-3 left-3 flex flex-wrap gap-2">
            <div className="flex rounded-xl bg-white p-1 shadow" role="group" aria-label="View">
              {(
                [
                  ['orbit', '3D'],
                  ['top', 'Top'],
                  ['walk', 'Walk'],
                ] as [ViewMode, string][]
              ).map(([v, l]) => (
                <button key={v} onClick={() => { setView(v); setFocus(null); }} aria-pressed={view === v && !focus} className={cx('h-8 rounded-lg px-3 text-xs font-bold', view === v && !focus ? 'bg-ink text-white' : 'text-ink-2')}>
                  {l}
                </button>
              ))}
            </div>
            <div className="flex rounded-xl bg-white p-1 shadow" role="group" aria-label="Lighting">
              {(
                [
                  ['day', 'Day'],
                  ['golden', 'Golden'],
                  ['night', 'Night'],
                ] as [LightingPreset, string][]
              ).map(([v, l]) => (
                <button key={v} onClick={() => commit({ ...scene, lighting: { ...scene.lighting, preset: v } })} aria-pressed={scene.lighting.preset === v} className={cx('h-8 rounded-lg px-3 text-xs font-bold', scene.lighting.preset === v ? 'bg-brand text-white' : 'text-ink-2')}>
                  {l}
                </button>
              ))}
            </div>
            {focus && (
              <button onClick={() => setFocus(null)} className="h-10 rounded-xl bg-white px-3 text-xs font-bold shadow">
                See whole room
              </button>
            )}
          </div>
          {errorCount > 0 && (
            <button onClick={() => setTab('furniture')} className="absolute right-3 top-3 rounded-full bg-[#FEF3F2] px-3 py-1.5 text-xs font-bold text-bad shadow">
              {errorCount} item{errorCount > 1 ? 's' : ''} need{errorCount > 1 ? '' : 's'} attention
            </button>
          )}
        </div>

        <aside className="flex min-h-0 flex-col border-t border-line bg-white lg:border-l lg:border-t-0">
          <div className="border-b border-line p-2">
            <Tabs<Tab>
              value={tab}
              onChange={setTab}
              tabs={[
                { value: 'surfaces', label: 'Walls & floor' },
                { value: 'furniture', label: 'Furniture' },
                { value: 'boq', label: 'Cost' },
                { value: 'versions', label: 'Versions' },
                { value: 'comments', label: 'Comments' },
              ]}
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {!products.size ? (
              <Spinner />
            ) : tab === 'surfaces' ? (
              <SurfacesPanel ctx={ctx} boq={boq} />
            ) : tab === 'furniture' ? (
              <FurniturePanel ctx={ctx} issues={issues} updateItem={updateItem} addItem={(p) => {
                const l = lite.get(p.id)!;
                const it = placeNew(plan, room, scene.items, l, lite);
                commit({ ...scene, items: [...scene.items, it] });
                onSelect({ type: 'item', id: it.id });
              }} />
            ) : tab === 'boq' ? (
              <BoqPanel ctx={ctx} boq={boq} onShop={shopRoom} />
            ) : tab === 'versions' ? (
              <VersionsPanel ctx={ctx} />
            ) : (
              <CommentsPanel designId={design.id} surfaceName={surfaceName} selectedSurface={selection?.type === 'surface' ? selection.key : undefined} />
            )}
          </div>
        </aside>
      </div>

      <Modal open={shareOpen} onClose={() => setShareOpen(false)} title="Share this design">
        <div className="flex flex-col gap-4 text-sm">
          <p>Anyone with the link can view the 3D room, the cost breakdown and leave comments. They cannot edit it.</p>
          {share ? (
            <>
              <div className="flex gap-2">
                <input readOnly value={`${typeof window !== 'undefined' ? location.origin : ''}/share/${share}`} className="h-10 flex-1 rounded-lg border border-line-2 px-3 text-xs" onFocus={(e) => e.target.select()} />
                <Button
                  onClick={() => {
                    navigator.clipboard?.writeText(`${location.origin}/share/${share}`);
                    toast('Link copied', 'ok');
                  }}
                >
                  Copy
                </Button>
              </div>
              <div className="flex gap-2">
                <a className="font-semibold text-brand" href={`https://wa.me/?text=${encodeURIComponent(`Have a look at my room design: ${typeof window !== 'undefined' ? location.origin : ''}/share/${share}`)}`} target="_blank" rel="noreferrer">
                  Send on WhatsApp
                </a>
                <button className="ml-auto text-bad underline" onClick={() => toggleShare(false)}>
                  Stop sharing
                </button>
              </div>
            </>
          ) : (
            <Button onClick={() => toggleShare(true)}>Create share link</Button>
          )}
        </div>
      </Modal>
    </div>
  );
}
