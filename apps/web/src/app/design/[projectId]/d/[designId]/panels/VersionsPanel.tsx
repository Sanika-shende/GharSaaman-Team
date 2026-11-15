'use client';

import { useEffect, useState } from 'react';
import type { RoomDesign } from '@gs/room-model';
import { useToast } from '@/components/toast';
import { Button, Input } from '@/components/ui';
import { api } from '@/lib/api';
import type { EditorCtx } from '../Editor';

interface Snap {
  id: string;
  version: number;
  label: string | null;
  createdAt: string;
  scene: RoomDesign;
}

export function VersionsPanel({ ctx }: { ctx: EditorCtx }) {
  const toast = useToast();
  const [list, setList] = useState<Snap[] | null>(null);
  const [label, setLabel] = useState('');
  const load = () => api<{ snapshots: Snap[] }>(`/api/designs/${ctx.designId}/snapshots`).then((r) => setList(r.snapshots));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          await new Promise((r) => setTimeout(r, 1100)); // let autosave flush
          await api(`/api/designs/${ctx.designId}/snapshots`, { body: { label: label || 'Saved version' } });
          setLabel('');
          toast('Version saved', 'ok');
          load();
        }}
      >
        <Input placeholder="Name this version, e.g. Option A" value={label} onChange={(e) => setLabel(e.target.value)} />
        <Button>Save</Button>
      </form>
      <div className="flex flex-col divide-y divide-line rounded-xl border border-line">
        {list?.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-2 p-3 text-sm">
            <div>
              <div className="font-semibold">{s.label}</div>
              <div className="text-xs text-ink-4">
                v{s.version} · {new Date(s.createdAt).toLocaleString('en-IN')} · {s.scene.items.length} items
              </div>
            </div>
            <Button size="sm" variant="secondary" onClick={() => { ctx.commit(s.scene); toast(`Restored “${s.label}”. Undo to go back.`, 'ok'); }}>
              Restore
            </Button>
          </div>
        ))}
        {list && !list.length && <div className="p-4 text-sm text-ink-4">No saved versions yet. Save one before trying big changes.</div>}
      </div>
    </div>
  );
}
