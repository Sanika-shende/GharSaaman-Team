'use client';

/**
 * Procedural 3D models for catalogue products, built from the product's shape key,
 * dimensions and colour. When a seller uploads a GLB (model3dUrl) it is used instead,
 * scaled to the product's real size. Origin: bottom centre; the front faces +Z.
 */
import { RoundedBox, useGLTF } from '@react-three/drei';
import { Suspense, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { fabricTexture, rugTexture, shade, woodTexture } from './textures';

export interface ModelProduct {
  id: string;
  shape: string;
  width: number;
  depth: number;
  height: number;
  color: string;
  model3dUrl?: string | null;
  material?: string | null;
}

const DARK_WOOD = '#4A3324';
const METAL = '#2B2B2B';
const BRASS = '#B08D57';

function Mat({ color, rough = 0.85, metal = 0, map, emissive, emissiveIntensity }: { color: string; rough?: number; metal?: number; map?: THREE.Texture | null; emissive?: string; emissiveIntensity?: number }) {
  return <meshStandardMaterial color={map ? '#ffffff' : color} roughness={rough} metalness={metal} map={map ?? null} emissive={emissive ?? '#000000'} emissiveIntensity={emissiveIntensity ?? 0} />;
}

function Box({ size, position, color, rough, metal, map, radius = 0, castShadow = true }: { size: [number, number, number]; position: [number, number, number]; color: string; rough?: number; metal?: number; map?: THREE.Texture | null; radius?: number; castShadow?: boolean }) {
  if (radius > 0) {
    return (
      <RoundedBox args={size} radius={Math.min(radius, ...size.map((s) => s / 2 - 0.001))} smoothness={3} position={position} castShadow={castShadow} receiveShadow>
        <Mat color={color} rough={rough} metal={metal} map={map} />
      </RoundedBox>
    );
  }
  return (
    <mesh position={position} castShadow={castShadow} receiveShadow>
      <boxGeometry args={size} />
      <Mat color={color} rough={rough} metal={metal} map={map} />
    </mesh>
  );
}

function Legs({ w, d, h, inset = 0.04, color = DARK_WOOD, r = 0.018 }: { w: number; d: number; h: number; inset?: number; color?: string; r?: number }) {
  const xs = [-w / 2 + inset, w / 2 - inset];
  const zs = [-d / 2 + inset, d / 2 - inset];
  return (
    <>
      {xs.flatMap((x) =>
        zs.map((z) => (
          <mesh key={`${x}${z}`} position={[x, h / 2, z]} castShadow>
            <cylinderGeometry args={[r, r * 0.8, h, 12]} />
            <Mat color={color} rough={0.6} metal={color === BRASS ? 0.8 : 0} />
          </mesh>
        )),
      )}
    </>
  );
}

function Sofa({ w, d, h, color }: { w: number; d: number; h: number; color: string }) {
  const fab = useMemo(() => fabricTexture(color), [color]);
  const dark = shade(color, -0.08);
  const legH = 0.1;
  const seatH = 0.44;
  const armW = Math.min(0.2, w * 0.1);
  const backD = 0.2;
  const seats = w > 1.9 ? 3 : w > 1.3 ? 2 : 1;
  const cw = (w - 2 * armW) / seats;
  return (
    <group>
      <Legs w={w} d={d} h={legH} inset={0.06} />
      <Box size={[w, seatH - legH - 0.12, d]} position={[0, legH + (seatH - legH - 0.12) / 2, 0]} color={dark} map={fab} radius={0.03} />
      <Box size={[w - 2 * armW, h - legH - 0.1, backD]} position={[0, legH + (h - legH - 0.1) / 2 + 0.05, -d / 2 + backD / 2]} color={dark} map={fab} radius={0.06} />
      {[-1, 1].map((s) => (
        <Box key={s} size={[armW, 0.62 * h, d]} position={[s * (w / 2 - armW / 2), legH + 0.31 * h, 0]} color={dark} map={fab} radius={0.06} />
      ))}
      {Array.from({ length: seats }, (_, i) => (
        <Box key={i} size={[cw - 0.02, 0.14, d - backD - 0.04]} position={[-w / 2 + armW + cw * (i + 0.5), seatH - 0.05, backD / 2 + 0.01]} color={color} map={fab} radius={0.05} />
      ))}
      {Array.from({ length: seats }, (_, i) => (
        <Box key={`b${i}`} size={[cw - 0.06, 0.4, 0.14]} position={[-w / 2 + armW + cw * (i + 0.5), seatH + 0.22, -d / 2 + backD + 0.05]} color={shade(color, 0.04)} map={fab} radius={0.06} />
      ))}
    </group>
  );
}

function Armchair({ w, d, h, color, cane }: { w: number; d: number; h: number; color: string; cane?: boolean }) {
  const fab = useMemo(() => fabricTexture(color), [color]);
  const frame = cane ? '#8A5A33' : shade(color, -0.1);
  return (
    <group>
      <Legs w={w} d={d} h={0.16} inset={0.05} color={cane ? '#6B4A33' : DARK_WOOD} />
      <Box size={[w, 0.16, d]} position={[0, 0.24, 0]} color={frame} map={cane ? null : fab} radius={0.03} />
      <Box size={[w - 0.12, 0.12, d - 0.16]} position={[0, 0.38, 0.06]} color={cane ? '#EFE6D8' : color} map={fab} radius={0.05} />
      <Box size={[w, h - 0.2, 0.12]} position={[0, 0.2 + (h - 0.2) / 2, -d / 2 + 0.06]} color={frame} map={cane ? null : fab} radius={0.05} />
      {[-1, 1].map((s) => (
        <Box key={s} size={[0.08, 0.3, d]} position={[s * (w / 2 - 0.04), 0.47, 0]} color={frame} map={cane ? null : fab} radius={0.03} />
      ))}
    </group>
  );
}

function Chair({ w, d, h, color }: { w: number; d: number; h: number; color: string }) {
  return (
    <group>
      <Legs w={w} d={d} h={0.45} inset={0.03} color={color} r={0.015} />
      <Box size={[w, 0.04, d]} position={[0, 0.47, 0]} color={color} radius={0.01} />
      <Box size={[w, h - 0.5, 0.03]} position={[0, 0.49 + (h - 0.5) / 2, -d / 2 + 0.02]} color={color} radius={0.01} />
    </group>
  );
}

function Table({ w, d, h, color, marble, round }: { w: number; d: number; h: number; color: string; marble?: boolean; round?: boolean }) {
  const map = useMemo(() => (marble ? null : woodTexture(color)), [color, marble]);
  const top = 0.04;
  if (round) {
    return (
      <group>
        <mesh position={[0, h - top / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[w / 2, w / 2, top, 48]} />
          <Mat color={color} map={map} rough={0.5} />
        </mesh>
        <mesh position={[0, h * 0.25, 0]} castShadow>
          <cylinderGeometry args={[w * 0.38, w * 0.38, 0.03, 40]} />
          <Mat color={color} map={map} rough={0.5} />
        </mesh>
        <mesh position={[0, (h - top) / 2, 0]} castShadow>
          <cylinderGeometry args={[w * 0.1, w * 0.12, h - top, 20]} />
          <Mat color={shade(color, -0.1)} rough={0.5} />
        </mesh>
      </group>
    );
  }
  return (
    <group>
      <Box size={[w, top, d]} position={[0, h - top / 2, 0]} color={color} map={map} rough={marble ? 0.2 : 0.5} radius={0.01} />
      <Legs w={w} d={d} h={h - top} inset={0.06} color={marble ? BRASS : shade(color, -0.12)} r={0.02} />
    </group>
  );
}

function Cabinet({ w, d, h, color, fluted, pooja }: { w: number; d: number; h: number; color: string; fluted?: boolean; pooja?: boolean }) {
  const map = useMemo(() => woodTexture(color), [color]);
  const flutes = fluted ? Math.floor(w / 0.025) : 0;
  return (
    <group>
      <Box size={[w, h, d]} position={[0, h / 2, 0]} color={color} map={map} rough={0.6} />
      {fluted &&
        Array.from({ length: flutes }, (_, i) => (
          <mesh key={i} position={[-w / 2 + (i + 0.5) * (w / flutes), h / 2, d / 2]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.009, 0.009, h * 0.9, 8, 1, false, -Math.PI / 2, Math.PI]} />
            <Mat color={shade(color, 0.05)} rough={0.55} />
          </mesh>
        ))}
      {!fluted &&
        [-0.25, 0.25].map((x) => (
          <mesh key={x} position={[x * w, h * 0.55, d / 2 + 0.01]}>
            <boxGeometry args={[0.012, Math.min(0.2, h * 0.2), 0.012]} />
            <Mat color={BRASS} metal={0.8} rough={0.3} />
          </mesh>
        ))}
      {!fluted && <Box size={[0.006, h * 0.95, 0.004]} position={[0, h / 2, d / 2 + 0.002]} color={shade(color, -0.3)} castShadow={false} />}
      {pooja && (
        <>
          <Box size={[w * 0.8, h * 0.45, 0.02]} position={[0, h * 0.68, d / 2 + 0.005]} color="#F3E3C3" castShadow={false} />
          <pointLight position={[0, h * 0.75, d / 2 + 0.15]} intensity={2} distance={1.5} decay={2} color="#FFB061" />
        </>
      )}
    </group>
  );
}

function Bed({ w, d, h, color }: { w: number; d: number; h: number; color: string }) {
  const fab = useMemo(() => fabricTexture(color), [color]);
  return (
    <group>
      <Box size={[w, 0.3, d]} position={[0, 0.15, 0]} color={shade(color, -0.1)} map={fab} radius={0.02} />
      <Box size={[w - 0.06, 0.22, d - 0.1]} position={[0, 0.41, 0.03]} color="#F4F1EB" radius={0.06} />
      <Box size={[w + 0.04, h, 0.1]} position={[0, h / 2, -d / 2 + 0.05]} color={color} map={fab} radius={0.04} />
      {[-1, 1].map((s) => (
        <Box key={s} size={[w * 0.38, 0.12, 0.35]} position={[s * w * 0.22, 0.58, -d / 2 + 0.32]} color="#FFFFFF" radius={0.05} />
      ))}
      <Box size={[w - 0.02, 0.05, d * 0.5]} position={[0, 0.54, d * 0.2]} color={shade(color, 0.12)} radius={0.02} />
    </group>
  );
}

function Plant({ w, h, color }: { w: number; h: number; color: string }) {
  const leaves = useMemo(() => {
    const out: [number, number, number, number][] = [];
    let s = 3;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 22; i++) out.push([(r() - 0.5) * w * 0.8, h * 0.45 + r() * h * 0.5, (r() - 0.5) * w * 0.8, 0.08 + r() * 0.08]);
    return out;
  }, [w, h]);
  return (
    <group>
      <mesh position={[0, 0.17, 0]} castShadow>
        <cylinderGeometry args={[w * 0.32, w * 0.26, 0.34, 24]} />
        <Mat color="#D9CFC2" rough={0.9} />
      </mesh>
      <mesh position={[0, h * 0.35, 0]}>
        <cylinderGeometry args={[0.012, 0.016, h * 0.5, 6]} />
        <Mat color="#5A4632" />
      </mesh>
      {leaves.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={[s, s * 1.6, s * 0.4]} rotation={[i, i * 0.7, 0]} castShadow>
          <sphereGeometry args={[1, 10, 8]} />
          <Mat color={i % 3 ? color : shade(color, -0.08)} rough={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function FloorLamp({ h, color, on }: { h: number; color: string; on: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.015, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.03, 24]} />
        <Mat color={METAL} metal={0.6} rough={0.4} />
      </mesh>
      <mesh position={[0, (h - 0.3) / 2, 0]}>
        <cylinderGeometry args={[0.012, 0.012, h - 0.3, 8]} />
        <Mat color={METAL} metal={0.6} rough={0.4} />
      </mesh>
      <mesh position={[0, h - 0.17, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.2, 0.3, 28, 1, true]} />
        <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.9} emissive={on ? '#FFC98A' : '#000'} emissiveIntensity={on ? 0.8 : 0} />
      </mesh>
      {on && <pointLight position={[0, h - 0.25, 0]} intensity={6} distance={4} decay={2} color="#FFC98A" castShadow={false} />}
    </group>
  );
}

function Pendant({ w, h, color, on }: { w: number; h: number; color: string; on: boolean }) {
  return (
    <group>
      <mesh position={[0, h + 0.6, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 1.2, 4]} />
        <Mat color="#222" />
      </mesh>
      <mesh position={[0, h / 2, 0]} castShadow>
        <sphereGeometry args={[w / 2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={color} side={THREE.DoubleSide} metalness={0.7} roughness={0.35} emissive={on ? '#FFC98A' : '#000'} emissiveIntensity={on ? 0.2 : 0} />
      </mesh>
      {on && <pointLight position={[0, 0.05, 0]} intensity={5} distance={3.5} decay={2} color="#FFC98A" />}
    </group>
  );
}

function WallArt({ w, h, color }: { w: number; h: number; color: string }) {
  const pw = w / 2 - 0.04;
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (pw / 2 + 0.02), h / 2, 0.015]}>
          <Box size={[pw, h, 0.03]} position={[0, 0, 0]} color="#8A6A4A" />
          <mesh position={[0, 0, 0.016]}>
            <planeGeometry args={[pw - 0.05, h - 0.05]} />
            <Mat color={s < 0 ? color : shade(color, 0.2)} />
          </mesh>
          <mesh position={[s * 0.04, -0.04, 0.017]}>
            <circleGeometry args={[pw * 0.22, 32]} />
            <Mat color={shade(color, -0.25)} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Mirror({ w, color }: { w: number; color: string }) {
  return (
    <group position={[0, w / 2, 0.01]}>
      <mesh>
        <cylinderGeometry args={[w / 2, w / 2, 0.025, 48]} />
        <Mat color={color} metal={0.85} rough={0.3} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.014]}>
        <circleGeometry args={[w / 2 - 0.05, 48]} />
        <meshStandardMaterial color="#DCE6EA" metalness={1} roughness={0.05} />
      </mesh>
    </group>
  );
}

