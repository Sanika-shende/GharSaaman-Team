'use client';

import { useMemo, useState } from 'react';
import { roomWalls, surfaceKey, type Boq, type SurfaceKey, type Wall } from '@gs/room-model';
import { WallElevation } from '@/components/plan/WallElevation';
import { useToast } from '@/components/toast';
import { Badge, Button, cx } from '@/components/ui';
import { api } from '@/lib/api';
import { applyFinish, FINISH_LABEL, finishesFor, removeFinish } from '@/lib/editor';
import { formatINR } from '@/lib/format';
import type { EditorCtx } from '../Editor';

export function SurfacesPanel({ ctx, boq }: { ctx: EditorCtx; boq: Boq | null }) {
  const { plan, scene, products, commit, selection, setSelection, setFocus, roomId, surfaceName } = ctx;
  const toast = useToast();
  const room = plan.rooms.find((r) => r.id === roomId)!;
  const walls = useMemo(() => roomWalls(plan, room), [plan, room]);
  const keys: SurfaceKey[] = [...walls.map((w) => surfaceKey.wall(w.id)), surfaceKey.floor(room.id), surfaceKey.ceiling(room.id)];
  const selected = selection?.type === 'surface' ? selection.key : null;
  const [variant, setVariant] = useState(1);
  const [busy, setBusy] = useState(false);

  const open = (k: SurfaceKey) => {
    setSelection({ type: 'surface', key: k });
    setFocus(k);
  };

  async function suggest(scope: SurfaceKey[]) {
    setBusy(true);
    try {
      const r = await api<{ scene: typeof scene }>(`/api/designs/${ctx.designId}/autodesign`, { body: { scene, scope, variant } });
      setVariant(variant + 1);
      commit({ ...scene, finishes: r.scene.finishes });
      toast(scope.length === 1 ? `New option for ${surfaceName(scope[0])}. Undo to go back.` : 'Surfaces redesigned. Undo to go back.', 'ok');
    } catch (e) {
      toast((e as Error).message, 'bad');
    } finally {
      setBusy(false);
    }
  }

  if (selected) {
    const spec = scene.finishes[selected];
    const current = spec ? products.get(spec.productId) : undefined;
    const wall = selected.startsWith('wall:') ? walls.find((w) => surfaceKey.wall(w.id) === selected) : undefined;
    const kept = scene.keep.includes(selected);
    const options = [...products.values()].filter((p) => p.kind === 'finish' && p.finishType && finishesFor(selected).includes(p.finishType));
    const types = [...new Set(options.map((o) => o.finishType!))];
    return (
      <SurfaceDetail
        key={selected}
        title={surfaceName(selected)}
        cost={boq?.bySurface[selected]}
        current={current}
        kept={kept}
        options={options}
        types={types}
        wall={wall}
        coverage={spec?.coverage}
        onBack={() => {
          setSelection(null);
          setFocus(null);
        }}
        onApply={(p) => commit(applyFinish(scene, selected, p))}
        onRemove={() => commit(removeFinish(scene, selected))}
        onKeep={() => commit({ ...scene, keep: kept ? scene.keep.filter((k) => k !== selected) : [...scene.keep, selected] })}
        onSuggest={() => suggest([selected])}
        busy={busy}
        onWallChange={(w) => commit(scene, { ...plan, walls: plan.walls.map((x) => (x.id === w.id ? w : x)) })}
        onCoverage={(c) => spec && commit({ ...scene, finishes: { ...scene.finishes, [selected]: { ...spec, coverage: c } } })}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-ink-3">Pick a surface to see it up close and change its finish. Lock a surface to keep it as it is when AI redesigns.</p>
      <div className="flex flex-col divide-y divide-line rounded-xl border border-line">
        {keys.map((k) => {
          const spec = scene.finishes[k];
          const p = spec ? products.get(spec.productId) : undefined;
          return (
            <button key={k} onClick={() => open(k)} className="flex items-center gap-3 p-2.5 text-left hover:bg-canvas">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p ? <img src={p.images[0]} alt="" className="h-10 w-12 rounded-md object-cover" /> : <span className="h-10 w-12 rounded-md bg-canvas" />}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{surfaceName(k)}</span>
                <span className="block truncate text-xs text-ink-4">{p ? `${p.title}${spec?.coverage ? ' · part of wall' : ''}` : 'As is'}</span>
              </span>
              {scene.keep.includes(k) && <Badge>kept</Badge>}
              <span className="text-xs font-semibold">{boq?.bySurface[k] ? formatINR(boq.bySurface[k]!) : ''}</span>
            </button>
          );
        })}
      </div>
      <Button variant="secondary" loading={busy} onClick={() => suggest(keys.filter((k) => !scene.keep.includes(k)))}>
        Redesign unlocked surfaces with AI
      </Button>
    </div>
  );
}

