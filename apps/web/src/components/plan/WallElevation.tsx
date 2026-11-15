'use client';

/**
 * Elevation of one wall: drag doors and windows to where they really are, add beams /
 * switchboards / AC, and drag the hatched area to choose how much of the wall a finish
 * covers (e.g. louvers only behind the TV).
 */
import { useRef, useState } from 'react';
import { formatFtIn, newId, wallLength, type Coverage, type Opening, type Wall, type WallFeatureKind } from '@gs/room-model';
import { cx } from '@/components/ui';

type Drag = { kind: 'opening' | 'feature'; id: string; dx: number; dy: number } | { kind: 'cov'; mode: 'move' | 'l' | 'r' | 't'; start: { x: number; y: number }; c0: Coverage } | null;

export function WallElevation({ wall, height, coverage, onWallChange, onCoverageChange, editable = true }: { wall: Wall; height: number; coverage?: Coverage | null; onWallChange?: (w: Wall) => void; onCoverageChange?: (c: Coverage | undefined) => void; editable?: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<Drag>(null);
  const [sel, setSel] = useState<string | null>(null);
  const len = wallLength(wall);
  const pad = 30;
  const W = len + pad * 2;
  const H = height + pad * 2;
  const y = (up: number) => pad + height - up; // svg y from height above floor

  const toWall = (e: React.PointerEvent) => {
    if (!svg.current) return { x: 0, up: 0 };
    const pt = svg.current.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.current.getScreenCTM();
    if (!ctm) return { x: 0, up: 0 };
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x - pad, up: pad + height - p.y };
  };

  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const r5 = (v: number) => Math.round(v / 5) * 5;

  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const p = toWall(e);
    if (drag.kind === 'opening') {
      const o = (wall.openings ?? []).find((x) => x.id === drag.id);
      if (!o) return;
      const offset = r5(clamp(p.x - drag.dx, 0, len - o.width));
      const sill = o.kind === 'door' ? 0 : r5(clamp(p.up - drag.dy, 0, height - o.height));
      onWallChange?.({ ...wall, openings: (wall.openings ?? []).map((x) => (x.id === o.id ? { ...x, offset, sill } : x)) });
    } else if (drag.kind === 'feature') {
      const f = (wall.features ?? []).find((x) => x.id === drag.id);
      if (!f) return;
      onWallChange?.({ ...wall, features: (wall.features ?? []).map((x) => (x.id === f.id ? { ...x, offset: r5(clamp(p.x - drag.dx, 0, len - f.width)), elevation: r5(clamp(p.up - drag.dy, 0, height - f.height)) } : x)) });
    } else if (drag.kind === 'cov') {
      const c = { ...drag.c0 };
      const dx = p.x - drag.start.x;
      const dy = p.up - drag.start.y;
      if (drag.mode === 'move') c.offset = r5(clamp(c.offset + dx, 0, len - c.width));
      if (drag.mode === 'l') {
        const right = c.offset + c.width;
        c.offset = r5(clamp(c.offset + dx, 0, right - 30));
        c.width = right - c.offset;
      }
      if (drag.mode === 'r') c.width = r5(clamp(c.width + dx, 30, len - c.offset));
      if (drag.mode === 't') c.height = r5(clamp(c.height + dy, 30, height - c.elevation));
      onCoverageChange?.(c);
    }
  };

  const start = (d: Drag) => (e: React.PointerEvent) => {
    if (!editable) return;
    e.stopPropagation();
    try {
      (e.target as Element).setPointerCapture?.(e.pointerId);
    } catch {}
    setDrag(d);
  };

  const selected = (wall.openings ?? []).find((o) => o.id === sel);
  const selectedF = (wall.features ?? []).find((f) => f.id === sel);
  const font = Math.max(10, len / 40);

  function addOpening(kind: Opening['kind']) {
    const width = kind === 'door' ? 90 : 120;
    const o: Opening = { id: newId('o'), kind, offset: Math.max(0, Math.round(len / 2 - width / 2)), width, height: kind === 'door' ? 210 : 120, sill: kind === 'door' ? 0 : 90 };
    onWallChange?.({ ...wall, openings: [...(wall.openings ?? []), o] });
    setSel(o.id);
  }
  function addFeature(kind: WallFeatureKind) {
    const presets: Record<WallFeatureKind, [number, number, number]> = { beam: [len, 45, height - 45], column: [45, height, 0], switchboard: [20, 12, 110], socket: [10, 8, 30], ac: [100, 30, height - 50], pipe: [10, height, 0] };
    const [w, h, el] = presets[kind];
    const f = { id: newId('f'), kind, offset: kind === 'beam' ? 0 : Math.round(len / 2 - w / 2), width: w, height: h, elevation: el };
    onWallChange?.({ ...wall, features: [...(wall.features ?? []), f] });
    setSel(f.id);
  }

  return (
    <div className="flex flex-col gap-2">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="w-full touch-none select-none rounded-xl border border-line bg-white" onPointerMove={onMove} onPointerUp={() => setDrag(null)} onPointerDown={() => setSel(null)}>
        <defs>
          <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="5" height="10" fill="rgba(185,61,18,0.22)" />
          </pattern>
        </defs>
        <rect x={pad} y={pad} width={len} height={height} fill="#F4F1EC" stroke="#344054" strokeWidth={2} />
        <line x1={pad - 10} y1={pad + height} x2={pad + len + 10} y2={pad + height} stroke="#101828" strokeWidth={3} />
        {coverage && (
          <g>
            <rect x={pad + coverage.offset} y={y(coverage.elevation + coverage.height)} width={coverage.width} height={coverage.height} fill="url(#hatch)" stroke="#B93D12" strokeWidth={2} className={editable ? 'cursor-move' : ''} onPointerDown={(e) => { const p = toWall(e); start({ kind: 'cov', mode: 'move', start: { x: p.x, y: p.up }, c0: coverage })(e); }} />
            {editable &&
              (['l', 'r', 't'] as const).map((m) => {
                const cx0 = m === 'l' ? coverage.offset : m === 'r' ? coverage.offset + coverage.width : coverage.offset + coverage.width / 2;
                const cy0 = m === 't' ? coverage.elevation + coverage.height : coverage.elevation + coverage.height / 2;
                return (
                  <rect
                    key={m}
                    x={pad + cx0 - 7}
                    y={y(cy0) - 7}
                    width={14}
                    height={14}
                    rx={3}
                    fill="#B93D12"
                    className={m === 't' ? 'cursor-ns-resize' : 'cursor-ew-resize'}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      try {
                        (e.target as Element).setPointerCapture?.(e.pointerId);
                      } catch {}
                      const p = toWall(e);
                      setDrag({ kind: 'cov', mode: m, start: { x: p.x, y: p.up }, c0: coverage });
                    }}
                  />
                );
              })}
            <text x={pad + coverage.offset + coverage.width / 2} y={y(coverage.elevation + coverage.height) - 6} textAnchor="middle" fontSize={font} fill="#B93D12" fontWeight={700}>
              finish {formatFtIn(coverage.width)} × {formatFtIn(coverage.height)}
            </text>
          </g>
        )}
        {(wall.features ?? []).map((f) => (
          <g key={f.id} onPointerDown={(e) => { setSel(f.id); const p = toWall(e); start({ kind: 'feature', id: f.id, dx: p.x - f.offset, dy: p.up - f.elevation })(e); }} className={editable ? 'cursor-move' : ''}>
            <rect x={pad + f.offset} y={y(f.elevation + f.height)} width={f.width} height={f.height} fill={f.kind === 'beam' || f.kind === 'column' ? '#D0D5DD' : f.kind === 'ac' ? '#FFFFFF' : '#F2F4F7'} stroke={sel === f.id ? '#B93D12' : '#667085'} strokeWidth={sel === f.id ? 3 : 1.5} strokeDasharray={f.kind === 'beam' || f.kind === 'column' ? '6 4' : undefined} />
            <text x={pad + f.offset + f.width / 2} y={y(f.elevation + f.height / 2) + font / 3} textAnchor="middle" fontSize={font * 0.8} fill="#475467" pointerEvents="none">
              {f.kind}
            </text>
          </g>
        ))}
        {(wall.openings ?? []).map((o) => (
          <g key={o.id} onPointerDown={(e) => { setSel(o.id); const p = toWall(e); start({ kind: 'opening', id: o.id, dx: p.x - o.offset, dy: p.up - o.sill })(e); }} className={editable ? 'cursor-move' : ''}>
            <rect x={pad + o.offset} y={y(o.sill + o.height)} width={o.width} height={o.height} fill={o.kind === 'window' ? '#E8F1FB' : o.kind === 'door' ? '#E9DDD0' : '#FFFFFF'} stroke={sel === o.id ? '#B93D12' : '#344054'} strokeWidth={sel === o.id ? 3 : 2} />
            {o.kind === 'window' && <line x1={pad + o.offset + o.width / 2} y1={y(o.sill + o.height)} x2={pad + o.offset + o.width / 2} y2={y(o.sill)} stroke="#344054" strokeWidth={1.5} />}
            <text x={pad + o.offset + o.width / 2} y={y(o.sill + o.height / 2)} textAnchor="middle" fontSize={font * 0.8} fill="#344054" pointerEvents="none">
              {o.kind} {o.width}×{o.height}
            </text>
          </g>
        ))}
        <text x={pad + len / 2} y={H - 6} textAnchor="middle" fontSize={font} fill="#475467">
          {formatFtIn(len)} ({Math.round(len)} cm)
        </text>
        <text x={8} y={pad + height / 2} fontSize={font} fill="#475467" transform={`rotate(-90 8 ${pad + height / 2})`} textAnchor="middle" dominantBaseline="hanging">
          {formatFtIn(height)}
        </text>
      </svg>
      {editable && (
        <div className="flex flex-wrap gap-1.5 text-xs">
          {(['door', 'window', 'opening'] as const).map((k) => (
            <button key={k} className="rounded-lg border border-line-2 px-2 py-1 font-semibold" onClick={() => addOpening(k)}>
              + {k}
            </button>
          ))}
          {(['beam', 'column', 'switchboard', 'ac'] as const).map((k) => (
            <button key={k} className="rounded-lg border border-line-2 px-2 py-1 font-semibold text-ink-3" onClick={() => addFeature(k)}>
              + {k}
            </button>
          ))}
          {onCoverageChange && (
            <button className={cx('rounded-lg border px-2 py-1 font-semibold', coverage ? 'border-brand text-brand' : 'border-line-2')} onClick={() => onCoverageChange(coverage ? undefined : { offset: Math.round(len * 0.2), width: Math.round(len * 0.6), elevation: 0, height })}>
              {coverage ? 'Finish whole wall' : 'Finish part of wall'}
            </button>
          )}
        </div>
      )}
      {editable && (selected || selectedF) && (
        <div className="grid grid-cols-4 gap-2 rounded-xl bg-canvas p-2 text-xs">
          {selected && (
            <>
              {(['offset', 'width', 'height', 'sill'] as const).map((k) => (
                <label key={k} className="flex flex-col gap-0.5">
                  <span className="text-ink-4">{k === 'offset' ? 'From left' : k} (cm)</span>
                  <input type="number" className="h-8 rounded-md border border-line-2 px-2" value={selected[k]} onChange={(e) => onWallChange?.({ ...wall, openings: wall.openings.map((o) => (o.id === selected.id ? { ...o, [k]: Math.max(0, Number(e.target.value)) } : o)) })} />
                </label>
              ))}
              <button className="col-span-4 text-left font-semibold text-bad" onClick={() => onWallChange?.({ ...wall, openings: wall.openings.filter((o) => o.id !== selected.id) })}>
                Remove {selected.kind}
              </button>
            </>
          )}
          {selectedF && (
            <>
              {(['offset', 'width', 'height', 'elevation'] as const).map((k) => (
                <label key={k} className="flex flex-col gap-0.5">
                  <span className="text-ink-4">{k} (cm)</span>
                  <input type="number" className="h-8 rounded-md border border-line-2 px-2" value={selectedF[k]} onChange={(e) => onWallChange?.({ ...wall, features: wall.features.map((f) => (f.id === selectedF.id ? { ...f, [k]: Math.max(0, Number(e.target.value)) } : f)) })} />
                </label>
              ))}
              <button className="col-span-4 text-left font-semibold text-bad" onClick={() => onWallChange?.({ ...wall, features: wall.features.filter((f) => f.id !== selectedF.id) })}>
                Remove {selectedF.kind}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
