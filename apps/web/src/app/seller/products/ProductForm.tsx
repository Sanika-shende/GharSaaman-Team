'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { STYLES } from '@gs/room-model';
import { useToast } from '@/components/toast';
import { Button, Card, cx, Field, Input, Select, Textarea } from '@/components/ui';
import { api, upload } from '@/lib/api';
import type { ProductDTO } from '@/server/catalog';

const ProductViewer = dynamic(() => import('@/components/three/ProductViewer'), { ssr: false });

const SHAPES: [string, string][] = [
  ['sofa', 'Sofa'],
  ['armchair', 'Armchair'],
  ['chair', 'Chair'],
  ['coffee_table', 'Coffee table'],
  ['side_table', 'Side table'],
  ['dining_table', 'Dining table'],
  ['study_desk', 'Desk'],
  ['bed', 'Bed'],
  ['tv_unit', 'TV unit'],
  ['cabinet', 'Cabinet / sideboard'],
  ['wardrobe', 'Wardrobe'],
  ['pooja_unit', 'Pooja unit'],
  ['rug', 'Rug'],
  ['plant', 'Plant'],
  ['floor_lamp', 'Floor lamp'],
  ['pendant', 'Pendant light'],
  ['wall_art', 'Wall art'],
  ['mirror', 'Mirror'],
];

const FINISH_TYPES = ['paint', 'louver', 'panel', 'wallpaper', 'stone', 'tile', 'wood', 'laminate', 'false_ceiling'];
const UNIT_FOR: Record<string, string> = { paint: 'litre', louver: 'panel', panel: 'panel', wallpaper: 'sqft', stone: 'sqft', tile: 'box', wood: 'sqft', laminate: 'sqft', false_ceiling: 'sqft' };

