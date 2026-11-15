import Link from 'next/link';
import type { ProductDTO } from '@/server/catalog';
import { Price, Stars } from './ui';

export function ProductCard({ p }: { p: ProductDTO }) {
  return (
    <Link href={`/shop/p/${p.slug}`} className="group flex flex-col gap-2">
      <div className="relative overflow-hidden rounded-2xl bg-canvas">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.images[0]} alt={p.title} className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" loading="lazy" />
        {p.kind === 'finish' && <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink-2">Sold by {p.unit === 'sqft' ? 'sq ft' : p.unit}</span>}
        {p.stock === 0 && <span className="absolute right-2 top-2 rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">Out of stock</span>}
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="line-clamp-1 text-sm font-semibold text-ink">{p.title}</span>
        {p.kind !== 'finish' && p.width > 0 && (
          <span className="text-xs text-ink-4">
            {p.width} × {p.depth} × {p.height} cm
          </span>
        )}
        <Price paise={p.pricePaise} mrp={p.mrpPaise} unit={p.unit} className="text-sm" />
        {p.ratingCount > 0 && <Stars value={p.ratingAvg} count={p.ratingCount} size={12} />}
      </div>
    </Link>
  );
}

export function ProductGrid({ items }: { items: ProductDTO[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 lg:grid-cols-4">
      {items.map((p) => (
        <ProductCard key={p.id} p={p} />
      ))}
    </div>
  );
}
