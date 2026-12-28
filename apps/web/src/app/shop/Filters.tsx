'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Button, Input, Select } from '@/components/ui';

export function Filters({ facets, total }: { facets: { colors: string[]; styles: { slug: string; name: string }[] }; total: number }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [maxW, setMaxW] = useState(sp.get('maxWidth') ?? '');
  const [minP, setMinP] = useState(sp.get('minPrice') ?? '');
  const [maxP, setMaxP] = useState(sp.get('maxPrice') ?? '');

  const set = (patch: Record<string, string | null>) => {
    const u = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === '') u.delete(k);
      else u.set(k, v);
    }
    u.delete('page');
    router.push(`${path}?${u}`);
  };

  const body = (
    <div className="flex flex-col gap-5 text-sm text-white">

      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-white">{total} products</span>
        <Select
          className="h-9 w-40 border border-[#B5CBB9] bg-white text-[#102F22]"
          value={sp.get('sort') ?? ''}
          onChange={(e) => set({ sort: e.target.value })}
          aria-label="Sort"
        >
          <option value="">Popular</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="rating">Top rated</option>
          <option value="new">Newest</option>
        </Select>
      </div>

      {facets.styles.length > 0 && (
        <fieldset className="flex flex-col gap-2 text-white">
          <legend className="mb-2 font-semibold text-white">Style</legend>
          {facets.styles.map((s) => (
            <label key={s.slug} className="flex items-center gap-2 text-white">
              <input
                type="radio"
                name="style"
                checked={sp.get('style') === s.slug}
                onChange={() => set({ style: s.slug })}
                className="accent-[#B59A68]"
              />
              {s.name}
            </label>
          ))}
          {sp.get('style') && (
            <button
              className="w-fit text-xs text-white underline"
              onClick={() => set({ style: null })}
            >
              Any style
            </button>
          )}
        </fieldset>
      )}

      {facets.colors.length > 1 && (
        <fieldset>
          <legend className="mb-2 font-semibold text-white">Colour</legend>
          <div className="flex flex-wrap gap-2">
            {facets.colors.map((c) => (
              <button
                key={c}
                onClick={() => set({ color: sp.get('color') === c ? null : c })}
                aria-label={`Colour ${c}`}
                aria-pressed={sp.get('color') === c}
                className={`h-7 w-7 rounded-full border-2 ${
                  sp.get('color') === c
                    ? 'border-[#B59A68] ring-2 ring-white'
                    : 'border-white ring-1 ring-[#52745E]'
                }`}
                style={{ background: c }}
              />
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-semibold text-white">Price (₹)</legend>
        <div className="flex gap-2">
          <Input
            className="border border-[#B5CBB9] bg-white text-[#102F22] placeholder:text-gray-500"
            placeholder="Min"
            inputMode="numeric"
            value={minP}
            onChange={(e) => setMinP(e.target.value)}
          />
          <Input
            className="border border-[#B5CBB9] bg-white text-[#102F22] placeholder:text-gray-500"
            placeholder="Max"
            inputMode="numeric"
            value={maxP}
            onChange={(e) => setMaxP(e.target.value)}
          />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-semibold text-white">Fits my space</legend>
        <span className="text-xs text-white/80">
          Maximum width in cm (from your design or tape)
        </span>
        <Input
          className="border border-[#B5CBB9] bg-white text-[#102F22] placeholder:text-gray-500"
          placeholder="e.g. 220"
          inputMode="numeric"
          value={maxW}
          onChange={(e) => setMaxW(e.target.value)}
        />
      </fieldset>

      <label className="flex items-center gap-2 text-white">
        <input
          type="checkbox"
          checked={sp.get('inStock') === '1'}
          onChange={(e) => set({ inStock: e.target.checked ? '1' : null })}
          className="accent-[#B59A68]"
        />
        In stock only
      </label>

      <div className="flex gap-2">
        <Button
          size="sm"
          className="border border-[#B5CBB9] bg-[#173D2B] text-white hover:bg-[#254C38]"
          onClick={() => {
            set({ maxWidth: maxW, minPrice: minP, maxPrice: maxP });
            setOpen(false);
          }}
        >
          Apply
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="text-white hover:bg-[#254C38] hover:text-white"
          onClick={() =>
            router.push(
              path + (sp.get('q') ? `?q=${encodeURIComponent(sp.get('q')!)}` : '')
            )
          }
        >
          Clear all
        </Button>
      </div>
    </div>
  );

  return (
    <aside>
      <div className="lg:hidden">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          Filters & sort
        </Button>
        {open && (
          <div className="mt-3 rounded-2xl border border-[#52745E] bg-[#102F22] p-4">
            {body}
          </div>
        )}
      </div>
      <div className="hidden lg:block">{body}</div>
    </aside>
  );
}