'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/toast';
import { Badge, Button, Field, Input, Stars, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { dateLabel } from '@/lib/format';

interface R {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  author: string;
  verified: boolean;
  createdAt: string;
}

export function Reviews({ productId, loggedIn }: { productId: string; loggedIn: boolean }) {
  const toast = useToast();
  const [list, setList] = useState<R[]>([]);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const load = () => api<{ reviews: R[] }>(`/api/products/${productId}/reviews`).then((r) => setList(r.reviews));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = await api<{ verified: boolean }>(`/api/products/${productId}/reviews`, { body: { rating, title: title || undefined, body: text } });
      toast(r.verified ? 'Thanks! Marked as a verified purchase.' : 'Thanks for the review', 'ok');
      setOpen(false);
      setText('');
      setTitle('');
      load();
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  }

  return (
    <section id="reviews" className="mt-12 max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-xl font-extrabold">Reviews</h2>
        {loggedIn ? (
          <Button variant="secondary" size="sm" onClick={() => setOpen(!open)}>
            Write a review
          </Button>
        ) : (
          <a href={`/login?next=${encodeURIComponent(typeof window !== 'undefined' ? location.pathname : '/')}`} className="text-sm font-semibold text-brand">
            Log in to review
          </a>
        )}
      </div>
      {open && (
        <form onSubmit={submit} className="mb-6 flex flex-col gap-3 rounded-2xl border border-line p-4">
          <div className="flex gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((i) => (
              <button type="button" key={i} role="radio" aria-checked={rating === i} onClick={() => setRating(i)} className={`text-2xl ${i <= rating ? 'text-[#F59E0B]' : 'text-line-2'}`}>
                ★
              </button>
            ))}
          </div>
          <Field label="Title (optional)">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Your review">
            <Textarea rows={4} required value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <Button className="w-fit">Post review</Button>
        </form>
      )}
      <div className="flex flex-col divide-y divide-line">
        {list.map((r) => (
          <div key={r.id} className="py-4">
            <div className="flex items-center gap-2">
              <Stars value={r.rating} />
              {r.verified && <Badge tone="ok">Verified purchase</Badge>}
            </div>
            {r.title && <div className="mt-1 font-semibold">{r.title}</div>}
            <p className="mt-1 text-sm text-ink-2">{r.body}</p>
            <div className="mt-1 text-xs text-ink-4">
              {r.author} · {dateLabel(r.createdAt)}
            </div>
          </div>
        ))}
        {!list.length && <p className="text-sm text-ink-4">No reviews yet.</p>}
      </div>
    </section>
  );
}
