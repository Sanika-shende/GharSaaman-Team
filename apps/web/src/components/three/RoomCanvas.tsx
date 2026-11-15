'use client';

import { Canvas } from '@react-three/fiber';
import { forwardRef, Suspense, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { RoomScene, type RoomSceneProps } from './RoomScene';

export interface RoomCanvasHandle {
  /** PNG data URL of the current view. */
  capture: (maxWidth?: number) => string | null;
}

const RoomCanvas = forwardRef<RoomCanvasHandle, RoomSceneProps & { className?: string }>(function RoomCanvas({ className, ...props }, ref) {
  const gl = useRef<THREE.WebGLRenderer | null>(null);
  useImperativeHandle(ref, () => ({
    capture: (maxWidth = 1600) => {
      const c = gl.current?.domElement;
      if (!c) return null;
      if (c.width <= maxWidth) return c.toDataURL('image/png');
      const out = document.createElement('canvas');
      out.width = maxWidth;
      out.height = Math.round((c.height / c.width) * maxWidth);
      out.getContext('2d')!.drawImage(c, 0, 0, out.width, out.height);
      return out.toDataURL('image/jpeg', 0.9);
    },
  }));
  return (
    <div className={className ?? 'h-full w-full'}>
      <Canvas
        shadows
        frameloop="demand"
        dpr={[1, 1.75]}
        camera={{ fov: 50, near: 0.05, far: 200, position: [8, 8, 8] }}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        onCreated={(s) => {
          gl.current = s.gl;
          s.gl.toneMapping = THREE.ACESFilmicToneMapping;
          s.gl.toneMappingExposure = props.scene.lighting.preset === 'night' ? 0.9 : 1.05;
        }}
        onPointerMissed={() => props.onSelect?.(null)}
      >
        <Suspense fallback={null}>
          <RoomScene {...props} />
        </Suspense>
      </Canvas>
    </div>
  );
});

export default RoomCanvas;
