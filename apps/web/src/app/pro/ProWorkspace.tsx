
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

export function ProWorkspace({
  clients,
  projects,
  proposals,
}: {
  clients: {
    id: string;
    name: string;
    phone: string | null;
    email: string | null;
    notes: string | null;
    projects: ProjectRef[];
  }[];
  projects: ProjectRef[];
  proposals: {
    id: string;
    title: string;
    status: string;
    feePaise: number;
    shareToken: string;
    project: string;
    createdAt: string;
  }[];
}) {
  const router = useRouter();
  const toast = useToast();

  const [addClient, setAddClient] = useState(false);
  const [c, setC] = useState({
    name: '',
    phone: '',
    email: '',
    notes: '',
  });

  const [prop, setProp] = useState(false);
  const [pf, setPf] = useState({
    projectId: projects[0]?.id ?? '',
    designIds: [] as string[],
    title: '',
    fee: '25000',
    notes: '',
  });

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

  const panelClass =
    'flex flex-col gap-5 rounded-3xl border border-[#DCE8DF] bg-white p-6 shadow-sm';

  return (
    <div className="space-y-10">

      {/* WORKSPACE INTRO */}
      <section className="rounded-3xl bg-[#173D2B] px-7 py-9 text-white shadow-lg sm:px-10 sm:py-12">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C5D8CA]">
          GharSaaman Studio
        </p>

        <h2 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">
          Your Professional Workspace
        </h2>

        <p className="mt-4 max-w-2xl text-sm leading-7 text-white/80 sm:text-base">
          Manage your clients, organize their home projects and
          create beautiful design proposals, all in one place.
        </p>

        <div className="mt-7 flex flex-wrap gap-3 text-sm font-semibold">
          <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2">
            {clients.length} Clients
          </span>
          <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2">
            {projects.length} Projects
          </span>
          <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2">
            {proposals.length} Proposals
          </span>
        </div>
      </section>

      {/* CLIENTS AND PROPOSALS */}
      <div className="grid gap-7 lg:grid-cols-2">

        {/* CLIENTS */}
        <Card className={panelClass}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#668875]">
                Your People
              </p>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-[#173D2B]">
                Clients
              </h2>
            </div>

            <Button
              size="sm"
              className="!rounded-xl !bg-[#173D2B] !text-white hover:!bg-[#28563D]"
              onClick={() => setAddClient(true)}
            >
              + Add client
            </Button>
          </div>

          <p className="text-sm leading-6 text-gray-600">
            Keep client details, home projects and design options together.
          </p>

          <div className="space-y-3">
            {clients.map((cl) => (
              <div
                key={cl.id}
                className="rounded-2xl border border-[#DCE8DF] bg-[#F8FAF7] p-5 transition hover:border-[#668875] hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-[#173D2B]">
                      {cl.name}
                    </div>

                    <div className="mt-1 text-xs leading-6 text-gray-500">
                      {[cl.phone, cl.email].filter(Boolean).join(' · ')}
                    </div>

                    {cl.notes && (
                      <p className="mt-2 text-sm leading-6 text-gray-600">
                        {cl.notes}
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/design/new?client=${cl.id}`}
                    className="shrink-0 rounded-lg bg-[#EAF1EC] px-3 py-2 text-xs font-bold text-[#173D2B] transition hover:bg-[#173D2B] hover:text-white"
                  >
                    + Home
                  </Link>
                </div>

                {cl.projects.length > 0 && (
                  <div className="mt-4 border-t border-[#DCE8DF] pt-3">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#668875]">
                      Home Projects
                    </p>

                    <div className="flex flex-col gap-2">
                      {cl.projects.map((p) => (
                        <Link
                          key={p.id}
                          href={`/design/${p.id}`}
                          className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm text-[#173D2B] transition hover:bg-[#EAF1EC]"
                        >
                          <span>⌂ {p.name}</span>
                          <span className="text-xs text-gray-500">
                            {p.designs.length} options →
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {!clients.length && (
            <div className="rounded-2xl bg-[#F4F7F2] px-5 py-10 text-center">
              <div className="text-4xl text-[#668875]">♙</div>
              <h3 className="mt-3 font-bold text-[#173D2B]">
                No clients yet
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Add your first client to start organizing home projects.
              </p>
            </div>
          )}
        </Card>

        {/* PROPOSALS */}
        <Card className={panelClass}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#668875]">
                Design Offers
              </p>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-[#173D2B]">
                Proposals
              </h2>
            </div>

            <Button
              size="sm"
              disabled={!projects.length}
              className="!rounded-xl !bg-[#173D2B] !text-white hover:!bg-[#28563D]"
              onClick={() => setProp(true)}
            >
              + New proposal
            </Button>
          </div>

          <p className="text-sm leading-6 text-gray-600">
            Share design options, project details and your professional fee.
          </p>

          <div className="space-y-3">
            {proposals.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-[#DCE8DF] bg-[#F8FAF7] p-5 transition hover:border-[#668875] hover:shadow-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#173D2B]">
                      {p.title}
                    </h3>

                    <p className="mt-2 text-xs leading-6 text-gray-500">
                      {p.project}
                    </p>

                    <p className="text-xs text-gray-500">
                      Fee: {formatINR(p.feePaise)}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {dateLabel(p.createdAt)}
                    </p>
                  </div>

                  <StatusBadge status={p.status} />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#DCE8DF] pt-4">
                  {p.status === 'DRAFT' ? (
                    <Button
                      size="sm"
                      className="!rounded-lg !bg-[#173D2B] !text-white hover:!bg-[#28563D]"
                      onClick={() =>
                        run(
                          () =>
                            api(`/api/pro/proposals/${p.id}`, {
                              method: 'PATCH',
                              body: { status: 'SENT' },
                            }),
                          'Marked as sent. Share the link with your client.',
                        )
                      }
                    >
                      Send proposal
                    </Button>
                  ) : (
                    <button
                      className="rounded-lg bg-[#EAF1EC] px-3 py-2 text-xs font-bold text-[#173D2B] transition hover:bg-[#DCE8DF]"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          `${location.origin}/p/${p.shareToken}`,
                        );
                        toast('Client link copied', 'ok');
                      }}
                    >
                      Copy client link
                    </button>
                  )}

                  <Link
                    href={`/p/${p.shareToken}`}
                    className="rounded-lg border border-[#DCE8DF] px-3 py-2 text-xs font-bold text-[#28563D] transition hover:bg-[#EAF1EC]"
                    target="_blank"
                  >
                    Preview →
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {!proposals.length && (
            <div className="rounded-2xl bg-[#F4F7F2] px-5 py-10 text-center">
              <div className="text-4xl text-[#668875]">✧</div>
              <h3 className="mt-3 font-bold text-[#173D2B]">
                No proposals yet
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Create your first proposal and share it with a client.
              </p>
            </div>
          )}
        </Card>
      </div>

      {/* ADD CLIENT MODAL */}
      <Modal
        open={addClient}
        onClose={() => setAddClient(false)}
        title="Add client"
      >
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () =>
                api('/api/pro/clients', {
                  body: {
                    ...c,
                    phone: c.phone || undefined,
                    notes: c.notes || undefined,
                  },
                }),
              'Client added',
            ).then(() => setAddClient(false));
          }}
        >
          <Field label="Name">
            <Input
              required
              value={c.name}
              onChange={(e) => setC({ ...c, name: e.target.value })}
            />
          </Field>

          <Field label="Phone">
            <Input
              value={c.phone}
              onChange={(e) => setC({ ...c, phone: e.target.value })}
            />
          </Field>

          <Field label="Email">
            <Input
              type="email"
              value={c.email}
              onChange={(e) => setC({ ...c, email: e.target.value })}
            />
          </Field>

          <Field label="Notes (budget, must-haves)">
            <Textarea
              rows={3}
              value={c.notes}
              onChange={(e) => setC({ ...c, notes: e.target.value })}
            />
          </Field>

          <Button className="!rounded-xl !bg-[#173D2B] !text-white hover:!bg-[#28563D]">
            Save client
          </Button>
        </form>
      </Modal>

      {/* NEW PROPOSAL MODAL */}
      <Modal
        open={prop}
        onClose={() => setProp(false)}
        title="New proposal"
      >
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () =>
                api('/api/pro/proposals', {
                  body: {
                    projectId: pf.projectId,
                    designIds: pf.designIds,
                    title: pf.title,
                    feePaise: Math.round(Number(pf.fee) * 100),
                    notes: pf.notes || undefined,
                  },
                }),
              'Proposal created',
            ).then(() => setProp(false));
          }}
        >
          <Field label="Home">
            <Select
              value={pf.projectId}
              onChange={(e) =>
                setPf({
                  ...pf,
                  projectId: e.target.value,
                  designIds: [],
                })
              }
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>

          <fieldset className="flex flex-col gap-2 rounded-xl border border-[#DCE8DF] bg-[#F8FAF7] p-4">
            <legend className="mb-1 text-sm font-bold text-[#173D2B]">
              Design options to include
            </legend>

            {proj?.designs.map((d) => (
              <label
                key={d.id}
                className="flex items-center gap-3 rounded-lg p-2 text-sm text-[#173D2B] hover:bg-[#EAF1EC]"
              >
                <input
                  type="checkbox"
                  className="accent-[#173D2B]"
                  checked={pf.designIds.includes(d.id)}
                  onChange={(e) =>
                    setPf({
                      ...pf,
                      designIds: e.target.checked
                        ? [...pf.designIds, d.id]
                        : pf.designIds.filter((x) => x !== d.id),
                    })
                  }
                />
                {d.name}
              </label>
            ))}

            {!proj?.designs.length && (
              <span className="text-sm text-gray-500">
                This home has no designs yet.
              </span>
            )}
          </fieldset>

          <Field label="Title">
            <Input
              required
              value={pf.title}
              onChange={(e) => setPf({ ...pf, title: e.target.value })}
              placeholder="Living room – two options"
            />
          </Field>

          <Field label="Design fee (₹)">
            <Input
              inputMode="numeric"
              value={pf.fee}
              onChange={(e) => setPf({ ...pf, fee: e.target.value })}
            />
          </Field>

          <Field label="Notes for the client">
            <Textarea
              rows={3}
              value={pf.notes}
              onChange={(e) => setPf({ ...pf, notes: e.target.value })}
            />
          </Field>

          <Button
            disabled={!pf.designIds.length}
            className="!rounded-xl !bg-[#173D2B] !text-white hover:!bg-[#28563D]"
          >
            Create proposal
          </Button>
        </form>
      </Modal>
    </div>
  );
}
