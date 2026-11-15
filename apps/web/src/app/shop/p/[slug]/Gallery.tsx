'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { ModelProduct } from '@/components/three/ProductModel';

const ProductViewer = dynamic(() => import('@/components/three/ProductViewer'), { ssr: false, loading: () => <div className="aspect-[4/3] w-full animate-pulse rounded-2xl bg-canvas" /> });

export function Gallery({ p, images }: { p: ModelProduct & { title: string; usdzUrl?: string | null; kind: string }; images: string[] }) {
  const has3d = p.kind !== 'finish';
  const [active, setActive] = useState<number | '3d'>(has3d ? '3d' : 0);
  return (
    <div className="flex flex-col gap-3">
      {active === '3d' ? (
        <ProductViewer p={p} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={images[active]} alt={p.title} className="aspect-[4/3] w-full rounded-2xl bg-canvas object-cover" />
      )}
      <div className="flex gap-2">
        {has3d && (
          <button onClick={() => setActive('3d')} className={`flex h-16 w-20 items-center justify-center rounded-xl border-2 bg-canvas text-xs font-bold ${active === '3d' ? 'border-ink' : 'border-transparent'}`}>
            3D / AR
          </button>
        )}
        {images.map((src, i) => (
          <button key={src} onClick={() => setActive(i)} className={`h-16 w-20 overflow-hidden rounded-xl border-2 ${active === i ? 'border-ink' : 'border-transparent'}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
