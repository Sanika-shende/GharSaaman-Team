
'use client';

import Link from 'next/link';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import type { PointerEvent } from 'react';

import { ROOM_TYPES, STYLES } from '@gs/room-model';
import { useToast } from '@/components/toast';
import { Button, cx, Field, Select, Tabs, Textarea } from '@/components/ui';
import { api, upload, waitForJob } from '@/lib/api';

type Mode = 'redesign' | 'inpaint' | 'stage';
type DesignScope = 'room' | 'multiple' | 'home' | 'floorplan';

export function Studio() {
  const toast = useToast();

  const [scope, setScope] = useState<DesignScope | null>(null);
  const [started, setStarted] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('redesign');
  const [style, setStyle] = useState(STYLES[0].slug);
  const [roomType, setRoomType] = useState('living');
  const [prompt, setPrompt] = useState('');
  const [strength, setStrength] = useState(0.6);
  const [count, setCount] = useState(3);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [results, setResults] = useState<string[]>([]);
  const [note, setNote] = useState<string>();
  const [compare, setCompare] = useState<string | null>(null);
  const [aiOnline, setAiOnline] = useState<boolean | null>(null);

  const mask = useRef<MaskHandle>(null);

  useEffect(() => {
    api<{ ok: boolean }>('/api/ai/health')
      .then((r) => setAiOnline(r.ok))
      .catch(() => setAiOnline(false));
  }, []);

  function pick(f: File | undefined) {
    if (!f) return;

    if (!f.type.startsWith('image/')) {
      return toast('Choose a photo (JPG or PNG)', 'bad');
    }

    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResults([]);
    setNote(undefined);
  }

  function goBack() {
    setStarted(false);
    setScope(null);
  }

  async function generate() {
    if (!file) return;

    setBusy(true);
    setResults([]);

    try {
      setStatus('Uploading…');

      const up = await upload(file, 'studio');

      let maskUrl: string | undefined;

      if (mode === 'inpaint') {
        const blob = await mask.current?.export();

        if (!blob) {
          throw new Error('Paint over the area you want to change');
        }

        maskUrl = (
          await upload(
            new File([blob], 'mask.png', { type: 'image/png' }),
            'studio',
          )
        ).url;
      }

      const { job } = await api<{ job: { id: string } }>('/api/ai/jobs', {
        body: {
          kind: mode,
          imageUrl: up.url,
          maskUrl,
          style,
          prompt: prompt || undefined,
          roomType,
          strength,
          count,
        },
      });

      const out = await waitForJob<{
        images: string[];
        note?: string;
      }>(job.id, (s) =>
        setStatus(
          s === 'RUNNING'
            ? 'Designing… this takes 10–40 seconds'
            : 'Waiting in queue…',
        ),
      );

      setResults(out.images);
      setNote(out.note);
      setStatus('');
    } catch (e) {
      toast((e as Error).message, 'bad');
      setStatus('');
    } finally {
      setBusy(false);
    }
  }

  // Starting screen
  if (!started) {
    const choices = [
      {
        value: 'room',
        icon: '🛋️',
        title: 'One Room',
        description:
          'Redesign a living room, bedroom, kitchen or any single space.',
      },
      {
        value: 'multiple',
        icon: '🏠',
        title: 'Multiple Rooms',
        description: 'Choose and design multiple rooms in your home.',
      },
      {
        value: 'home',
        icon: '🏡',
        title: 'Entire Home',
        description: 'Plan the interior design of your complete home.',
      },
      {
        value: 'floorplan',
        icon: '📐',
        title: 'Upload Floor Plan',
        description:
          'Start with your home floor plan and identify its rooms.',
      },
    ];

    return (
      <section className="mx-auto max-w-4xl py-4">
        <div className="mb-8 text-center">
          <span className="mb-3 inline-block rounded-full bg-brand-soft px-4 py-1.5 text-xs font-bold text-brand-dark">
            GHARSAAMAN AI STUDIO
          </span>

          <h2 className="font-display text-3xl font-extrabold">
            What would you like to design?
          </h2>

          <p className="mt-3 text-sm text-ink-3">
            Choose your project type to get started with your home design.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {choices.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setScope(item.value as DesignScope)}
              className={cx(
                'group rounded-2xl border p-6 text-left transition-all duration-200',
                'hover:-translate-y-0.5 hover:border-brand hover:shadow-md',
                scope === item.value
                  ? 'border-brand bg-brand-soft shadow-sm'
                  : 'border-line bg-white',
              )}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-canvas text-3xl">
                {item.icon}
              </span>

              <h3 className="mt-4 font-display text-xl font-bold">
                {item.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-ink-3">
                {item.description}
              </p>

              <span
                className={cx(
                  'mt-5 inline-block text-sm font-semibold',
                  scope === item.value ? 'text-brand' : 'text-ink-3',
                )}
              >
                {scope === item.value
                  ? 'Selected ✓'
                  : 'Select this option →'}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <Button
            size="lg"
            disabled={!scope}
            onClick={() => setStarted(true)}
          >
            Continue
          </Button>
        </div>
      </section>
    );
  }

  // Floor plan route for multiple rooms and entire home
  if (scope !== 'room') {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-line bg-white p-6 sm:p-8">
        <button
          type="button"
          onClick={goBack}
          className="mb-6 text-sm font-semibold text-ink-3 hover:text-brand"
        >
          ← Back to project selection
        </button>

        <div className="text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-4xl">
            📐
          </span>

          <h2 className="mt-5 font-display text-2xl font-bold">
            {scope === 'multiple'
              ? 'Design Multiple Rooms'
              : scope === 'home'
                ? 'Design Your Entire Home'
                : 'Upload Your Floor Plan'}
          </h2>

          <p className="mt-3 text-sm leading-6 text-ink-3">
            Start by uploading your home floor plan. You can use it as the
            starting point for identifying rooms and planning your design.
          </p>
        </div>

        <div className="mt-6 rounded-xl bg-canvas p-4">
          <h3 className="text-sm font-bold">What happens next?</h3>

          <ol className="mt-3 space-y-3 text-sm text-ink-2">
            <li>01. Upload your floor plan.</li>
            <li>02. Let AI analyse the floor plan.</li>
            <li>03. Review the detected rooms and layout.</li>
            <li>04. Continue to the Design Studio.</li>
          </ol>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/design/new?source=plan"
            className="flex flex-1 items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Continue to Floor Plan Upload
          </Link>

          <Button onClick={goBack}>
            Go Back
          </Button>
        </div> 

        <p className="mt-4 text-center text-xs text-ink-4">
          Floor-plan-based room detection is available. Automatic AI
          generation for every detected room still needs to be connected.
        </p>
      </section>
    );
  }

  // Existing one-room AI Studio
  return (
    <div className="flex flex-col gap-5">
      <button
        type="button"
        onClick={goBack}
        className="w-fit text-sm font-semibold text-ink-3 hover:text-brand"
      >
        ← Back to project selection
      </button>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-4">
          {!preview ? (
            <label
              className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line-2 bg-canvas text-center"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                pick(e.dataTransfer.files[0]);
              }}
            >
              <span className="text-4xl">📷</span>

              <span className="font-display text-lg font-bold">
                Drop a room photo here
              </span>

              <span className="text-sm text-ink-3">
                or tap to take / choose one. Landscape, in daylight, works
                best.
              </span>

              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => pick(e.target.files?.[0])}
              />
            </label>
          ) : mode === 'inpaint' ? (
            <MaskCanvas ref={mask} src={preview} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="Your room"
              className="w-full rounded-2xl object-contain"
            />
          )}

          {preview && (
            <button
              type="button"
              className="w-fit text-sm text-ink-3 underline"
              onClick={() => {
                URL.revokeObjectURL(preview);
                setPreview(null);
                setFile(null);
                setResults([]);
                setNote(undefined);
              }}
            >
              Use a different photo
            </button>
          )}

          {status && (
            <div className="rounded-xl bg-brand-soft p-3 text-sm font-semibold text-brand-dark">
              {status}
            </div>
          )}

          {results.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="font-display text-xl font-bold">Results</h2>

              {note && (
                <div className="rounded-xl bg-[#FFFAEB] p-3 text-xs text-warn">
                  {note}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {results.map((r, i) => (
                  <div key={r} className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setCompare(r)}
                      className="overflow-hidden rounded-2xl"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={r}
                        alt={`Option ${i + 1}`}
                        className="aspect-[4/3] w-full object-cover"
                      />
                    </button>

                    <div className="flex gap-3 text-sm">
                      <button
                        type="button"
                        className="font-semibold text-brand"
                        onClick={() => setCompare(r)}
                      >
                        Compare
                      </button>

                      <a
                        className="font-semibold text-ink-2"
                        href={r}
                        download={`gharsaaman-option-${i + 1}`}
                      >
                        Download
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 rounded-2xl border border-line p-4">
                <span className="w-full text-sm font-semibold">
                  Like it? Make it real.
                </span>

                <Link
                  href={`/shop/search?style=${style}`}
                  className="rounded-[10px] bg-ink px-4 py-2 text-sm font-semibold text-white"
                >
                  Shop this style
                </Link>

                <Link
                  href={`/design/new?style=${style}&source=room`}
                  className="rounded-[10px] border border-line-2 px-4 py-2 text-sm font-semibold"
                >
                  Build it in 3D with exact quantities
                </Link>
              </div>
            </div>
          )}
        </div>

        <aside className="flex h-fit flex-col gap-5 rounded-2xl border border-line p-5 lg:sticky lg:top-20">
          {aiOnline === false && (
            <div className="rounded-lg bg-[#FFFAEB] p-2 text-xs text-warn">
              AI service is offline: you will get quick colour previews. Start
              services/ai for full results.
            </div>
          )}

          <Tabs<Mode>
            value={mode}
            onChange={setMode}
            tabs={[
              { value: 'redesign', label: 'Restyle room' },
              { value: 'inpaint', label: 'Edit an area' },
              { value: 'stage', label: 'Furnish empty' },
            ]}
          />

          <p className="text-xs text-ink-4">
            {mode === 'redesign'
              ? 'Keeps walls, windows and layout; changes finishes and furniture.'
              : mode === 'inpaint'
                ? 'Paint over the wall, sofa or floor to change, then describe what you want there.'
                : 'For empty or under-construction rooms: adds furniture and decor.'}
          </p>

          <Field label="Room">
            <Select
              value={roomType}
              onChange={(e) => setRoomType(e.target.value)}
            >
              {ROOM_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          </Field>

          {/* Interior Style Cards */}
          <div>
            <div className="mb-3">
              <div className="text-[13px] font-semibold text-ink-2">
                Choose Your Interior Style
              </div>

              <p className="mt-1 text-xs text-ink-3">
                Select a look that matches your dream home.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {STYLES.map((s) => {
                const slug = s.slug.toLowerCase();

                const image = slug.includes('japandi')
                  ? '/img/style-japandi.jpg'
                  : slug.includes('luxe')
                    ? '/img/style-luxe.jpg'
                    : slug.includes('modern-indian')
                      ? '/img/style-modern-indian.jpg'
                      : '/img/hero-day.jpg';

                return (
                  <button
                    key={s.slug}
                    type="button"
                    onClick={() => setStyle(s.slug)}
                    className={cx(
                      'overflow-hidden rounded-xl border-2 text-left transition',
                      style === s.slug
                        ? 'border-brand bg-brand-soft'
                        : 'border-line hover:border-brand',
                    )}
                  >
                    <div className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image}
                        alt={s.name}
                        className="aspect-[4/3] w-full object-cover"
                      />

                      {style === s.slug && (
                        <span className="absolute right-2 top-2 rounded-full bg-brand px-2 py-1 text-xs font-bold text-white">
                          ✓ Selected
                        </span>
                      )}
                    </div>

                    <div className="p-2">
                      <p className="text-sm font-semibold">{s.name}</p>

                      <div className="mt-2 flex h-2 overflow-hidden rounded-full">
                        {s.palette.slice(0, 4).map((c) => (
                          <span
                            key={c}
                            className="flex-1"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <Field
            label={
              mode === 'inpaint'
                ? 'What should go in the painted area?'
                : 'Anything specific? (optional)'
            }
          >
            <Textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                mode === 'inpaint'
                  ? 'walnut fluted louvers with a floating TV unit'
                  : 'sage green walls, brass lamp, keep the window'
              }
            />
          </Field>

          {mode === 'redesign' && (
            <Field label={`How much to change: ${Math.round(strength * 100)}%`}>
              <input
                type="range"
                min={0.3}
                max={0.9}
                step={0.05}
                value={strength}
                onChange={(e) => setStrength(Number(e.target.value))}
              />
            </Field>
          )}

          <Field label="Options">
            <Select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </Field>

          <Button
            size="lg"
            onClick={generate}
            loading={busy}
            disabled={!file || busy}
          >
            Generate
          </Button>
        </aside>

        {compare && preview && (
          <Compare
            before={preview}
            after={compare}
            onClose={() => setCompare(null)}
          />
        )}
      </div>
    </div>
  );
}

function Compare({
  before,
  after,
  onClose,
}: {
  before: string;
  after: string;
  onClose: () => void;
}) {
  const [x, setX] = useState(50);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/85 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl select-none overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={after} alt="After" className="block w-full" />

        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={before}
            alt="Before"
            className="block h-full w-full object-cover"
          />
        </div>

        <div
          className="absolute inset-y-0 w-0.5 bg-white"
          style={{ left: `${x}%` }}
        />

        <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2 py-1 text-xs font-bold text-white">
          Before
        </span>

        <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-1 text-xs font-bold text-white">
          After
        </span>

        <input
          aria-label="Compare"
          type="range"
          min={0}
          max={100}
          value={x}
          onChange={(e) => setX(Number(e.target.value))}
          className="absolute inset-x-4 bottom-4"
        />
      </div>

      <button
        type="button"
        onClick={onClose}
        className="rounded-full bg-white px-4 py-2 text-sm font-semibold"
      >
        Close
      </button>
    </div>
  );
}

interface MaskHandle {
  export: () => Promise<Blob | null>;
}

const MaskCanvas = forwardRef<MaskHandle, { src: string }>(
  function MaskCanvas({ src }, ref) {
    const img = useRef<HTMLImageElement>(null);
    const cv = useRef<HTMLCanvasElement>(null);

    const [brush, setBrush] = useState(40);

    const drawing = useRef(false);
    const painted = useRef(false);

    const size = () => {
      const i = img.current!;
      const c = cv.current!;

      c.width = i.naturalWidth;
      c.height = i.naturalHeight;
    };

    useImperativeHandle(ref, () => ({
      export: async () => {
        if (!painted.current) return null;

        const c = cv.current!;
        const out = document.createElement('canvas');

        out.width = c.width;
        out.height = c.height;

        const g = out.getContext('2d')!;

        g.fillStyle = '#000';
        g.fillRect(0, 0, out.width, out.height);

        const src = c
          .getContext('2d')!
          .getImageData(0, 0, c.width, c.height);

        const dst = g.getImageData(0, 0, out.width, out.height);

        for (let i = 0; i < src.data.length; i += 4) {
          if (src.data[i + 3] > 10) {
            dst.data[i] = 255;
            dst.data[i + 1] = 255;
            dst.data[i + 2] = 255;
          }
        }

        g.putImageData(dst, 0, 0);

        return new Promise((resolve) => {
          out.toBlob((blob) => resolve(blob), 'image/png');
        });
      },
    }));

    const paint = (e: PointerEvent<HTMLCanvasElement>) => {
      if (!drawing.current) return;

      const c = cv.current!;
      const r = c.getBoundingClientRect();
      const k = c.width / r.width;
      const g = c.getContext('2d')!;

      g.fillStyle = 'rgba(185,61,18,0.55)';
      g.beginPath();

      g.arc(
        (e.clientX - r.left) * k,
        (e.clientY - r.top) * k,
        brush * k,
        0,
        Math.PI * 2,
      );

      g.fill();
      painted.current = true;
    };

    return (
      <div className="flex flex-col gap-2">
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={img}
            src={src}
            alt="Your room"
            className="block w-full rounded-2xl"
            onLoad={size}
          />

          <canvas
            ref={cv}
            className="absolute inset-0 h-full w-full touch-none rounded-2xl"
            style={{ cursor: 'crosshair' }}
            onPointerDown={(e) => {
              drawing.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              paint(e);
            }}
            onPointerMove={paint}
            onPointerUp={() => {
              drawing.current = false;
            }}
            onPointerCancel={() => {
              drawing.current = false;
            }}
          />
        </div>

        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-2">
            Brush
            <input
              type="range"
              min={10}
              max={120}
              value={brush}
              onChange={(e) => setBrush(Number(e.target.value))}
            />
          </label>

          <button
            type="button"
            className="text-ink-3 underline"
            onClick={() => {
              const c = cv.current!;

              c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
              painted.current = false;
            }}
          >
            Clear
          </button>
        </div>
      </div>
    );
  },
);