export function ProductForm({ categories, product }: { categories: { id: string; name: string; kind: string }[]; product?: ProductDTO }) {
  const router = useRouter();
  const toast = useToast();
  const [f, setF] = useState({
    title: product?.title ?? '',
    description: product?.description ?? '',
    brand: product?.brand ?? '',
    categoryId: product?.categoryId ?? categories[0]?.id ?? '',
    kind: product?.kind ?? 'furniture',
    price: product ? String(product.pricePaise / 100) : '',
    mrp: product ? String(product.mrpPaise / 100) : '',
    unit: product?.unit ?? 'piece',
    width: String(product?.width ?? 100),
    depth: String(product?.depth ?? 60),
    height: String(product?.height ?? 75),
    shape: product?.shape ?? 'sofa',
    color: product?.color ?? '#B9A58C',
    material: product?.material ?? '',
    finishType: product?.finishType ?? 'paint',
    wallMounted: product?.wallMounted ?? false,
    stock: String(product?.stock ?? 10),
    leadTimeDays: String(product?.leadTimeDays ?? 7),
    styleTags: product?.styleTags ?? [],
    images: product?.images.filter((i) => !i.includes('/thumb.svg')) ?? [],
    model3dUrl: product?.model3dUrl ?? '',
    usdzUrl: product?.usdzUrl ?? '',
    variants: product?.variants ?? [],
    cov: {
      sqftPerUnit: String(product?.coverage?.sqftPerUnit ?? ''),
      coats: String(product?.coverage?.coats ?? 2),
      panelWidthCm: String(product?.coverage?.panelWidthCm ?? 16),
      panelHeightCm: String(product?.coverage?.panelHeightCm ?? 290),
      wastagePct: String(product?.coverage?.wastagePct ?? 5),
      labour: String((product?.coverage?.labourPerSqftPaise ?? 0) / 100),
    },
  });
  const [busy, setBusy] = useState(false);
  const isFinish = f.kind === 'finish';
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const setCov = (k: keyof typeof f.cov) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, cov: { ...f.cov, [k]: e.target.value } });

  async function addFile(file: File | undefined, kind: 'image' | 'glb' | 'usdz') {
    if (!file) return;
    try {
      const up = await upload(file, kind === 'image' ? 'products' : 'models');
      if (kind === 'image') setF((x) => ({ ...x, images: [...x.images, up.url] }));
      else if (kind === 'glb') setF((x) => ({ ...x, model3dUrl: up.url }));
      else setF((x) => ({ ...x, usdzUrl: up.url }));
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  }

  async function save(submit: boolean) {
    setBusy(true);
    try {
      const unit = isFinish ? UNIT_FOR[f.finishType] ?? f.unit : 'piece';
      const body = {
        title: f.title,
        description: f.description,
        brand: f.brand || undefined,
        categoryId: f.categoryId,
        kind: f.kind,
        pricePaise: Math.round(Number(f.price) * 100),
        mrpPaise: Math.round(Number(f.mrp || f.price) * 100),
        unit,
        width: Number(f.width) || 0,
        depth: Number(f.depth) || 0,
        height: Number(f.height) || 0,
        shape: isFinish ? 'finish' : f.shape,
        color: f.color,
        material: f.material || (isFinish ? f.finishType : undefined),
        finishType: isFinish ? f.finishType : null,
        coverage: isFinish
          ? {
              unit,
              sqftPerUnit: f.cov.sqftPerUnit ? Number(f.cov.sqftPerUnit) : undefined,
              coats: unit === 'litre' ? Number(f.cov.coats) : undefined,
              panelWidthCm: unit === 'panel' ? Number(f.cov.panelWidthCm) : undefined,
              panelHeightCm: unit === 'panel' ? Number(f.cov.panelHeightCm) : undefined,
              wastagePct: Number(f.cov.wastagePct) || 0,
              labourPerSqftPaise: Math.round(Number(f.cov.labour) * 100) || 0,
            }
          : null,
        wallMounted: f.wallMounted,
        model3dUrl: f.model3dUrl || null,
        usdzUrl: f.usdzUrl || null,
        images: f.images,
        stock: Number(f.stock) || 0,
        leadTimeDays: Number(f.leadTimeDays) || 7,
        styleTags: f.styleTags,
        variants: f.variants,
        submit,
      };
      if (product) await api(`/api/seller/products/${product.id}`, { method: 'PATCH', body });
      else await api('/api/seller/products', { body });
      toast(submit ? 'Sent for review' : 'Saved as draft', 'ok');
      router.push('/seller/products');
      router.refresh();
    } catch (e) {
      toast((e as Error).message, 'bad');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-5">
        <Card className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Title" className="sm:col-span-2">
            <Input value={f.title} onChange={set('title')} required />
          </Field>
          <Field label="Type">
            <Select value={f.kind} onChange={set('kind')}>
              <option value="furniture">Furniture</option>
              <option value="decor">Decor</option>
              <option value="lighting">Lighting</option>
              <option value="finish">Wall / floor / ceiling finish</option>
            </Select>
          </Field>
          <Field label="Category">
            <Select value={f.categoryId} onChange={set('categoryId')}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <Textarea rows={4} value={f.description} onChange={set('description')} />
          </Field>
          <Field label="Brand">
            <Input value={f.brand} onChange={set('brand')} />
          </Field>
          <Field label="Material">
            <Input value={f.material} onChange={set('material')} placeholder={isFinish ? 'marble, wood, herringbone, slat, cove…' : 'Sheesham, linen…'} />
          </Field>
        </Card>

        <Card className="grid gap-4 p-5 sm:grid-cols-3">
          <div className="sm:col-span-3 font-semibold">{isFinish ? 'Finish details' : 'Size and shape (used for 3D and fit checks)'}</div>
          {isFinish ? (
            <>
              <Field label="Finish type">
                <Select value={f.finishType} onChange={set('finishType')}>
                  {FINISH_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Sold per">
                <Input value={UNIT_FOR[f.finishType]} disabled />
              </Field>
              <Field label="Wastage %">
                <Input inputMode="decimal" value={f.cov.wastagePct} onChange={setCov('wastagePct')} />
              </Field>
              {['litre', 'box'].includes(UNIT_FOR[f.finishType]) && (
                <Field label={UNIT_FOR[f.finishType] === 'litre' ? 'Sq ft per litre per coat' : 'Sq ft per box'}>
                  <Input inputMode="decimal" value={f.cov.sqftPerUnit} onChange={setCov('sqftPerUnit')} />
                </Field>
              )}
              {UNIT_FOR[f.finishType] === 'litre' && (
                <Field label="Coats">
                  <Input inputMode="numeric" value={f.cov.coats} onChange={setCov('coats')} />
                </Field>
              )}
              {UNIT_FOR[f.finishType] === 'panel' && (
                <>
                  <Field label="Panel width (cm)">
                    <Input inputMode="decimal" value={f.cov.panelWidthCm} onChange={setCov('panelWidthCm')} />
                  </Field>
                  <Field label="Panel height (cm)">
                    <Input inputMode="decimal" value={f.cov.panelHeightCm} onChange={setCov('panelHeightCm')} />
                  </Field>
                </>
              )}
              <Field label="Installation ₹ / sq ft">
                <Input inputMode="decimal" value={f.cov.labour} onChange={setCov('labour')} />
              </Field>
            </>
          ) : (
            <>
              <Field label="3D shape">
                <Select value={f.shape} onChange={set('shape')}>
                  {SHAPES.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Width (cm)">
                <Input inputMode="numeric" value={f.width} onChange={set('width')} />
              </Field>
              <Field label="Depth (cm)">
                <Input inputMode="numeric" value={f.depth} onChange={set('depth')} />
              </Field>
              <Field label="Height (cm)">
                <Input inputMode="numeric" value={f.height} onChange={set('height')} />
              </Field>
              <label className="flex items-center gap-2 self-end text-sm">
                <input type="checkbox" checked={f.wallMounted} onChange={(e) => setF({ ...f, wallMounted: e.target.checked })} /> Wall-mounted
              </label>
            </>
          )}
          <Field label="Main colour">
            <div className="flex gap-2">
              <input type="color" value={f.color} onChange={set('color')} className="h-10 w-12 rounded-lg border border-line-2" aria-label="Colour" />
              <Input value={f.color} onChange={set('color')} />
            </div>
          </Field>
        </Card>

        <Card className="grid gap-4 p-5 sm:grid-cols-4">
          <Field label="Price (₹, incl. GST)">
            <Input inputMode="decimal" value={f.price} onChange={set('price')} />
          </Field>
          <Field label="MRP (₹)">
            <Input inputMode="decimal" value={f.mrp} onChange={set('mrp')} />
          </Field>
          <Field label="Stock">
            <Input inputMode="numeric" value={f.stock} onChange={set('stock')} />
          </Field>
          <Field label="Dispatch in (days)">
            <Input inputMode="numeric" value={f.leadTimeDays} onChange={set('leadTimeDays')} />
          </Field>
          <div className="sm:col-span-4">
            <div className="mb-2 text-[13px] font-semibold">Styles (helps AI pick your product)</div>
            <div className="flex flex-wrap gap-1.5">
              {STYLES.map((s) => (
                <button type="button" key={s.slug} onClick={() => setF({ ...f, styleTags: f.styleTags.includes(s.slug) ? f.styleTags.filter((t) => t !== s.slug) : [...f.styleTags, s.slug] })} className={cx('h-8 rounded-full border px-3 text-xs font-semibold', f.styleTags.includes(s.slug) ? 'border-ink bg-ink text-white' : 'border-line-2')}>
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <div className="font-semibold">Photos and 3D</div>
          <div className="flex flex-wrap gap-2">
            {f.images.map((src) => (
              <div key={src} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-20 w-24 rounded-lg object-cover" />
                <button className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-ink text-xs text-white" onClick={() => setF({ ...f, images: f.images.filter((i) => i !== src) })} aria-label="Remove photo">
                  ×
                </button>
              </div>
            ))}
            <label className="flex h-20 w-24 cursor-pointer items-center justify-center rounded-lg border border-dashed border-line-2 text-xs font-semibold text-ink-3">
              + Photo
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => addFile(e.target.files?.[0], 'image')} />
            </label>
          </div>
          {!isFinish && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="3D model (.glb)" hint={f.model3dUrl ? 'Uploaded ✓' : 'Optional. Without it we draw a 3D model from the size and shape.'}>
                <input type="file" accept=".glb,model/gltf-binary" onChange={(e) => addFile(e.target.files?.[0], 'glb')} className="text-xs" />
              </Field>
              <Field label="iPhone AR model (.usdz)" hint={f.usdzUrl ? 'Uploaded ✓' : 'Optional. Created automatically when missing.'}>
                <input type="file" accept=".usdz" onChange={(e) => addFile(e.target.files?.[0], 'usdz')} className="text-xs" />
              </Field>
            </div>
          )}
        </Card>

        <div className="flex gap-2">
          <Button size="lg" onClick={() => save(true)} loading={busy}>
            {product?.status === 'APPROVED' ? 'Save' : 'Submit for review'}
          </Button>
          <Button size="lg" variant="secondary" onClick={() => save(false)} disabled={busy}>
            Save draft
          </Button>
          {product && (
            <Button
              size="lg"
              variant="danger"
              className="ml-auto"
              onClick={async () => {
                if (!confirm('Delete this product?')) return;
                await api(`/api/seller/products/${product.id}`, { method: 'DELETE' });
                router.push('/seller/products');
                router.refresh();
              }}
            >
              Delete
            </Button>
          )}
        </div>
      </div>
      <aside className="flex h-fit flex-col gap-2 lg:sticky lg:top-20">
        <div className="text-[13px] font-semibold">Preview</div>
        {isFinish ? (
          <div className="aspect-[4/3] rounded-2xl" style={{ background: f.color }} />
        ) : (
          <ProductViewer key={`${f.shape}${f.width}${f.depth}${f.height}${f.color}${f.model3dUrl}`} p={{ id: 'preview', title: f.title || 'Preview', shape: f.shape, width: Number(f.width) || 50, depth: Number(f.depth) || 50, height: Number(f.height) || 50, color: f.color, model3dUrl: f.model3dUrl || null, material: f.material }} />
        )}
        <p className="text-xs text-ink-4">This is how your product appears inside customers’ 3D room designs.</p>
      </aside>
    </div>
  );
}
