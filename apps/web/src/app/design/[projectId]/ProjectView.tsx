'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { cm2ToSqft, describeWall, polygonArea, ROOM_TYPES, roomWalls, STYLES, surfaceKey, wallLength, type HomePlan, type SurfaceKey, type Wall } from '@gs/room-model';
import { deleteRoom, PlanEditor, type PlanSel } from '@/components/plan/PlanEditor';
import { WallElevation } from '@/components/plan/WallElevation';
import { useToast } from '@/components/toast';
import { Badge, Button, cx, Field, Input, Modal, Select } from '@/components/ui';
import { api, upload, waitForJob } from '@/lib/api';

interface DesignRef {
  id: string;
  name: string;
  roomId: string;
  renderUrl: string | null;
}

export function ProjectView({ project, initialPlan, designs, initialStyle }: { project: { id: string; name: string; coverUrl: string | null }; initialPlan: HomePlan; designs: DesignRef[]; initialStyle?: string }) {
  const router = useRouter();
  const toast = useToast();
  const normalizedPlan: HomePlan = useMemo(() => {
    const raw = initialPlan || { version: 1, walls: [], rooms: [] };
    return {
      ...raw,
      rooms: Array.isArray(raw.rooms) ? raw.rooms : [],
      walls: (Array.isArray(raw.walls) ? raw.walls : []).map((w) => ({
        ...w,
        openings: Array.isArray(w.openings) ? w.openings : [],
        features: Array.isArray(w.features) ? w.features : [],
      })),
    };
  }, [initialPlan]);

  const [plan, setPlan] = useState<HomePlan>(normalizedPlan);
  const [saved, setSaved] = useState<HomePlan>(normalizedPlan);
  const [sel, setSel] = useState<PlanSel>(normalizedPlan.rooms[0] ? { type: 'room', id: normalizedPlan.rooms[0].id } : null);
  const [designFor, setDesignFor] = useState<string | null>(null);
  const [name, setName] = useState(project.name);
  const [saving, setSaving] = useState(false);
  const dirty = plan !== saved;

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save(p = plan) {
    setSaving(true);
    try {
      await api(`/api/projects/${project.id}`, { method: 'PATCH', body: { plan: p, name } });
      setSaved(p);
      toast('Plan saved', 'ok');
    } catch (e) {
      toast((e as Error).message, 'bad');
    } finally {
      setSaving(false);
    }
  }

  const room = sel?.type === 'room' ? plan.rooms.find((r) => r.id === sel.id) : undefined;
  const wall = sel?.type === 'wall' || sel?.type === 'opening' ? plan.walls.find((w) => w.id === (sel.type === 'wall' ? sel.id : sel.wallId)) : undefined;
  const setWall = (w: Wall) => setPlan({ ...plan, walls: plan.walls.map((x) => (x.id === w.id ? w : x)) });

  return (
    <div className="flex h-[calc(100dvh-56px-64px)] flex-col sm:h-[calc(100dvh-56px)]">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <Link href="/design" className="text-sm text-ink-4">
          ← Homes
        </Link>
        <input aria-label="Home name" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name !== project.name && save()} className="min-w-0 flex-1 rounded-lg px-2 py-1 font-display text-lg font-bold outline-none hover:bg-canvas focus:bg-canvas" />
        <span className="text-xs text-ink-4">{dirty ? 'Unsaved changes' : 'Saved'}</span>
        <Button size="sm" onClick={() => save()} loading={saving} disabled={!dirty}>
          Save plan
        </Button>
      </div>
      <div className="grid min-h-0 flex-1 grid-rows-[1fr_auto] lg:grid-cols-[1fr_380px] lg:grid-rows-1">
        <div className="min-h-[300px]">
          <PlanEditor plan={plan} onChange={setPlan} selection={sel} onSelect={setSel} backgroundUrl={plan.source?.fileUrl && !plan.source.fileUrl.endsWith('.pdf') ? plan.source.fileUrl : null} />
        </div>
        <aside className="max-h-[45dvh] overflow-y-auto border-t border-line bg-white p-4 lg:max-h-none lg:border-l lg:border-t-0">
          <h2 className="mb-1 font-display text-lg font-bold">Rooms</h2>
          <p className="mb-3 text-xs text-ink-4">Step 2 of 3 · Check walls, doors and windows, then pick a room to design.</p>
          <div className="flex flex-col gap-2">
            {plan.rooms.map((r) => {
              const ds = designs.filter((d) => d.roomId === r.id);
              return (
                <div key={r.id} className={cx('rounded-xl border p-3', sel?.type === 'room' && sel.id === r.id ? 'border-ink' : 'border-line')}>
                  <button className="flex w-full items-center justify-between text-left" onClick={() => setSel({ type: 'room', id: r.id })}>
                    <span className="font-semibold">{r.name}</span>
                    <span className="text-xs text-ink-4">{Math.round(cm2ToSqft(polygonArea(r.polygon)))} sq ft</span>
                  </button>
                  {ds.map((d) => (
                    <Link key={d.id} href={`/design/${project.id}/d/${d.id}`} className="mt-1 block text-sm text-brand">
                      {d.name} →
                    </Link>
                  ))}
                  <Button
                    size="sm"
                    variant={ds.length ? 'secondary' : 'primary'}
                    className="mt-2 w-full"
                    onClick={async () => {
                      if (dirty) await save();
                      setDesignFor(r.id);
                    }}
                  >
                    {ds.length ? 'Another AI option' : 'Design this room with AI'}
                  </Button>
                </div>
              );
            })}
            {!plan.rooms.length && <div className="rounded-xl bg-canvas p-4 text-sm text-ink-3">Draw a room with “Rectangle room” or “Draw room”.</div>}
          </div>

          {room && (
            <div className="mt-6 flex flex-col gap-3 border-t border-line pt-4">
              <h3 className="font-semibold">Room details</h3>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Name">
                  <Input value={room.name} onChange={(e) => setPlan({ ...plan, rooms: plan.rooms.map((x) => (x.id === room.id ? { ...x, name: e.target.value } : x)) })} />
                </Field>
                <Field label="Type">
                  <Select value={room.type} onChange={(e) => setPlan({ ...plan, rooms: plan.rooms.map((x) => (x.id === room.id ? { ...x, type: e.target.value as never } : x)) })}>
                    {ROOM_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Ceiling height (cm)">
                  <Input type="number" value={room.ceilingHeight} onChange={(e) => {
                    const h = Math.max(210, Math.min(600, Number(e.target.value)));
                    const ids = new Set(roomWalls(plan, room).map((w) => w.id));
                    setPlan({ ...plan, rooms: plan.rooms.map((x) => (x.id === room.id ? { ...x, ceilingHeight: h } : x)), walls: plan.walls.map((w) => (ids.has(w.id) ? { ...w, height: h } : w)) });
                  }} />
                </Field>
              </div>
              <div className="text-xs text-ink-4">Walls: {roomWalls(plan, room).map((w, i) => describeWall(plan, w, i)).join(', ')}</div>
              <button className="w-fit text-sm font-semibold text-bad" onClick={() => { setPlan(deleteRoom(plan, room.id)); setSel(null); }}>
                Delete room
              </button>
            </div>
          )}

          {wall && <WallPanel wall={wall} setWall={setWall} />}
        </aside>
      </div>
      {designFor && (
        <DesignRoomModal
          plan={plan}
          roomId={designFor}
          projectId={project.id}
          initialStyle={initialStyle}
          onClose={() => setDesignFor(null)}
          onDone={(id) => router.push(`/design/${project.id}/d/${id}`)}
        />
      )}
    </div>
  );
}

