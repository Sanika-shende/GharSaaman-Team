'use client';

/**
 * 3D room built from the shared room model: walls with real openings, finishes per
 * surface (paint, louvers, panels, wallpaper, stone, tiles, wood, false ceilings with
 * cove light), furniture from the catalogue, lighting presets and a dollhouse cutaway
 * that hides walls between the camera and the room.
 */
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  boundingBox,
  pointAlongWall,
  pointInPolygon,
  polygonCentroid,
  roomWalls,
  surfaceKey,
  wallAngle,
  wallLength,
  wallPieces,
  type FinishSpec,
  type HomePlan,
  type LightingPreset,
  type PlacedItem,
  type Room,
  type RoomDesign,
  type SurfaceKey,
  type Vec2,
  type Wall,
} from '@gs/room-model';
import { ProductModel, type ModelProduct } from './ProductModel';
import { finishMaterial, shade, woodTexture } from './textures';

export interface SceneProduct extends ModelProduct {
  title: string;
  kind: string;
  finishType?: string | null;
  coverage?: { panelWidthCm?: number } | null;
  wallMounted?: boolean;
  variants?: { name: string; hex: string }[];
}

export type Selection = { type: 'item'; id: string } | { type: 'surface'; key: SurfaceKey } | null;
export type ViewMode = 'orbit' | 'top' | 'walk';

export interface RoomSceneProps {
  plan: HomePlan;
  room: Room;
  scene: RoomDesign;
  products: Map<string, SceneProduct>;
  selection: Selection;
  onSelect?: (s: Selection) => void;
  onMoveItem?: (id: string, pos: Vec2, done: boolean) => void;
  view: ViewMode;
  focus?: SurfaceKey | null;
  readOnly?: boolean;
  issues?: Record<string, unknown[]>;
  /** Surfaces to tint (e.g. the user's chosen scope before AI runs). */
  marked?: SurfaceKey[];
}

const S = 0.01; // cm → m

interface WallFrame {
  wall: Wall;
  key: SurfaceKey;
  a: THREE.Vector3;
  u: THREE.Vector3;
  n: THREE.Vector3;
  len: number;
  height: number;
  rotY: number;
}

function frames(plan: HomePlan, room: Room): WallFrame[] {
  return roomWalls(plan, room).map((w) => {
    const ang = wallAngle(w);
    const u = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang));
    let n = new THREE.Vector3(-u.z, 0, u.x);
    const len = wallLength(w);
    const mid = pointAlongWall(w, len / 2);
    if (!pointInPolygon({ x: mid.x + n.x * 20, y: mid.y + n.z * 20 }, room.polygon, 0)) n = n.multiplyScalar(-1);
    return { wall: w, key: surfaceKey.wall(w.id), a: new THREE.Vector3(w.a.x * S, 0, w.a.y * S), u, n, len, height: Math.min(w.height, room.ceilingHeight), rotY: -ang };
  });
}

/** Position on the wall's inner face: `along` cm from a, `up` cm above floor, `out` m into the room. */
const onWall = (f: WallFrame, along: number, up: number, out = 0) => f.a.clone().addScaledVector(f.u, along * S).addScaledVector(f.n, out).setY(up * S);

type Rect = { x0: number; x1: number; y0: number; y1: number };

function finishRects(f: WallFrame, spec: FinishSpec): Rect[] {
  const pieces = wallPieces(f.wall, f.height);
  const c = spec.coverage;
  if (!c) return pieces;
  const r = { x0: c.offset, x1: c.offset + c.width, y0: c.elevation, y1: Math.min(f.height, c.elevation + c.height) };
  return pieces
    .map((p) => ({ x0: Math.max(p.x0, r.x0), x1: Math.min(p.x1, r.x1), y0: Math.max(p.y0, r.y0), y1: Math.min(p.y1, r.y1) }))
    .filter((p) => p.x1 - p.x0 > 0.5 && p.y1 - p.y0 > 0.5);
}