function Rug({ w, d, color }: { w: number; d: number; color: string }) {
  const map = useMemo(() => rugTexture(color), [color]);
  return (
    <mesh position={[0, 0.006, 0]} receiveShadow>
      <boxGeometry args={[w, 0.012, d]} />
      <Mat color={color} map={map} rough={1} />
    </mesh>
  );
}

function TvUnit({ w, d, h, color }: { w: number; d: number; h: number; color: string }) {
  return (
    <group>
      <Cabinet w={w} d={d} h={h} color={color} fluted />
    </group>
  );
}

function Glb({ url, w, d, h }: { url: string; w: number; d: number; h: number }) {
  const { scene } = useGLTF(url);
  const obj = useMemo(() => {
    const c = scene.clone(true);
    const box = new THREE.Box3().setFromObject(c);
    const size = box.getSize(new THREE.Vector3());
    const s = Math.min(w / (size.x || 1), h / (size.y || 1), d / (size.z || 1));
    c.scale.setScalar(isFinite(s) && s > 0 ? s : 1);
    const b2 = new THREE.Box3().setFromObject(c);
    const center = b2.getCenter(new THREE.Vector3());
    c.position.sub(new THREE.Vector3(center.x, b2.min.y, center.z));
    c.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return c;
  }, [scene, w, d, h]);
  return <primitive object={obj} />;
}

