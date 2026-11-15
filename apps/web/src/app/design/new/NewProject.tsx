'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { PLAN_TEMPLATES, ROOM_TYPES } from '@gs/room-model';
import { useToast } from '@/components/toast';
import { Button, Card, cx, Field, Input, Select } from '@/components/ui';
import { api, upload, waitForJob } from '@/lib/api';

type Source = 'plan' | 'template' | 'room' | 'blank';

export function NewProject() {
  const router = useRouter();
  const sp = useSearchParams();
  const toast = useToast();
  const style = sp.get('style') ?? '';
  const clientId = sp.get('client') ?? undefined;
  const [source, setSource] = useState<Source>((sp.get('source') as Source) || 'plan');
  const [name, setName] = useState('My home');
  const [template, setTemplate] = useState(PLAN_TEMPLATES[0].slug);
  const [room, setRoom] = useState({ widthFt: '13', depthFt: '12', type: 'living', name: 'Living room' });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  async function create() {
    setBusy(true);
    try {
      const body: Record<string, unknown> = { name, source: source === 'plan' ? 'blank' : source, clientId };
      if (source === 'template') body.template = template;
      if (source === 'room') body.room = { width: Number(room.widthFt) * 30.48, depth: Number(room.depthFt) * 30.48, type: room.type, name: room.name };
      if (source === 'plan' && !file) throw new Error('Choose a floor plan image or PDF');
      const { project, designId } = await api<{ project: { id: string }; designId?: string }>('/api/projects', { body });
      if (source === 'plan' && file) {
        setStatus('Uploading plan…');
        const up = await upload(file, 'plans');
        setStatus('Finding walls, rooms, doors and windows…');
        const { job } = await api<{ job: { id: string } }>('/api/ai/jobs', { body: { kind: 'floorplan', fileUrl: up.url } });
        const out = await waitForJob<{ plan: unknown; note?: string; confidence: number }>(job.id, (s) => setStatus(s === 'RUNNING' ? 'Reading your plan…' : 'Queued…'));
        await api(`/api/projects/${project.id}`, { method: 'PATCH', body: { plan: out.plan, coverUrl: up.url } });
        if (out.note) toast(out.note, 'info');
      }
      if (designId) {
        router.push(`/design/${project.id}/d/${designId}`);
      } else {
        router.push(`/design/${project.id}${style ? `?style=${style}` : ''}`);
      }
    } catch (e) {
      toast((e as Error).message, 'bad');
      setStatus('');
    } finally {
      setBusy(false);
    }
  }

  const options: [Source, string, string][] = [
    ['plan', 'Upload floor plan', 'Image or PDF from your builder. AI finds walls, doors and windows; you check and fix.'],
    ['template', 'Use a template', 'Typical layouts to start from and adjust.'],
    ['room', 'Single room', 'Enter length and width. Good for one room makeovers.'],
    ['blank', 'Draw from scratch', 'Draw rooms on a grid; walls are created for you.'],
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map(([v, t, b]) => (
          <button key={v} onClick={() => setSource(v)} aria-pressed={source === v} className={cx('rounded-2xl border p-4 text-left', source === v ? 'border-ink ring-2 ring-ink' : 'border-line hover:border-ink-3')}>
            <div className="font-semibold">{t}</div>
            <div className="text-sm text-ink-3">{b}</div>
          </button>
        ))}
      </div>
      <Card className="flex flex-col gap-4 p-5">
        <Field label="Name this home">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        {source === 'plan' && (
          <Field label="Floor plan file" hint="JPG, PNG or PDF up to 25 MB. A clear, straight scan works best.">
            <input type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" />
          </Field>
        )}
        {source === 'template' && (
          <div className="grid gap-2 sm:grid-cols-3">
            {PLAN_TEMPLATES.map((t) => (
              <button key={t.slug} onClick={() => setTemplate(t.slug)} className={cx('rounded-xl border p-3 text-left text-sm', template === t.slug ? 'border-ink' : 'border-line')}>
                <div className="font-semibold">{t.name}</div>
                <div className="text-ink-4">{t.sqft} sq ft</div>
              </button>
            ))}
          </div>
        )}
        {source === 'room' && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="Room type">
              <Select value={room.type} onChange={(e) => setRoom({ ...room, type: e.target.value, name: ROOM_TYPES.find((t) => t.value === e.target.value)?.label ?? room.name })}>
                {ROOM_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Name">
              <Input value={room.name} onChange={(e) => setRoom({ ...room, name: e.target.value })} />
            </Field>
            <Field label="Length (ft)">
              <Input inputMode="decimal" value={room.widthFt} onChange={(e) => setRoom({ ...room, widthFt: e.target.value })} />
            </Field>
            <Field label="Width (ft)">
              <Input inputMode="decimal" value={room.depthFt} onChange={(e) => setRoom({ ...room, depthFt: e.target.value })} />
            </Field>
          </div>
        )}
        <div className="flex items-center gap-3">
          <Button size="lg" onClick={create} loading={busy}>
            Continue
          </Button>
          {status && <span className="text-sm text-ink-3">{status}</span>}
        </div>
      </Card>
    </div>
  );
}
