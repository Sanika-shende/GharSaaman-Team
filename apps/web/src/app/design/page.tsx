import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import type { HomePlan } from '@gs/room-model';
import { Empty, LinkButton, PageTitle } from '@/components/ui';
import { dateLabel } from '@/lib/format';
import { db, schema } from '@/server/db';
import { currentUser } from '@/server/session';

export const metadata = { title: 'My designs' };
export const dynamic = 'force-dynamic';

export default async function DesignHub() {
  const u = await currentUser();
  if (!u) redirect('/login?next=/design');
  const projects = await db.query.projects.findMany({ where: eq(schema.projects.ownerId, u.id), with: { designs: true, client: true }, orderBy: desc(schema.projects.updatedAt) });
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageTitle title="My homes" sub="Each home has a floor plan. Pick a room and let AI design it, then edit one surface at a time." actions={<LinkButton href="/design/new">New design</LinkButton>} />
      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        {[
          ['/design/new?source=plan', 'Upload a floor plan', 'PDF or photo. We detect walls, doors and windows.'],
          ['/design/new?source=room', 'Just one room', 'Enter the size, we build the room in 3D.'],
          ['/studio', 'Restyle a room photo', 'AI Studio: new looks for an existing room.'],
        ].map(([h, t, b]) => (
          <Link key={h} href={h} className="rounded-2xl border border-line p-4 hover:border-ink">
            <div className="font-semibold">{t} →</div>
            <div className="text-sm text-ink-3">{b}</div>
          </Link>
        ))}
      </div>
      {projects.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const plan = JSON.parse(p.plan) as HomePlan;
            const cover = p.designs.find((d) => d.renderUrl)?.renderUrl ?? p.coverUrl;
            return (
              <Link key={p.id} href={`/design/${p.id}`} className="group overflow-hidden rounded-2xl border border-line hover:border-ink">
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cover} alt="" className="aspect-[16/10] w-full bg-canvas object-cover" />
                ) : (
                  <PlanThumb plan={plan} />
                )}
                <div className="p-4">
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-sm text-ink-3">
                    {plan.rooms.length} rooms · {p.designs.length} designs{p.client ? ` · for ${p.client.name}` : ''} · {dateLabel(p.updatedAt)}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <Empty title="No designs yet" body="Start from a floor plan, a template, or a single room." action={<LinkButton href="/design/new">Start designing</LinkButton>} />
      )}
    </div>
  );
}

function PlanThumb({ plan }: { plan: HomePlan }) {
  const walls = plan?.walls ?? [];
  const rooms = plan?.rooms ?? [];
  const pts = walls.flatMap((w) => [w.a, w.b]);
  if (!pts.length) return <div className="aspect-[16/10] w-full bg-canvas" />;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const [x0, y0, x1, y1] = [Math.min(...xs) - 50, Math.min(...ys) - 50, Math.max(...xs) + 50, Math.max(...ys) + 50];
  return (
    <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} className="aspect-[16/10] w-full bg-canvas">
      {rooms.map((r) => (
        <polygon key={r.id} points={(r.polygon ?? []).map((p) => `${p.x},${p.y}`).join(' ')} fill="#fff" />
      ))}
      {walls.map((w) => (
        <line key={w.id} x1={w.a.x} y1={w.a.y} x2={w.b.x} y2={w.b.y} stroke="#344054" strokeWidth={12} />
      ))}
    </svg>
  );
}