export function ProductModel({ p, lightsOn = false, variantColor }: { p: ModelProduct; lightsOn?: boolean; variantColor?: string }) {
  const w = Math.max(0.05, p.width / 100);
  const d = Math.max(0.02, p.depth / 100);
  const h = Math.max(0.01, p.height / 100);
  const color = variantColor ?? p.color;
  let body: ReactNode;
  switch (p.shape) {
    case 'sofa':
      body = <Sofa w={w} d={d} h={h} color={color} />;
      break;
    case 'armchair':
      body = <Armchair w={w} d={d} h={h} color={color} cane={/cane|rattan/i.test(p.material ?? '')} />;
      break;
    case 'chair':
      body = <Chair w={w} d={d} h={h} color={color} />;
      break;
    case 'coffee_table':
      body = <Table w={w} d={d} h={h} color={color} marble={/marble/i.test(p.material ?? '')} round={Math.abs(w - d) < 0.02} />;
      break;
    case 'side_table':
    case 'dining_table':
    case 'study_desk':
      body = <Table w={w} d={d} h={h} color={color} />;
      break;
    case 'tv_unit':
      body = <TvUnit w={w} d={d} h={h} color={color} />;
      break;
    case 'cabinet':
    case 'wardrobe':
      body = <Cabinet w={w} d={d} h={h} color={color} />;
      break;
    case 'pooja_unit':
      body = <Cabinet w={w} d={d} h={h} color={color} pooja />;
      break;
    case 'bed':
      body = <Bed w={w} d={d} h={h} color={color} />;
      break;
    case 'rug':
      body = <Rug w={w} d={d} color={color} />;
      break;
    case 'plant':
      body = <Plant w={w} h={h} color={color} />;
      break;
    case 'floor_lamp':
      body = <FloorLamp h={h} color={color} on={lightsOn} />;
      break;
    case 'pendant':
      body = <Pendant w={w} h={h} color={color} on={lightsOn} />;
      break;
    case 'wall_art':
      body = <WallArt w={w} h={h} color={color} />;
      break;
    case 'mirror':
      body = <Mirror w={w} color={color} />;
      break;
    default:
      body = <Box size={[w, h, d]} position={[0, h / 2, 0]} color={color} radius={0.02} />;
  }
  if (p.model3dUrl) {
    return (
      <Suspense fallback={body}>
        <Glb url={p.model3dUrl} w={w} d={d} h={h} />
      </Suspense>
    );
  }
  return <>{body}</>;
}