function SurfaceClick({ k, onSelect, children }: { k: SurfaceKey; onSelect?: (s: Selection) => void; children: React.ReactNode }) {
  return (
    <group
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!onSelect || e.delta > 4) return;
        e.stopPropagation();
        onSelect({ type: 'surface', key: k });
      }}
    >
      {children}
    </group>
  );
}

function Louvers({ f, rect, color, ribCm = 4 }: { f: WallFrame; rect: Rect; color: string; ribCm?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = Math.max(1, Math.floor((rect.x1 - rect.x0) / ribCm));
  const h = (rect.y1 - rect.y0) * S;
  const map = useMemo(() => {
    const t = woodTexture(color);
    t.repeat.set(0.15, h / 1.2);
    t.rotation = Math.PI / 2;
    return t;
  }, [color, h]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), f.rotY);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const along = rect.x0 + (i + 0.5) * ((rect.x1 - rect.x0) / count);
      const p = onWall(f, along, (rect.y0 + rect.y1) / 2, 0.012);
      m.compose(p, q, new THREE.Vector3(1, 1, 1));
      ref.current!.setMatrixAt(i, m);
      c.set(shade('#FFFFFF', -(((i * 37) % 7) * 0.012)));
      ref.current!.setColorAt(i, c);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [f, rect, count, color]);
  const backing = onWall(f, (rect.x0 + rect.x1) / 2, (rect.y0 + rect.y1) / 2, 0.002);
  return (
    <group>
      <mesh position={backing} rotation={[0, f.rotY, 0]} receiveShadow>
        <planeGeometry args={[(rect.x1 - rect.x0) * S, h]} />
        <meshStandardMaterial color={shade(color, -0.2)} roughness={0.9} />
      </mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow receiveShadow>
        <boxGeometry args={[(ribCm * 0.78) * S, h, 0.022]} />
        <meshStandardMaterial map={map} roughness={0.55} />
      </instancedMesh>
    </group>
  );
}

function Grooves({ f, rect, color }: { f: WallFrame; rect: Rect; color: string }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const step = 3;
  const count = Math.max(1, Math.floor((rect.x1 - rect.x0) / step));
  const h = (rect.y1 - rect.y0) * S;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), f.rotY);
    for (let i = 0; i < count; i++) {
      m.compose(onWall(f, rect.x0 + (i + 0.5) * step, (rect.y0 + rect.y1) / 2, 0.006), q, new THREE.Vector3(1, 1, 1));
      ref.current!.setMatrixAt(i, m);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [f, rect, count]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} receiveShadow>
      <boxGeometry args={[0.012, h, 0.008]} />
      <meshStandardMaterial color={shade(color, 0.04)} roughness={0.7} />
    </instancedMesh>
  );
}

