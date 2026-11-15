'use client';

/**
 * 2D floor-plan editor (SVG). Draw rooms as polygons or rectangles (walls are created
 * and shared automatically), add doors and windows on walls, edit sizes numerically,
 * trace over an uploaded plan image.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addRoomFromPolygon,
  boundingBox,
  cm2ToSqft,
  dist,
  formatFtIn,
  newId,
  pointAlongWall,
  polygonArea,
  polygonCentroid,
  projectOnWall,
  ROOM_TYPES,
  roomWalls,
  snap,
  snapOrtho,
  wallAngle,
  wallLength,
  type HomePlan,
  type Opening,
  type Room,
  type Vec2,
  type Wall,
} from '@gs/room-model';
import { Button, cx, Field, Input, Select } from '@/components/ui';

export type PlanTool = 'select' | 'room' | 'rect' | 'door' | 'window' | 'pan';
export type PlanSel = { type: 'room'; id: string } | { type: 'wall'; id: string } | { type: 'opening'; wallId: string; id: string } | null;

interface Props {
  plan: HomePlan;
  onChange: (p: HomePlan) => void;
  selection: PlanSel;
  onSelect: (s: PlanSel) => void;
  backgroundUrl?: string | null;
  highlightRoomId?: string | null;
}

const GRID = 5;

export function PlanEditor({ plan, onChange, selection, onSelect, backgroundUrl, highlightRoomId }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const [tool, setTool] = useState<PlanTool>('select');
  const [draft, setDraft] = useState<Vec2[]>([]);
  const [cursor, setCursor] = useState<Vec2 | null>(null);
  const [rectStart, setRectStart] = useState<Vec2 | null>(null);
  const [bgScale, setBgScale] = useState(1);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    if (!backgroundUrl) return;
    const im = new Image();
    im.onload = () => setNat({ w: im.naturalWidth, h: im.naturalHeight });
    im.src = backgroundUrl;
  }, [backgroundUrl]);
  // image pixels -> cm using the scale found by plan detection (or 1 px = 1 cm)
  const bgWidthCm = nat ? (nat.w / (plan.source?.pxPerCm || 1)) * bgScale : 0;
  const [bgOpacity, setBgOpacity] = useState(0.35);
  const [pending, setPending] = useState<Vec2[] | null>(null);
  const [newRoom, setNewRoom] = useState({ name: 'Room', type: 'living' });

  const bb = useMemo(() => {
    const pts = (plan.walls ?? []).flatMap((w) => [w.a, w.b]);
    if (!pts.length) return { minX: -100, minY: -100, maxX: 900, maxY: 700 };
    const b = boundingBox(pts);
    return { minX: b.minX - 150, minY: b.minY - 150, maxX: b.maxX + 150, maxY: b.maxY + 150 };
  }, [plan.walls]);
  const [view, setView] = useState({ x: bb.minX, y: bb.minY, w: bb.maxX - bb.minX, h: bb.maxY - bb.minY });
  useEffect(() => {
    setView({ x: bb.minX, y: bb.minY, w: bb.maxX - bb.minX, h: bb.maxY - bb.minY });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [(plan.rooms ?? []).length === 0]);
  const panRef = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  const toPlan = useCallback(
    (e: { clientX: number; clientY: number }): Vec2 => {
      if (!svg.current) return { x: 0, y: 0 };
      const r = svg.current.getBoundingClientRect();
      if (!r.width || !r.height) return { x: 0, y: 0 };
      const sx = view.w / r.width;
      const sy = view.h / r.height;
      const s = Math.max(sx, sy);
      const ox = (r.width * s - view.w) / 2;
      const oy = (r.height * s - view.h) / 2;
      return { x: view.x + (e.clientX - r.left) * s - ox, y: view.y + (e.clientY - r.top) * s - oy };
    },
    [view],
  );

  const snapPt = useCallback(
    (p: Vec2, from?: Vec2) => {
      // snap to existing corners first
      for (const w of (plan.walls ?? [])) for (const c of [w.a, w.b]) if (dist(c, p) < 15) return { ...c };
      const g = { x: snap(p.x, GRID), y: snap(p.y, GRID) };
      return from ? snapOrtho(from, g) : g;
    },
    [plan.walls],
  );

  const nearestWall = useCallback(
    (p: Vec2) => {
      let best: { wall: Wall; offset: number; d: number } | null = null;
      for (const w of (plan.walls ?? [])) {
        const pr = projectOnWall(p, w);
        if (pr.distance < 40 && (!best || pr.distance < best.d)) best = { wall: w, offset: pr.offset, d: pr.distance };
      }
      return best;
    },
    [plan.walls],
  );

  function finishPolygon(poly: Vec2[]) {
    if (poly.length < 3 || polygonArea(poly) < 10000) {
      setDraft([]);
      return;
    }
    setPending(poly);
    setNewRoom({ name: `Room ${plan.rooms.length + 1}`, type: plan.rooms.length ? 'bedroom' : 'living' });
  }

  function confirmRoom() {
    if (!pending) return;
    const next = addRoomFromPolygon(plan, pending, { name: newRoom.name, type: newRoom.type as Room['type'], ceilingHeight: 300 });
    onChange({ ...next, source: plan.source ?? { kind: 'drawn' } });
    onSelect({ type: 'room', id: next.rooms[next.rooms.length - 1].id });
    setPending(null);
    setDraft([]);
    setTool('select');
  }

  function addOpening(kind: 'door' | 'window', p: Vec2) {
    const hit = nearestWall(p);
    if (!hit) return;
    const w = hit.wall;
    const len = wallLength(w);
    const width = kind === 'door' ? 90 : 150;
    const offset = Math.max(0, Math.min(len - width, Math.round(hit.offset - width / 2)));
    const o: Opening = { id: newId('o'), kind, offset, width, height: kind === 'door' ? 210 : 135, sill: kind === 'door' ? 0 : 90, swing: kind === 'door' ? 'left' : undefined };
    const clash = (w.openings ?? []).some((x) => offset < x.offset + x.width && x.offset < offset + width);
    if (clash) return;
    onChange({ ...plan, walls: plan.walls.map((x) => (x.id === w.id ? { ...x, openings: [...(x.openings ?? []), o] } : x)) });
    onSelect({ type: 'opening', wallId: w.id, id: o.id });
  }

  const onPointerDown = (e: React.PointerEvent) => {
    const p = toPlan(e);
    if (tool === 'pan' || (tool === 'select' && (e.target as Element).getAttribute('data-bg') === '1') || e.button === 1) {
      panRef.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
      try {
        (e.target as Element).setPointerCapture?.(e.pointerId);
      } catch {}
      if (tool === 'select') onSelect(null);
      return;
    }
    if (tool === 'room') {
      const s = snapPt(p, draft[draft.length - 1]);
      if (draft.length >= 3 && dist(s, draft[0]) < 20) return finishPolygon(draft);
      setDraft([...draft, s]);
    } else if (tool === 'rect') {
      setRectStart(snapPt(p));
    } else if (tool === 'door' || tool === 'window') {
      addOpening(tool, p);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const pan = panRef.current;
    if (pan) {
      if (!svg.current) return;
      const r = svg.current.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const s = Math.max(view.w / r.width, view.h / r.height);
      const nextX = pan.vx - (e.clientX - pan.x) * s;
      const nextY = pan.vy - (e.clientY - pan.y) * s;
      setView((v) => ({ ...v, x: nextX, y: nextY }));
      return;
    }
    const p = toPlan(e);
    setCursor(tool === 'room' ? snapPt(p, draft[draft.length - 1]) : tool === 'rect' ? snapPt(p) : p);
  };

  const onPointerUp = () => {
    panRef.current = null;
    if (tool === 'rect' && rectStart && cursor) {
      const a = rectStart;
      const b = cursor;
      if (Math.abs(b.x - a.x) >= 100 && Math.abs(b.y - a.y) >= 100) {
        const x0 = Math.min(a.x, b.x);
        const y0 = Math.min(a.y, b.y);
        const x1 = Math.max(a.x, b.x);
        const y1 = Math.max(a.y, b.y);
        finishPolygon([
          { x: x0, y: y0 },
          { x: x1, y: y0 },
          { x: x1, y: y1 },
          { x: x0, y: y1 },
        ]);
      }
      setRectStart(null);
    }
  };

  const onWheel = (e: React.WheelEvent) => {
    const p = toPlan(e);
    const k = e.deltaY > 0 ? 1.12 : 1 / 1.12;
    setView((v) => {
      const w = Math.min(6000, Math.max(200, v.w * k));
      const h = (v.h / v.w) * w;
      return { x: p.x - ((p.x - v.x) / v.w) * w, y: p.y - ((p.y - v.y) / v.h) * h, w, h };
    });
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'Escape') {
        setDraft([]);
        setRectStart(null);
        setPending(null);
        setTool('select');
      }
      if (e.key === 'Enter' && tool === 'room' && draft.length >= 3) finishPolygon(draft);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  const stroke = view.w / 400;
  const font = view.w / 70;

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-1 border-b border-line bg-white p-2" role="toolbar" aria-label="Plan tools">
        {(
          [
            ['select', 'Select'],
            ['rect', 'Rectangle room'],
            ['room', 'Draw room'],
            ['door', '+ Door'],
            ['window', '+ Window'],
            ['pan', 'Pan'],
          ] as [PlanTool, string][]
        ).map(([t, l]) => (
          <button key={t} onClick={() => { setTool(t); setDraft([]); }} aria-pressed={tool === t} className={cx('h-8 rounded-lg px-3 text-[13px] font-semibold', tool === t ? 'bg-ink text-white' : 'text-ink-2 hover:bg-canvas')}>
            {l}
          </button>
        ))}
        <span className="ml-auto hidden text-xs text-ink-4 md:block">
          {tool === 'room' ? 'Click corners. Click the first corner or press Enter to close. Esc cancels.' : tool === 'rect' ? 'Drag to draw a room.' : tool === 'door' || tool === 'window' ? 'Click on a wall.' : 'Click a room or wall. Drag empty space to pan, scroll to zoom.'}
        </span>
      </div>
      <div className="relative flex-1 overflow-hidden bg-[#FAFAF9]">
        <svg
          ref={svg}
          className={cx('h-full w-full touch-none select-none', tool === 'pan' ? 'cursor-grab' : tool === 'select' ? 'cursor-default' : 'cursor-crosshair')}
          viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
          preserveAspectRatio="xMidYMid meet"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          onDoubleClick={() => tool === 'room' && draft.length >= 3 && finishPolygon(draft)}
        >
          <defs>
            <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
              <path d="M50 0H0V50" fill="none" stroke="#E4E7EC" strokeWidth={stroke * 0.6} />
            </pattern>
          </defs>
          <rect data-bg="1" x={view.x - view.w} y={view.y - view.h} width={view.w * 3} height={view.h * 3} fill="url(#grid)" />
          {backgroundUrl && (
            // eslint-disable-next-line jsx-a11y/alt-text
            nat && <image href={backgroundUrl} x={0} y={0} width={bgWidthCm} height={(bgWidthCm * nat.h) / nat.w} opacity={bgOpacity} preserveAspectRatio="none" pointerEvents="none" />
          )}
          {(plan.rooms ?? []).map((r) => {
            if (!r || !Array.isArray(r.polygon) || !r.polygon.length) return null;
            const c = polygonCentroid(r.polygon);
            const sel = selection?.type === 'room' && selection.id === r.id;
            return (
              <g key={r.id} onPointerDown={(e) => tool === 'select' && (e.stopPropagation(), onSelect({ type: 'room', id: r.id }))} className={tool === 'select' ? 'cursor-pointer' : ''}>
                <polygon points={r.polygon.map((p) => `${p.x},${p.y}`).join(' ')} fill={sel ? '#FBEDE6' : highlightRoomId === r.id ? '#FDF6F2' : '#FFFFFF'} stroke="none" />
                <text x={c.x} y={c.y - font * 0.2} textAnchor="middle" fontSize={font} fontWeight={700} fill="#101828" pointerEvents="none">
                  {r.name}
                </text>
                <text x={c.x} y={c.y + font * 1.1} textAnchor="middle" fontSize={font * 0.8} fill="#667085" pointerEvents="none">
                  {Math.round(cm2ToSqft(polygonArea(r.polygon)))} sq ft
                </text>
              </g>
            );
          })}
          {(plan.walls ?? []).map((w) => {
            const sel = selection?.type === 'wall' && selection.id === w.id;
            const ang = (wallAngle(w) * 180) / Math.PI;
            const len = wallLength(w);
            const mid = pointAlongWall(w, len / 2);
            return (
              <g key={w.id}>
                <line
                  x1={w.a.x}
                  y1={w.a.y}
                  x2={w.b.x}
                  y2={w.b.y}
                  stroke={sel ? '#B93D12' : '#344054'}
                  strokeWidth={w.thickness}
                  strokeLinecap="square"
                  onPointerDown={(e) => {
                    if (tool !== 'select') return;
                    e.stopPropagation();
                    onSelect({ type: 'wall', id: w.id });
                  }}
                  className={tool === 'select' ? 'cursor-pointer' : ''}
                />
                {(w.openings ?? []).map((o) => {
                  const p0 = pointAlongWall(w, o.offset);
                  const p1 = pointAlongWall(w, o.offset + o.width);
                  const osel = selection?.type === 'opening' && selection.id === o.id;
                  return (
                    <g
                      key={o.id}
                      onPointerDown={(e) => {
                        if (tool !== 'select') return;
                        e.stopPropagation();
                        onSelect({ type: 'opening', wallId: w.id, id: o.id });
                      }}
                      className="cursor-pointer"
                    >
                      <line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke="#FFFFFF" strokeWidth={w.thickness + 1} />
                      {o.kind === 'window' && (
                        <g transform={`translate(${p0.x} ${p0.y}) rotate(${ang})`}>
                          <rect x={0} y={-w.thickness / 2} width={o.width} height={w.thickness} fill="#E8F1FB" stroke={osel ? '#B93D12' : '#2E90FA'} strokeWidth={stroke} />
                          <line x1={0} y1={0} x2={o.width} y2={0} stroke={osel ? '#B93D12' : '#2E90FA'} strokeWidth={stroke} />
                        </g>
                      )}
                      {o.kind === 'door' && (
                        <g transform={`translate(${p0.x} ${p0.y}) rotate(${ang})`}>
                          <path d={`M0 0 L0 ${o.swing === 'right' ? -o.width : o.width} A${o.width} ${o.width} 0 0 ${o.swing === 'right' ? 1 : 0} ${o.width} 0`} fill="none" stroke={osel ? '#B93D12' : '#98A2B3'} strokeWidth={stroke} strokeDasharray={`${stroke * 3} ${stroke * 2}`} />
                          <line x1={0} y1={0} x2={0} y2={o.swing === 'right' ? -o.width : o.width} stroke={osel ? '#B93D12' : '#475467'} strokeWidth={stroke * 2} />
                        </g>
                      )}
                      {o.kind === 'opening' && (
                        <g transform={`translate(${p0.x} ${p0.y}) rotate(${ang})`}>
                          <line x1={0} y1={-w.thickness / 2} x2={0} y2={w.thickness / 2} stroke="#98A2B3" strokeWidth={stroke} />
                          <line x1={o.width} y1={-w.thickness / 2} x2={o.width} y2={w.thickness / 2} stroke="#98A2B3" strokeWidth={stroke} />
                        </g>
                      )}
                    </g>
                  );
                })}
                {(sel || len > 150) && (
                  <text x={mid.x} y={mid.y} dy={-w.thickness} textAnchor="middle" fontSize={font * 0.7} fill={sel ? '#B93D12' : '#667085'} transform={`rotate(${Math.abs(ang) > 90 ? ang + 180 : ang} ${mid.x} ${mid.y})`} pointerEvents="none">
                    {formatFtIn(len)}
                  </text>
                )}
              </g>
            );
          })}
          {draft.length > 0 && (
            <polyline points={[...draft, ...(cursor ? [cursor] : [])].map((p) => `${p.x},${p.y}`).join(' ')} fill="rgba(185,61,18,0.08)" stroke="#B93D12" strokeWidth={stroke * 2} strokeDasharray={`${stroke * 4} ${stroke * 3}`} />
          )}
          {draft.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={stroke * 4} fill={i === 0 ? '#B93D12' : '#FFFFFF'} stroke="#B93D12" strokeWidth={stroke} />
          ))}
          {draft.length > 0 && cursor && (
            <text x={cursor.x + 10} y={cursor.y - 10} fontSize={font * 0.8} fill="#B93D12">
              {formatFtIn(dist(draft[draft.length - 1], cursor))}
            </text>
          )}
          {rectStart && cursor && (
            <g>
              <rect x={Math.min(rectStart.x, cursor.x)} y={Math.min(rectStart.y, cursor.y)} width={Math.abs(cursor.x - rectStart.x)} height={Math.abs(cursor.y - rectStart.y)} fill="rgba(185,61,18,0.08)" stroke="#B93D12" strokeWidth={stroke * 2} />
              <text x={cursor.x + 10} y={cursor.y + 20} fontSize={font * 0.8} fill="#B93D12">
                {formatFtIn(Math.abs(cursor.x - rectStart.x))} × {formatFtIn(Math.abs(cursor.y - rectStart.y))}
              </text>
            </g>
          )}
          {pending && <polygon points={pending.map((p) => `${p.x},${p.y}`).join(' ')} fill="rgba(185,61,18,0.12)" stroke="#B93D12" strokeWidth={stroke * 2} />}
        </svg>
        <div className="absolute bottom-3 left-3 flex gap-1 rounded-xl bg-white p-1 shadow">
          <button className="h-8 w-8 rounded-lg text-lg hover:bg-canvas" aria-label="Zoom in" onClick={() => setView((v) => ({ x: v.x + v.w * 0.1, y: v.y + v.h * 0.1, w: v.w * 0.8, h: v.h * 0.8 }))}>
            +
          </button>
          <button className="h-8 w-8 rounded-lg text-lg hover:bg-canvas" aria-label="Zoom out" onClick={() => setView((v) => ({ x: v.x - v.w * 0.125, y: v.y - v.h * 0.125, w: v.w * 1.25, h: v.h * 1.25 }))}>
            −
          </button>
          <button className="h-8 rounded-lg px-2 text-xs font-semibold hover:bg-canvas" onClick={() => setView({ x: bb.minX, y: bb.minY, w: bb.maxX - bb.minX, h: bb.maxY - bb.minY })}>
            Fit
          </button>
        </div>
        {backgroundUrl && (
          <div className="absolute bottom-3 right-3 flex flex-col gap-1 rounded-xl bg-white p-3 text-xs shadow">
            <label className="flex items-center gap-2">
              Plan image scale
              <input type="range" min={0.2} max={4} step={0.05} value={bgScale} onChange={(e) => setBgScale(Number(e.target.value))} />
            </label>
            <label className="flex items-center gap-2">
              Opacity
              <input type="range" min={0} max={1} step={0.05} value={bgOpacity} onChange={(e) => setBgOpacity(Number(e.target.value))} />
            </label>
          </div>
        )}
        {pending && (
          <div className="absolute left-1/2 top-4 w-[min(92%,360px)] -translate-x-1/2 rounded-2xl bg-white p-4 shadow-xl">
            <div className="mb-3 font-display font-bold">Name this room</div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Name">
                <Input value={newRoom.name} onChange={(e) => setNewRoom({ ...newRoom, name: e.target.value })} autoFocus />
              </Field>
              <Field label="Type">
                <Select value={newRoom.type} onChange={(e) => setNewRoom({ ...newRoom, type: e.target.value, name: ROOM_TYPES.find((t) => t.value === e.target.value)?.label ?? newRoom.name })}>
                  {ROOM_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={confirmRoom}>
                Add room
              </Button>
              <Button size="sm" variant="secondary" onClick={() => { setPending(null); setDraft([]); }}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Remove a room and any walls no other room uses. */
export function deleteRoom(plan: HomePlan, roomId: string): HomePlan {
  const room = plan.rooms.find((r) => r.id === roomId);
  if (!room) return plan;
  const rest = plan.rooms.filter((r) => r.id !== roomId);
  const mine = new Set(roomWalls(plan, room).map((w) => w.id));
  const used = new Set(rest.flatMap((r) => roomWalls(plan, r).map((w) => w.id)));
  return { ...plan, rooms: rest, walls: plan.walls.filter((w) => !mine.has(w.id) || used.has(w.id)) };
}
