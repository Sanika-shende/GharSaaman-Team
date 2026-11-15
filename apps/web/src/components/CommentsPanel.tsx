'use client';

import { useEffect, useState } from 'react';
import type { SurfaceKey } from '@gs/room-model';
import { Button, Input, Textarea } from '@/components/ui';
import { api } from '@/lib/api';

interface C {
  id: string;
  authorName: string;
  body: string;
  surface: string | null;
  resolved: boolean;
  createdAt: string;
}

export function CommentsPanel({ designId, token, surfaceName, selectedSurface, guest }: { designId: string; token?: string; surfaceName?: (k: SurfaceKey) => string; selectedSurface?: SurfaceKey; guest?: boolean }) {
  const [list, setList] = useState<C[]>([]);
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const load = () => api<{ comments: C[] }>(`/api/designs/${designId}/comments${token ? `?token=${token}` : ''}`).then((r) => setList(r.comments));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [designId]);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        {list.map((c) => (
          <div key={c.id} className={`rounded-xl p-3 text-sm ${c.resolved ? 'bg-canvas text-ink-4' : 'border border-line'}`}>
            <div className="flex justify-between text-xs text-ink-4">
              <span className="font-semibold text-ink-2">{c.authorName}</span>
              <span>{new Date(c.createdAt).toLocaleDateString('en-IN')}</span>
            </div>
            {c.surface && <div className="text-xs text-brand">on {surfaceName ? surfaceName(c.surface as SurfaceKey) : c.surface.split(':')[0]}</div>}
            <p className="mt-1">{c.body}</p>
            {!guest && (
              <button className="mt-1 text-xs underline" onClick={async () => { await api(`/api/designs/${designId}/comments`, { method: 'PATCH', body: { commentId: c.id, resolved: !c.resolved } }); load(); }}>
                {c.resolved ? 'Reopen' : 'Resolve'}
              </button>
            )}
          </div>
        ))}
        {!list.length && <p className="text-sm text-ink-4">No comments yet.</p>}
      </div>
      <form
        className="flex flex-col gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          await api(`/api/designs/${designId}/comments`, { body: { body: text, surface: selectedSurface, token, authorName: name || undefined } });
          setText('');
          load();
        }}
      >
        {guest && <Input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />}
        <Textarea rows={3} required placeholder={selectedSurface && surfaceName ? `Comment on ${surfaceName(selectedSurface)}…` : 'Add a comment…'} value={text} onChange={(e) => setText(e.target.value)} />
        <Button className="w-fit">Post</Button>
      </form>
    </div>
  );
}
