'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useToast } from '@/components/toast';
import { Button, Card, Field, Input, Modal, Select, StatusBadge, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { dateLabel, formatINR } from '@/lib/format';

interface ProjectRef {
  id: string;
  name: string;
  clientId?: string | null;
  designs: { id: string; name: string }[];
}

export function ProWorkspace({ clients, projects, proposals }: { clients: { id: string; name: string; phone: string | null; email: string | null; notes: string | null; projects: ProjectRef[] }[]; projects: ProjectRef[]; proposals: { id: string; title: string; status: string; feePaise: number; shareToken: string; project: string; createdAt: string }[] }) {
  const router = useRouter();
  const toast = useToast();
  const [addClient, setAddClient] = useState(false);
  const [c, setC] = useState({ name: '', phone: '', email: '', notes: '' });
  const [prop, setProp] = useState(false);
  const [pf, setPf] = useState({ projectId: projects[0]?.id ?? '', designIds: [] as string[], title: '', fee: '25000', notes: '' });
  const proj = projects.find((p) => p.id === pf.projectId);

  const run = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn();
      toast(msg, 'ok');
      router.refresh();
    } catch (e) {
      toast((e as Error).message, 'bad');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Clients</h2>
          <Button size="sm" onClick={() => setAddClient(true)}>
            Add client
          </Button>
        </div>
        {clients.map((cl) => (
          <div key={cl.id} className="rounded-xl border border-line p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold">{cl.name}</div>
                <div className="text-xs text-ink-4">{[cl.phone, cl.email].filter(Boolean).join(' · ')}</div>
                {cl.notes && <p className="mt-1 text-sm text-ink-3">{cl.notes}</p>}
              </div>
              <Link href={`/design/new?client=${cl.id}`} className="shrink-0 text-sm font-semibold text-brand">
                + Home
              </Link>
            </div>
            <div className="mt-2 flex flex-col gap-1">
              {cl.projects.map((p) => (
                <Link key={p.id} href={`/design/${p.id}`} className="text-sm">
                  🏠 {p.name} <span className="text-ink-4">· {p.designs.length} options</span>
                </Link>
              ))}
            </div>
          </div>
        ))}
        {!clients.length && <p className="text-sm text-ink-4">Add a client to keep their homes and options together.</p>}
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Proposals</h2>
          <Button size="sm" onClick={() => setProp(true)} disabled={!projects.length}>
            New proposal
          </Button>
        </div>
        {proposals.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-4 text-sm">
            <div>
              <div className="font-semibold">{p.title}</div>
              <div className="text-xs text-ink-4">
                {p.project} · fee {formatINR(p.feePaise)} · {dateLabel(p.createdAt)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={p.status} />
              {p.status === 'DRAFT' ? (
                <Button size="sm" onClick={() => run(() => api(`/api/pro/proposals/${p.id}`, { method: 'PATCH', body: { status: 'SENT' } }), 'Marked as sent. Share the link with your client.')}>
                  Send
                </Button>
              ) : (
                <button className="text-xs font-semibold text-brand" onClick={() => { navigator.clipboard?.writeText(`${location.origin}/p/${p.shareToken}`); toast('Client link copied', 'ok'); }}>
                  Copy link
                </button>
              )}
              <Link href={`/p/${p.shareToken}`} className="text-xs font-semibold text-ink-3 underline" target="_blank">
                Preview
              </Link>
            </div>
          </div>
        ))}
        {!proposals.length && <p className="text-sm text-ink-4">Bundle design options, the BOQ and your fee into one link your client can accept.</p>}
      </Card>

      <Modal open={addClient} onClose={() => setAddClient(false)} title="Add client">
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => api('/api/pro/clients', { body: { ...c, phone: c.phone || undefined, notes: c.notes || undefined } }), 'Client added').then(() => setAddClient(false));
          }}
        >
          <Field label="Name">
            <Input required value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} />
          </Field>
          <Field label="Phone">
            <Input value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} />
          </Field>
          <Field label="Email">
            <Input type="email" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} />
          </Field>
          <Field label="Notes (budget, must-haves)">
            <Textarea rows={3} value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} />
          </Field>
          <Button>Save client</Button>
        </form>
      </Modal>

      <Modal open={prop} onClose={() => setProp(false)} title="New proposal">
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => api('/api/pro/proposals', { body: { projectId: pf.projectId, designIds: pf.designIds, title: pf.title, feePaise: Math.round(Number(pf.fee) * 100), notes: pf.notes || undefined } }), 'Proposal created').then(() => setProp(false));
          }}
        >
          <Field label="Home">
            <Select value={pf.projectId} onChange={(e) => setPf({ ...pf, projectId: e.target.value, designIds: [] })}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1 text-[13px] font-semibold">Design options to include</legend>
            {proj?.designs.map((d) => (
              <label key={d.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={pf.designIds.includes(d.id)} onChange={(e) => setPf({ ...pf, designIds: e.target.checked ? [...pf.designIds, d.id] : pf.designIds.filter((x) => x !== d.id) })} />
                {d.name}
              </label>
            ))}
            {!proj?.designs.length && <span className="text-sm text-ink-4">This home has no designs yet.</span>}
          </fieldset>
          <Field label="Title">
            <Input required value={pf.title} onChange={(e) => setPf({ ...pf, title: e.target.value })} placeholder="Living room – two options" />
          </Field>
          <Field label="Design fee (₹)">
            <Input inputMode="numeric" value={pf.fee} onChange={(e) => setPf({ ...pf, fee: e.target.value })} />
          </Field>
          <Field label="Notes for the client">
            <Textarea rows={3} value={pf.notes} onChange={(e) => setPf({ ...pf, notes: e.target.value })} />
          </Field>
          <Button disabled={!pf.designIds.length}>Create proposal</Button>
        </form>
      </Modal>
    </div>
  );
}