function WallPanel({ wall, setWall }: { wall: Wall; setWall: (w: Wall) => void }) {
  const toast = useToast();
  const [scanning, setScanning] = useState('');
  const len = wallLength(wall);

  async function scan(file: File) {
    try {
      setScanning('Uploading photo…');
      const up = await upload(file, 'walls');
      setScanning('Finding doors and windows…');
      const { job } = await api<{ job: { id: string } }>('/api/ai/jobs', { body: { kind: 'wallscan', imageUrl: up.url } });
      const out = await waitForJob<{ openings: { kind: 'door' | 'window'; offsetPct: number; widthPct: number; sillPct: number; heightPct: number }[]; note?: string }>(job.id);
      const openings = out.openings.map((o, i) => ({
        id: `${wall.id}_scan${Date.now()}${i}`,
        kind: o.kind,
        offset: Math.round(o.offsetPct * len),
        width: Math.round(o.widthPct * len),
        sill: o.kind === 'door' ? 0 : Math.round(o.sillPct * wall.height),
        height: Math.round(o.heightPct * wall.height),
      }));
      setWall({ ...wall, openings, verified: true });
      toast(out.note ?? `Found ${openings.length} opening(s). Drag to fine-tune.`, 'ok');
    } catch (e) {
      toast((e as Error).message, 'bad');
    } finally {
      setScanning('');
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-3 border-t border-line pt-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Wall · {Math.round(len)} cm</h3>
        {wall.verified && <Badge tone="ok">checked</Badge>}
      </div>
      <Field label="Wall name (optional)">
        <Input value={wall.name ?? ''} placeholder="e.g. TV wall" onChange={(e) => setWall({ ...wall, name: e.target.value || undefined })} />
      </Field>
      <WallElevation wall={wall} height={wall.height} onWallChange={setWall} />
      <label className="flex cursor-pointer flex-col gap-1 rounded-xl border border-dashed border-line-2 p-3 text-sm">
        <span className="font-semibold">Match from a photo of this wall</span>
        <span className="text-xs text-ink-4">Stand facing the wall and take one photo. We place the doors and windows; you adjust.</span>
        <input type="file" accept="image/*" capture="environment" className="text-xs" onChange={(e) => e.target.files?.[0] && scan(e.target.files[0])} />
        {scanning && <span className="text-xs text-brand">{scanning}</span>}
      </label>
    </div>
  );
}

function DesignRoomModal({ plan, roomId, projectId, initialStyle, onClose, onDone }: { plan: HomePlan; roomId: string; projectId: string; initialStyle?: string; onClose: () => void; onDone: (id: string) => void }) {
  const toast = useToast();
  const room = plan.rooms.find((r) => r.id === roomId) || plan.rooms[0];
  const walls = useMemo(() => (room ? roomWalls(plan, room) : []), [plan, room]);
  const all: { key: SurfaceKey; label: string }[] = useMemo(() => {
    if (!room) return [];
    return [
      ...walls.map((w, i) => ({ key: surfaceKey.wall(w.id), label: `${describeWall(plan, w, i)} · ${Math.round(wallLength(w) / 30.48)} ft` })),
      { key: surfaceKey.floor(room.id), label: 'Floor' },
      { key: surfaceKey.ceiling(room.id), label: 'Ceiling' },
    ];
  }, [walls, plan, room]);
  const [style, setStyle] = useState(initialStyle ?? STYLES[0].slug);
  const [budget, setBudget] = useState<'value' | 'mid' | 'premium'>('mid');
  const [whole, setWhole] = useState(true);
  const [scope, setScope] = useState<SurfaceKey[]>(all.map((a) => a.key));
  const [furnish, setFurnish] = useState(true);
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    try {
      const { design } = await api<{ design: { id: string } }>(`/api/projects/${projectId}/designs`, {
        body: { roomId, style, budget, scope: whole ? undefined : scope, furnish, name: `${room.name} – ${STYLES.find((s) => s.slug === style)?.name}` },
      });
      onDone(design.id);
    } catch (e) {
      toast((e as Error).message, 'bad');
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Design ${room.name}`} wide>
      <div className="flex flex-col gap-5">
        <div>
          <div className="mb-2 text-[13px] font-semibold">Style</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {STYLES.map((s) => (
              <button key={s.slug} onClick={() => setStyle(s.slug)} className={cx('rounded-xl border p-2 text-left', style === s.slug ? 'border-ink ring-2 ring-ink' : 'border-line')}>
                <div className="mb-1.5 flex h-6 overflow-hidden rounded-md">
                  {s.palette.map((c) => (
                    <span key={c} className="flex-1" style={{ background: c }} />
                  ))}
                </div>
                <div className="text-sm font-semibold">{s.name}</div>
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-[13px] font-semibold">Budget</div>
          <div className="flex gap-2">
            {(['value', 'mid', 'premium'] as const).map((b) => (
              <button key={b} onClick={() => setBudget(b)} className={cx('h-9 rounded-lg border px-3 text-sm font-semibold capitalize', budget === b ? 'border-ink bg-ink text-white' : 'border-line-2')}>
                {b === 'mid' ? 'Mid-range' : b}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-[13px] font-semibold">What should AI design?</div>
          <div className="flex gap-2">
            <button onClick={() => setWhole(true)} className={cx('h-9 rounded-lg border px-3 text-sm font-semibold', whole ? 'border-ink bg-ink text-white' : 'border-line-2')}>
              Whole room
            </button>
            <button onClick={() => setWhole(false)} className={cx('h-9 rounded-lg border px-3 text-sm font-semibold', !whole ? 'border-ink bg-ink text-white' : 'border-line-2')}>
              Only some surfaces
            </button>
          </div>
          {!whole && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {all.map((a) => (
                <label key={a.key} className="flex items-center gap-2 rounded-lg border border-line p-2 text-sm">
                  <input type="checkbox" checked={scope.includes(a.key)} onChange={(e) => setScope(e.target.checked ? [...scope, a.key] : scope.filter((k) => k !== a.key))} />
                  {a.label}
                </label>
              ))}
            </div>
          )}
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={furnish} onChange={(e) => setFurnish(e.target.checked)} /> Add furniture and decor that fit the room
          </label>
        </div>
        <Button size="lg" onClick={go} loading={busy} disabled={!whole && !scope.length}>
          Design it
        </Button>
      </div>
    </Modal>
  );
}