type P = EditorCtx['products'] extends Map<string, infer T> ? T : never;

function SurfaceDetail(props: {
  title: string;
  cost?: number;
  current?: P;
  kept: boolean;
  options: P[];
  types: string[];
  wall?: Wall;
  coverage?: { offset: number; width: number; elevation: number; height: number };
  onBack: () => void;
  onApply: (p: P) => void;
  onRemove: () => void;
  onKeep: () => void;
  onSuggest: () => void;
  busy: boolean;
  onWallChange: (w: Wall) => void;
  onCoverage: (c: { offset: number; width: number; elevation: number; height: number } | undefined) => void;
}) {
  const [type, setType] = useState(props.current?.finishType ?? props.types[0]);
  const list = props.options.filter((o) => o.finishType === type);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <button onClick={props.onBack} className="text-sm text-ink-4">
          ← All surfaces
        </button>
        <label className="flex items-center gap-1.5 text-xs font-semibold">
          <input type="checkbox" checked={props.kept} onChange={props.onKeep} /> Keep as is
        </label>
      </div>
      <div>
        <h3 className="font-display text-lg font-bold">{props.title}</h3>
        <div className="text-sm text-ink-3">{props.current ? `${props.current.title}${props.cost ? ` · ${formatINR(props.cost)} incl. installation` : ''}` : 'No new finish'}</div>
      </div>
      {props.wall && (
        <div>
          <div className="mb-1.5 text-[13px] font-semibold">Wall layout</div>
          <WallElevation wall={props.wall} height={props.wall.height} coverage={props.current && props.current.finishType !== 'paint' ? props.coverage ?? null : null} onWallChange={props.onWallChange} onCoverageChange={props.current && props.current.finishType !== 'paint' ? props.onCoverage : undefined} />
        </div>
      )}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[13px] font-semibold">Change finish</span>
          <Button size="sm" variant="ghost" onClick={props.onSuggest} loading={props.busy}>
            ✨ Suggest another
          </Button>
        </div>
        <div className="scrollbar-none mb-2 flex gap-1 overflow-x-auto">
          {props.types.map((t) => (
            <button key={t} onClick={() => setType(t)} className={cx('h-8 shrink-0 rounded-full px-3 text-xs font-semibold', type === t ? 'bg-ink text-white' : 'border border-line-2')}>
              {FINISH_LABEL[t] ?? t}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {list.map((p) => (
            <button key={p.id} onClick={() => props.onApply(p)} className={cx('overflow-hidden rounded-xl border text-left', props.current?.id === p.id ? 'border-brand ring-2 ring-brand' : 'border-line hover:border-ink')}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.images[0]} alt="" className="aspect-[4/3] w-full object-cover" />
              <div className="p-2">
                <div className="line-clamp-1 text-xs font-semibold">{p.title}</div>
                <div className="text-xs text-ink-4">
                  {formatINR(p.pricePaise)} / {p.unit === 'sqft' ? 'sq ft' : p.unit}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
      {props.current && (
        <button className="w-fit text-sm font-semibold text-bad" onClick={props.onRemove}>
          Remove finish
        </button>
      )}
    </div>
  );
}
