import Link from 'next/link';
import { eq, inArray } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import type { HomePlan, RoomDesign } from '@gs/room-model';
import { formatINR } from '@/lib/format';
import { db, schema } from '@/server/db';
import { designBoq } from '@/server/designs';
import { json } from '@/server/http';
import { Decision } from './Decision';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Proposal' };

export default async function ProposalPage({ params }: { params: { token: string } }) {
  const p = await db.query.proposals.findFirst({ where: eq(schema.proposals.shareToken, params.token), with: { project: true, designer: true } });
  if (!p) notFound();
  const ids = json<string[]>(p.designIds, []);
  const designs = ids.length ? await db.select().from(schema.designs).where(inArray(schema.designs.id, ids)) : [];
  const plan = json<HomePlan>(p.project.plan, { version: 1, walls: [], rooms: [] });
  const options = await Promise.all(designs.map(async (d) => ({ d, boq: (await designBoq(plan, json<RoomDesign>(d.scene, {} as RoomDesign))).boq })));
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="text-sm font-semibold text-brand">Proposal from {p.designer.name ?? 'your designer'}</div>
      <h1 className="font-display text-3xl font-extrabold">{p.title}</h1>
      <p className="mt-1 text-sm text-ink-3">{p.project.name}</p>
      {p.notes && <p className="mt-4 whitespace-pre-line rounded-2xl bg-canvas p-4 text-sm">{p.notes}</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {options.map(({ d, boq }) => (
          <div key={d.id} className="overflow-hidden rounded-2xl border border-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.renderUrl ?? '/img/hero-day.jpg'} alt="" className="aspect-[16/10] w-full object-cover" />
            <div className="p-4">
              <div className="font-semibold">{d.name}</div>
              <div className="text-sm text-ink-3">
                Materials {formatINR(boq.materialsPaise)} · Installation {formatINR(boq.labourPaise)}
              </div>
              <div className="mt-1 font-display text-xl font-extrabold">{formatINR(boq.totalPaise)}</div>
              {d.shareToken && (
                <Link href={`/share/${d.shareToken}`} className="mt-2 inline-block text-sm font-semibold text-brand">
                  Open in 3D →
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink p-5 text-white">
        <div>
          <div className="text-xs text-white/60">Design fee</div>
          <div className="font-display text-2xl font-extrabold">{formatINR(p.feePaise)}</div>
        </div>
        <Decision token={params.token} status={p.status} />
      </div>
    </div>
  );
}