function WallFinish({ f, spec, product }: { f: WallFrame; spec: FinishSpec; product?: SceneProduct }) {
  const rects = useMemo(() => finishRects(f, spec), [f, spec]);
  const color = product?.color ?? '#EEE8DF';
  const ft = product?.finishType ?? spec.finishType;
  return (
    <group>
      {rects.map((r, i) => {
        const w = (r.x1 - r.x0) * S;
        const h = (r.y1 - r.y0) * S;
        if (ft === 'louver') return <Louvers key={i} f={f} rect={r} color={color} />;
        const mat = finishMaterial(ft, product?.material ?? undefined, color, w, h);
        return (
          <group key={i}>
            <mesh position={onWall(f, (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, 0.003)} rotation={[0, f.rotY, 0]} material={mat} receiveShadow>
              <planeGeometry args={[w, h]} />
            </mesh>
            {ft === 'panel' && <Grooves f={f} rect={r} color={color} />}
          </group>
        );
      })}
    </group>
  );
}

function Openings({ f, preset }: { f: WallFrame; preset: LightingPreset }) {
  const sky = preset === 'night' ? '#1B2440' : preset === 'golden' ? '#FFD3A1' : '#E8F1FB';
  return (
    <group>
      {(f.wall.openings ?? []).map((o) => {
        const cx = o.offset + o.width / 2;
        const cy = o.sill + o.height / 2;
        const w = o.width * S;
        const h = o.height * S;
        if (o.kind === 'door') {
          return (
            <group key={o.id}>
              <mesh position={onWall(f, cx, cy, -0.03)} rotation={[0, f.rotY, 0]} castShadow>
                <boxGeometry args={[w - 0.04, h - 0.02, 0.04]} />
                <meshStandardMaterial color="#6B4A33" roughness={0.6} map={woodTexture('#6B4A33')} />
              </mesh>
              <mesh position={onWall(f, o.offset + o.width - 12, 105, 0.0)} rotation={[0, f.rotY, 0]}>
                <boxGeometry args={[0.12, 0.02, 0.04]} />
                <meshStandardMaterial color="#B08D57" metalness={0.8} roughness={0.3} />
              </mesh>
            </group>
          );
        }
        if (o.kind === 'window') {
          return (
            <group key={o.id}>
              <mesh position={onWall(f, cx, cy, -0.25)} rotation={[0, f.rotY, 0]}>
                <planeGeometry args={[w * 1.6, h * 1.6]} />
                <meshBasicMaterial color={sky} toneMapped={false} />
              </mesh>
              <mesh position={onWall(f, cx, cy, -0.05)} rotation={[0, f.rotY, 0]}>
                <planeGeometry args={[w, h]} />
                <meshPhysicalMaterial color="#ffffff" transmission={0.9} roughness={0.05} transparent opacity={0.25} />
              </mesh>
              {[0.25, 0.5, 0.75].map((t) => (
                <mesh key={t} position={onWall(f, o.offset + o.width * t, cy, -0.04)} rotation={[0, f.rotY, 0]}>
                  <boxGeometry args={[0.035, h, 0.05]} />
                  <meshStandardMaterial color="#2B2B2B" roughness={0.5} />
                </mesh>
              ))}
              {/* sheer curtains either side */}
              {[-1, 1].map((s) => (
                <mesh key={s} position={onWall(f, cx + s * (o.width / 2 + 18), (o.sill + o.height + 20) / 2, 0.08)} rotation={[0, f.rotY, 0]} castShadow>
                  <boxGeometry args={[0.36, (o.sill + o.height + 20) * S, 0.05]} />
                  <meshStandardMaterial color="#EDE6DA" roughness={1} transparent opacity={0.92} />
                </mesh>
              ))}
            </group>
          );
        }
        return null;
      })}
    </group>
  );
}

function WallMesh({ f, spec, product, preset, onSelect, selected, marked, refCb }: { f: WallFrame; spec?: FinishSpec; product?: SceneProduct; preset: LightingPreset; onSelect?: (s: Selection) => void; selected: boolean; marked: boolean; refCb: (g: THREE.Group | null) => void }) {
  const pieces = useMemo(() => wallPieces(f.wall, f.height), [f]);
  const t = Math.max(0.08, f.wall.thickness * S);
  const base = spec?.finishType === 'paint' && product ? product.color : '#EEE9E2';
  return (
    <group ref={refCb}>
      <SurfaceClick k={f.key} onSelect={onSelect}>
        {pieces.map((p, i) => {
          const extend = p.x0 === 0 ? t : 0;
          const extendEnd = Math.abs(p.x1 - f.len) < 0.5 ? t : 0;
          const along = (p.x0 + p.x1) / 2 + ((extendEnd - extend) / 2) / S;
          return (
            <mesh key={i} position={onWall(f, along, (p.y0 + p.y1) / 2, -t / 2)} rotation={[0, f.rotY, 0]} castShadow receiveShadow>
              <boxGeometry args={[(p.x1 - p.x0) * S + extend + extendEnd, (p.y1 - p.y0) * S, t]} />
              <meshStandardMaterial color={base} roughness={0.92} emissive={marked ? '#B93D12' : '#000'} emissiveIntensity={marked ? 0.12 : 0} />
            </mesh>
          );
        })}
        {spec && spec.finishType !== 'paint' && <WallFinish f={f} spec={spec} product={product} />}
        {spec?.finishType === 'paint' && spec.coverage && <WallFinish f={f} spec={spec} product={product} />}
        {/* skirting */}
        {pieces
          .filter((p) => p.y0 === 0)
          .map((p, i) => (
            <mesh key={`sk${i}`} position={onWall(f, (p.x0 + p.x1) / 2, 5, 0.006)} rotation={[0, f.rotY, 0]}>
              <boxGeometry args={[(p.x1 - p.x0) * S, 0.1, 0.012]} />
              <meshStandardMaterial color="#F7F4EF" roughness={0.6} />
            </mesh>
          ))}
      </SurfaceClick>
      <Openings f={f} preset={preset} />
      {selected && (
        <mesh position={onWall(f, f.len / 2, f.height / 2, 0.02)} rotation={[0, f.rotY, 0]}>
          <planeGeometry args={[f.len * S, f.height * S]} />
          <meshBasicMaterial color="#B93D12" transparent opacity={0.05} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

function shapeFrom(poly: Vec2[], flipY: boolean) {
  const s = new THREE.Shape();
  poly.forEach((p, i) => (i ? s.lineTo(p.x * S, (flipY ? -p.y : p.y) * S) : s.moveTo(p.x * S, (flipY ? -p.y : p.y) * S)));
  s.closePath();
  return s;
}

function Floor({ room, spec, product, onSelect, selected }: { room: Room; spec?: FinishSpec; product?: SceneProduct; onSelect?: (s: Selection) => void; selected: boolean }) {
  const geo = useMemo(() => new THREE.ShapeGeometry(shapeFrom(room.polygon, true)), [room.polygon]);
  const mat = useMemo(() => {
    const m = finishMaterial(product?.finishType ?? spec?.finishType ?? 'tile', product?.material ?? 'tile', product?.color ?? '#D9D4CC', 1, 1);
    if (selected) {
      m.emissive = new THREE.Color('#B93D12');
      m.emissiveIntensity = 0.08;
    }
    return m;
  }, [product, spec, selected]);
  return (
    <SurfaceClick k={surfaceKey.floor(room.id)} onSelect={onSelect}>
      <mesh geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
    </SurfaceClick>
  );
}

function Ceiling({ room, spec, product, preset, onSelect, selected, refCb }: { room: Room; spec?: FinishSpec; product?: SceneProduct; preset: LightingPreset; onSelect?: (s: Selection) => void; selected: boolean; refCb: (g: THREE.Group | null) => void }) {
  const H = room.ceilingHeight * S;
  const bb = boundingBox(room.polygon);
  const style = spec ? (product?.material ?? String(spec.params?.ceiling ?? 'cove')) : 'none';
  const inset = Math.min(60, (bb.maxX - bb.minX) / 4, (bb.maxY - bb.minY) / 4);
  const inner: Vec2[] = [
    { x: bb.minX + inset, y: bb.minY + inset },
    { x: bb.maxX - inset, y: bb.minY + inset },
    { x: bb.maxX - inset, y: bb.maxY - inset },
    { x: bb.minX + inset, y: bb.maxY - inset },
  ];
  const main = useMemo(() => new THREE.ShapeGeometry(shapeFrom(room.polygon, false)), [room.polygon]);
  const band = useMemo(() => {
    const s = shapeFrom(room.polygon, false);
    const hole = new THREE.Path();
    inner.forEach((p, i) => (i ? hole.lineTo(p.x * S, p.y * S) : hole.moveTo(p.x * S, p.y * S)));
    hole.closePath();
    s.holes.push(hole);
    return new THREE.ShapeGeometry(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.polygon, inset]);
  const night = preset === 'night';
  const glow = night ? 3.2 : preset === 'golden' ? 1.4 : 0.6;
  const color = product?.finishType === 'false_ceiling' ? '#FAF8F4' : product?.color ?? '#FAF8F4';
  const drop = 0.22;
  const cx = ((bb.minX + bb.maxX) / 2) * S;
  const cz = ((bb.minY + bb.maxY) / 2) * S;
  const iw = (bb.maxX - bb.minX - 2 * inset) * S;
  const id = (bb.maxY - bb.minY - 2 * inset) * S;
  const slats = style === 'slat' ? Math.floor(iw / 0.08) : 0;
  const downlights = useMemo(() => {
    const pts: [number, number][] = [];
    const step = 120;
    for (let x = bb.minX + inset / 2; x <= bb.maxX; x += step) {
      pts.push([x, bb.minY + inset / 2], [x, bb.maxY - inset / 2]);
    }
    return pts.filter(([x, y]) => pointInPolygon({ x, y }, room.polygon, 0));
  }, [bb.minX, bb.maxX, bb.minY, bb.maxY, inset, room.polygon]);
  return (
    <group ref={refCb}>
      <SurfaceClick k={surfaceKey.ceiling(room.id)} onSelect={onSelect}>
        <mesh geometry={main} rotation={[Math.PI / 2, 0, 0]} position={[0, H, 0]}>
          <meshStandardMaterial color={selected ? '#F3E3DA' : '#FBFAF7'} side={THREE.DoubleSide} roughness={0.95} />
        </mesh>
        {style !== 'none' && style !== 'plain' && (
          <>
            <mesh geometry={band} rotation={[Math.PI / 2, 0, 0]} position={[0, H - drop, 0]} receiveShadow>
              <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.9} />
            </mesh>
            {/* cove LED strips on the inner edge of the band */}
            {[
              [cx, H - drop + 0.03, cz - id / 2, iw, 0.02],
              [cx, H - drop + 0.03, cz + id / 2, iw, 0.02],
              [cx - iw / 2, H - drop + 0.03, cz, 0.02, id],
              [cx + iw / 2, H - drop + 0.03, cz, 0.02, id],
            ].map(([x, y, z, w, d], i) => (
              <mesh key={i} position={[x, y, z]}>
                <boxGeometry args={[w, 0.015, d]} />
                <meshStandardMaterial color="#FFE2B8" emissive="#FFC98A" emissiveIntensity={glow} toneMapped={false} />
              </mesh>
            ))}
            {[-1, 1].map((s) => (
              <mesh key={`cv${s}`} position={[cx, H - drop - 0.05, cz + (s * id) / 2]}>
                <boxGeometry args={[iw + 0.04, 0.1, 0.03]} />
                <meshStandardMaterial color={color} roughness={0.9} />
              </mesh>
            ))}
          </>
        )}
        {slats > 0 &&
          Array.from({ length: slats }, (_, i) => (
            <mesh key={`sl${i}`} position={[cx - iw / 2 + (i + 0.5) * (iw / slats), H - 0.04, cz]} castShadow>
              <boxGeometry args={[0.04, 0.05, id * 0.8]} />
              <meshStandardMaterial color={product?.color ?? '#5B3A22'} roughness={0.6} map={woodTexture(product?.color ?? '#5B3A22')} />
            </mesh>
          ))}
        {downlights.map(([x, y], i) => (
          <mesh key={`dl${i}`} position={[x * S, H - (style === 'none' || style === 'plain' ? 0.005 : drop + 0.005), y * S]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.04, 20]} />
            <meshStandardMaterial color="#FFF7EA" emissive="#FFE8C4" emissiveIntensity={night ? 4 : 0.6} toneMapped={false} />
          </mesh>
        ))}
      </SurfaceClick>
      {night &&
        downlights.slice(0, 3).map(([x, y], i) => <spotLight key={`sp${i}`} position={[x * S, H - 0.3, y * S]} target-position={[x * S, 0, y * S]} angle={0.7} penumbra={0.8} intensity={18} distance={5} decay={2} color="#FFD9A8" />)}
      {night && <pointLight position={[cx, H - 0.35, cz]} intensity={14} distance={9} decay={2} color="#FFCF96" />}
    </group>
  );
}

function Item({ item, product, selected, onSelect, onDragStart, lightsOn, hasIssue, readOnly }: { item: PlacedItem; product: SceneProduct; selected: boolean; onSelect?: (s: Selection) => void; onDragStart: (id: string, e: ThreeEvent<PointerEvent>) => void; lightsOn: boolean; hasIssue: boolean; readOnly?: boolean }) {
  const w = product.width * S;
  const d = product.depth * S;
  const h = product.height * S;
  const variant = product.variants?.find((v) => v.name === item.variant)?.hex;
  return (
    <group
      position={[item.position.x * S, item.elevation * S, item.position.y * S]}
      rotation={[0, (-item.rotation * Math.PI) / 180, 0]}
      onPointerDown={(e) => {
        if (readOnly) return;
        e.stopPropagation();
        onSelect?.({ type: 'item', id: item.id });
        if (!item.locked) onDragStart(item.id, e);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.({ type: 'item', id: item.id });
      }}
    >
      <ProductModel p={product} lightsOn={lightsOn} variantColor={variant} />
      {product.shape === 'tv_unit' && (
        <mesh position={[0, h + 0.45, -d / 2 + 0.03]} castShadow>
          <boxGeometry args={[Math.min(1.45, w * 0.85), 0.82, 0.04]} />
          <meshStandardMaterial color="#0B0B0C" roughness={0.15} metalness={0.4} />
        </mesh>
      )}
      {(selected || hasIssue) && (
        <mesh position={[0, Math.max(h, 0.02) / 2, 0]}>
          <boxGeometry args={[w + 0.04, Math.max(h, 0.02) + 0.02, d + 0.04]} />
          <meshBasicMaterial color={hasIssue ? '#D92D20' : '#B93D12'} wireframe transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  );
}

function Lights({ preset, room }: { preset: LightingPreset; room: Room }) {
  const c = polygonCentroid(room.polygon);
  const bb = boundingBox(room.polygon);
  const span = Math.max(bb.maxX - bb.minX, bb.maxY - bb.minY) * S;
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(c.x * S, 0, c.y * S);
    return o;
  }, [c.x, c.y]);
  const sun = preset === 'golden' ? { color: '#FFB46B', intensity: 2.2, pos: [c.x * S - span, 1.2, c.y * S - span * 0.4] } : { color: '#FFF4E5', intensity: preset === 'night' ? 0 : 1.6, pos: [c.x * S - span * 0.6, 4.5, c.y * S - span * 0.5] };
  return (
    <>
      <primitive object={target} />
      <hemisphereLight args={[preset === 'night' ? '#3A4468' : '#F2F6FF', preset === 'night' ? '#2A1E14' : '#CDB89C', preset === 'night' ? 0.45 : preset === 'golden' ? 0.55 : 0.9]} />
      <ambientLight intensity={preset === 'night' ? 0.18 : 0.25} color={preset === 'golden' ? '#FFE3C2' : '#FFFFFF'} />
      {sun.intensity > 0 && (
        <directionalLight position={sun.pos as [number, number, number]} target={target} color={sun.color} intensity={sun.intensity} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-span} shadow-camera-right={span} shadow-camera-top={span} shadow-camera-bottom={-span} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      )}
      <pointLight position={[c.x * S, room.ceilingHeight * S - 0.4, c.y * S]} intensity={preset === 'night' ? 6 : 1.5} distance={10} decay={2} color="#FFF1DE" />
    </>
  );
}

function CameraRig({ room, wf, view, focus, controls }: { room: Room; wf: WallFrame[]; view: ViewMode; focus?: SurfaceKey | null; controls: React.MutableRefObject<OrbitControlsImpl | null> }) {
  const { camera, invalidate } = useThree();
  const anim = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; t: number } | null>(null);
  const bb = boundingBox(room.polygon);
  const c = new THREE.Vector3(((bb.minX + bb.maxX) / 2) * S, 0, ((bb.minY + bb.maxY) / 2) * S);
  const span = Math.max(bb.maxX - bb.minX, bb.maxY - bb.minY) * S;
  const H = room.ceilingHeight * S;

  useEffect(() => {
    let pos: THREE.Vector3;
    let target: THREE.Vector3;
    const f = focus ? wf.find((x) => x.key === focus) : undefined;
    if (f) {
      const mid = onWall(f, f.len / 2, f.height / 2);
      const persp = camera as THREE.PerspectiveCamera;
      const fit = (f.len * S) / 2 / Math.tan(((persp.fov ?? 50) * Math.PI) / 360) / Math.max(1, persp.aspect ?? 1.5);
      const depth = Math.max(...room.polygon.map((v) => (v.x * S - mid.x) * f.n.x + (v.y * S - mid.z) * f.n.z));
      const dist = Math.min(Math.max(fit * 1.15, 2), depth + 1.2);
      pos = mid.clone().addScaledVector(f.n, dist).setY(Math.min(1.5, H * 0.55));
      target = mid.clone().setY(H * 0.45);
    } else if (focus?.startsWith('floor:')) {
      pos = c.clone().add(new THREE.Vector3(0.01, span * 1.3 + 1, 0.3));
      target = c.clone();
    } else if (focus?.startsWith('ceiling:')) {
      pos = c.clone().add(new THREE.Vector3(0, 1.2, span * 0.45));
      target = c.clone().setY(H);
    } else if (view === 'top') {
      pos = c.clone().add(new THREE.Vector3(0.001, span * 1.5 + 2, 0.001));
      target = c.clone();
    } else if (view === 'walk') {
      pos = c.clone().add(new THREE.Vector3(0, 1.6, span * 0.38));
      target = c.clone().setY(1.3).add(new THREE.Vector3(0, 0, -0.5));
    } else {
      pos = c.clone().add(new THREE.Vector3(span * 0.85, span * 0.95 + 1.2, span * 1.05));
      target = c.clone().setY(0.6);
    }
    anim.current = { pos, target, t: 0 };
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, focus, room.id]);

  useFrame((_, dt) => {
    const a = anim.current;
    const ctl = controls.current;
    if (!a || !ctl) return;
    a.t = Math.min(1, a.t + dt * 2.2);
    const k = 1 - Math.pow(1 - a.t, 3);
    camera.position.lerp(a.pos, k);
    ctl.target.lerp(a.target, k);
    ctl.update();
    if (a.t >= 1) anim.current = null;
    else invalidate();
  });
  return null;
}

/** Soft light from the viewer so dark finishes (charcoal, walnut) still show their texture. */
function Headlight({ intensity }: { intensity: number }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const { camera, controls } = useThree() as unknown as { camera: THREE.Camera; controls: { target: THREE.Vector3 } | null };
  useFrame(() => {
    if (!light.current) return;
    light.current.position.copy(camera.position);
    if (controls?.target) light.current.target.position.copy(controls.target);
    light.current.target.updateMatrixWorld();
  });
  return <directionalLight ref={light} intensity={intensity} color="#FFF6EC" />;
}

/** Hide walls (and the ceiling) that stand between the camera and the room: dollhouse view. */
function Cutaway({ wf, walls, ceiling, view, H }: { wf: WallFrame[]; walls: React.MutableRefObject<Map<string, THREE.Group>>; ceiling: React.MutableRefObject<THREE.Group | null>; view: ViewMode; H: number }) {
  const { camera } = useThree();
  useFrame(() => {
    for (const f of wf) {
      const g = walls.current.get(f.wall.id);
      if (!g) continue;
      const mid = onWall(f, f.len / 2, 0);
      const toCam = camera.position.clone().sub(mid);
      g.visible = view === 'walk' || toCam.dot(f.n) > -0.05;
    }
    if (ceiling.current) ceiling.current.visible = view === 'walk' || camera.position.y < H - 0.05;
  });
  return null;
}

export function RoomScene(props: RoomSceneProps) {
  const { plan, room, scene, products, selection, onSelect, onMoveItem, view, focus, readOnly, issues, marked } = props;
  const wf = useMemo(() => frames(plan, room), [plan, room]);
  const controls = useRef<OrbitControlsImpl | null>(null);
  const wallRefs = useRef(new Map<string, THREE.Group>());
  const ceilingRef = useRef<THREE.Group | null>(null);
  const [dragging, setDragging] = useState<{ id: string; offset: THREE.Vector3 } | null>(null);
  const preset = scene.lighting.preset;
  const lightsOn = preset !== 'day';
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);

  const startDrag = (id: string, e: ThreeEvent<PointerEvent>) => {
    const it = scene.items.find((i) => i.id === id);
    if (!it) return;
    const hit = new THREE.Vector3();
    e.ray.intersectPlane(plane, hit);
    setDragging({ id, offset: new THREE.Vector3(it.position.x * S - hit.x, 0, it.position.y * S - hit.z) });
    if (controls.current) controls.current.enabled = false;
  };

  const moveDrag = (e: ThreeEvent<PointerEvent>, done: boolean) => {
    if (!dragging) return;
    e.stopPropagation();
    const hit = new THREE.Vector3();
    if (!e.ray.intersectPlane(plane, hit)) return;
    const p = hit.add(dragging.offset);
    onMoveItem?.(dragging.id, { x: Math.round(p.x / S), y: Math.round(p.z / S) }, done);
    if (done) {
      setDragging(null);
      if (controls.current) controls.current.enabled = true;
    }
  };

  const selKey = selection?.type === 'surface' ? selection.key : null;
  const H = room.ceilingHeight * S;

  return (
    <>
      <color attach="background" args={[preset === 'night' ? '#141824' : '#EEF0F3']} />
      <Lights preset={preset} room={room} />
      <Headlight intensity={preset === 'night' ? 0.25 : 0.7} />
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={preset === 'night' ? 0.3 : 1.2} position={[0, 5, -5]} scale={[10, 5, 1]} color="#FFFFFF" />
        <Lightformer intensity={preset === 'night' ? 0.2 : 0.8} position={[-5, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} color={preset === 'golden' ? '#FFC58F' : '#F2F4FF'} />
        <Lightformer intensity={0.5} position={[5, 2, 0]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} color="#FFE9D2" />
      </Environment>

      {/* ground outside the room */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color={preset === 'night' ? '#1B1F2B' : '#E3E5E8'} roughness={1} />
      </mesh>

      <Floor room={room} spec={scene.finishes[surfaceKey.floor(room.id)]} product={products.get(scene.finishes[surfaceKey.floor(room.id)]?.productId ?? '')} onSelect={onSelect} selected={selKey === surfaceKey.floor(room.id)} />
      {wf.map((f) => {
        const spec = scene.finishes[f.key];
        return (
          <WallMesh
            key={f.wall.id}
            f={f}
            spec={spec}
            product={products.get(spec?.productId ?? '')}
            preset={preset}
            onSelect={onSelect}
            selected={selKey === f.key}
            marked={!!marked?.includes(f.key)}
            refCb={(g) => {
              if (g) wallRefs.current.set(f.wall.id, g);
              else wallRefs.current.delete(f.wall.id);
            }}
          />
        );
      })}
      <Ceiling
        room={room}
        spec={scene.finishes[surfaceKey.ceiling(room.id)]}
        product={products.get(scene.finishes[surfaceKey.ceiling(room.id)]?.productId ?? '')}
        preset={preset}
        onSelect={onSelect}
        selected={selKey === surfaceKey.ceiling(room.id)}
        refCb={(g) => (ceilingRef.current = g)}
      />

      {scene.items.map((it) => {
        const p = products.get(it.productId);
        if (!p) return null;
        return <Item key={it.id} item={it} product={p} selected={selection?.type === 'item' && selection.id === it.id} onSelect={onSelect} onDragStart={startDrag} lightsOn={lightsOn} hasIssue={!!(issues?.[it.id] as { severity?: string }[] | undefined)?.some((x) => x.severity === 'error')} readOnly={readOnly} />;
      })}

      {dragging && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} onPointerMove={(e) => moveDrag(e, false)} onPointerUp={(e) => moveDrag(e, true)} onPointerLeave={(e) => moveDrag(e, true)}>
          <planeGeometry args={[200, 200]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.12} maxPolarAngle={view === 'walk' ? Math.PI * 0.85 : Math.PI / 2.05} minDistance={0.3} maxDistance={40} />
      <CameraRig room={room} wf={wf} view={view} focus={focus} controls={controls} />
      <Cutaway wf={wf} walls={wallRefs} ceiling={ceilingRef} view={view} H={H} />
    </>
  );
}
