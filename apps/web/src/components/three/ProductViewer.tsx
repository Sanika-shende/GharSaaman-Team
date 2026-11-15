'use client';

import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ProductModel, type ModelProduct } from './ProductModel';

/**
 * Interactive 3D product view with "View in your room" AR. AR uses <model-viewer>:
 * the seller's GLB/USDZ when uploaded, otherwise the procedural model exported to GLB
 * on the fly (model-viewer converts it to USDZ for iOS Quick Look).
 */
export default function ProductViewer({ p, variantColor, className }: { p: ModelProduct & { usdzUrl?: string | null; title: string }; variantColor?: string; className?: string }) {
  const group = useRef<THREE.Group>(null);
  const [arUrl, setArUrl] = useState<string | null>(null);
  const [arOpen, setArOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const h = p.height / 100;
  const span = Math.max(p.width, p.depth, p.height) / 100;

  useEffect(() => () => void (arUrl?.startsWith('blob:') && URL.revokeObjectURL(arUrl)), [arUrl]);

  async function openAR() {
    setBusy(true);
    try {
      await import('@google/model-viewer');
      if (p.model3dUrl) setArUrl(p.model3dUrl);
      else if (group.current) {
        const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
        const exporter = new GLTFExporter();
        const clone = group.current.clone(true);
        clone.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh && Array.isArray(m.material)) m.material = m.material[0];
        });
        const glb = (await exporter.parseAsync(clone, { binary: true })) as ArrayBuffer;
        setArUrl(URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' })));
      }
      setArOpen(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className ?? 'relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-gradient-to-b from-[#F7F5F2] to-[#ECE8E2]'}>
      <Canvas shadows dpr={[1, 2]} camera={{ fov: 35, position: [span * 1.6, h * 0.9 + span * 0.6, span * 2.2] }} gl={{ preserveDrawingBuffer: true }}>
        <Suspense fallback={null}>
          <ambientLight intensity={0.5} />
          <directionalLight position={[3, 5, 4]} intensity={1.6} castShadow />
          <Environment resolution={64} frames={1}>
            <Lightformer intensity={1.5} position={[0, 4, 4]} scale={[8, 4, 1]} />
            <Lightformer intensity={0.6} position={[-4, 2, 0]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
          </Environment>
          <group ref={group}>
            <ProductModel p={p} variantColor={variantColor} lightsOn={false} />
          </group>
          <ContactShadows position={[0, 0, 0]} opacity={0.45} scale={span * 3} blur={2.2} far={2} />
          <OrbitControls target={[0, h / 2, 0]} enablePan={false} minDistance={span * 0.6} maxDistance={span * 5} autoRotate autoRotateSpeed={0.6} />
        </Suspense>
      </Canvas>
      <div className="absolute bottom-3 left-3 flex gap-2">
        <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink-2">3D · drag to rotate</span>
      </div>
      <button onClick={openAR} disabled={busy} className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-white">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 2l9 5v10l-9 5-9-5V7z" /><path d="M12 22V12M21 7l-9 5-9-5" /></svg>
        {busy ? 'Preparing…' : 'View in your room (AR)'}
      </button>
      {arOpen && arUrl && (
        <div className="fixed inset-0 z-[70] flex flex-col bg-white">
          <div className="flex items-center justify-between border-b border-line p-3">
            <span className="text-sm font-semibold">{p.title} · AR</span>
            <button className="rounded-lg px-3 py-1 text-sm font-semibold" onClick={() => setArOpen(false)}>
              Close
            </button>
          </div>
          <model-viewer src={arUrl} ios-src={p.usdzUrl ?? undefined} ar ar-modes="webxr scene-viewer quick-look" ar-scale="fixed" camera-controls auto-rotate shadow-intensity="1" style={{ width: '100%', flex: 1 }} alt={p.title}>
            <button slot="ar-button" className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-brand px-5 py-3 text-sm font-bold text-white shadow-lg">
              Place in my room
            </button>
          </model-viewer>
          <p className="p-3 text-center text-xs text-ink-4">Open this page on a phone with AR support. The model is shown at its real size ({p.width}×{p.depth}×{p.height} cm).</p>
        </div>
      )}
    </div>
  );
}
