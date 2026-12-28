
import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import type { HomePlan } from '@gs/room-model';
import { dateLabel } from '@/lib/format';
import { db, schema } from '@/server/db';
import { currentUser } from '@/server/session';

export const metadata = { title: 'My designs' };
export const dynamic = 'force-dynamic';

const designOptions = [
  {
    number: '01',
    title: 'Upload a floor plan',
    description: 'PDF or photo. We detect walls, doors and windows.',
    href: '/design/new?source=plan',
    label: 'Start with a floor plan',
    symbol: '⌂',
  },
  {
    number: '02',
    title: 'Design one room',
    description: 'Enter your room dimensions and build it in 3D.',
    href: '/design/new?source=room',
    label: 'Create a room',
    symbol: '▧',
  },
  {
    number: '03',
    title: 'Restyle a room photo',
    description: 'Give an existing room a fresh interior look with AI.',
    href: '/studio',
    label: 'Explore AI Studio',
    symbol: '✧',
  },
];

export default async function DesignHub() {
  const u = await currentUser();

  if (!u) redirect('/login?next=/design');

  const projects = await db.query.projects.findMany({
    where: eq(schema.projects.ownerId, u.id),
    with: { designs: true, client: true },
    orderBy: desc(schema.projects.updatedAt),
  });

  return (
    <main className="min-h-screen bg-[#F4F7F2] text-[#173D2B]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-6 lg:py-14">

        {/* PAGE HEADER */}
        <section className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#668875]">
              Your Personal Design Space
            </p>

            <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">
              My Homes
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-600 sm:text-base">
              Plan your spaces, explore creative interiors and bring
              your dream home to life, one room at a time.
            </p>
          </div>

          <Link
            href="/design/new"
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#173D2B] px-7 py-4 text-sm font-bold text-white shadow-md transition hover:-translate-y-1 hover:bg-[#28563D] hover:shadow-lg sm:self-center"
          >
            <span className="text-xl">+</span>
            New Design
          </Link>
        </section>

        {/* DESIGN STARTING OPTIONS */}
        <section className="mt-12">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#668875]">
              Get Started
            </p>

            <h2 className="mt-2 text-2xl font-extrabold">
              How would you like to begin?
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {designOptions.map((option) => (
              <Link
                key={option.number}
                href={option.href}
                className="group relative overflow-hidden rounded-2xl border border-[#DCE8DF] bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#668875] hover:shadow-xl"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF1EC] text-3xl text-[#173D2B] transition group-hover:bg-[#173D2B] group-hover:text-white">
                    {option.symbol}
                  </span>

                  <span className="text-sm font-bold text-[#668875]">
                    {option.number}
                  </span>
                </div>

                <h3 className="mt-7 text-xl font-extrabold">
                  {option.title}
                </h3>

                <p className="mt-3 min-h-12 text-sm leading-7 text-gray-600">
                  {option.description}
                </p>

                <div className="mt-6 flex items-center justify-between border-t border-[#EAF1EC] pt-5">
                  <span className="text-sm font-bold text-[#28563D]">
                    {option.label}
                  </span>

                  <span className="text-xl transition group-hover:translate-x-2">
                    →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* PROJECTS SECTION */}
        <section className="mt-16">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#668875]">
                Your Collection
              </p>

              <h2 className="mt-2 text-2xl font-extrabold">
                Your Design Projects
              </h2>

              <p className="mt-2 text-sm text-gray-600">
                All your home plans and interior projects in one place.
              </p>
            </div>

            <span className="rounded-full bg-[#EAF1EC] px-4 py-2 text-sm font-bold text-[#28563D]">
              {projects.length} {projects.length === 1 ? 'Project' : 'Projects'}
            </span>
          </div>

          {projects.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => {
                const plan = JSON.parse(p.plan) as HomePlan;
                const cover =
                  p.designs.find((d) => d.renderUrl)?.renderUrl ?? p.coverUrl;

                return (
                  <Link
                    key={p.id}
                    href={`/design/${p.id}`}
                    className="group overflow-hidden rounded-2xl border border-[#DCE8DF] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt={p.name}
                        className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <PlanThumb plan={plan} />
                    )}

                    <div className="p-5">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-lg font-extrabold">
                          {p.name}
                        </h3>

                        <span className="text-xl text-[#668875] transition group-hover:translate-x-1">
                          →
                        </span>
                      </div>

                      <p className="mt-3 text-sm leading-6 text-gray-600">
                        {plan.rooms.length} rooms · {p.designs.length} designs
                        {p.client ? ` · for ${p.client.name}` : ''}
                      </p>

                      <p className="mt-2 text-xs text-[#668875]">
                        Updated {dateLabel(p.updatedAt)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            /* EMPTY STATE */
            <div className="overflow-hidden rounded-3xl border border-[#DCE8DF] bg-white shadow-sm">
              <div className="px-6 py-16 text-center sm:py-20">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#EAF1EC] text-4xl text-[#173D2B]">
                  ⌂
                </div>

                <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-[#668875]">
                  Your Journey Starts Here
                </p>

                <h3 className="mt-3 text-2xl font-extrabold">
                  Your Dream Home Awaits
                </h3>

                <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-gray-600">
                  You haven't created any designs yet. Start with a
                  floor plan, create a room or explore a new design idea.
                </p>

                <Link
                  href="/design/new"
                  className="mt-8 inline-flex items-center gap-3 rounded-xl bg-[#173D2B] px-8 py-4 text-sm font-bold text-white transition hover:bg-[#28563D]"
                >
                  Start Your First Design
                  <span className="text-lg">→</span>
                </Link>
              </div>

              <div className="border-t border-[#DCE8DF] bg-[#F4F7F2] px-6 py-5 text-center">
                <p className="text-sm text-[#668875]">
                  Plan. Design. Visualize. Create your perfect space.
                </p>
              </div>
            </div>
          )}
        </section>

      </div>
    </main>
  );
}

function PlanThumb({ plan }: { plan: HomePlan }) {
  const walls = plan?.walls ?? [];
  const rooms = plan?.rooms ?? [];
  const pts = walls.flatMap((w) => [w.a, w.b]);

  if (!pts.length) {
    return (
      <div className="flex aspect-[16/10] w-full items-center justify-center bg-[#EAF1EC] text-5xl text-[#668875]">
        ⌂
      </div>
    );
  }

  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);

  const [x0, y0, x1, y1] = [
    Math.min(...xs) - 50,
    Math.min(...ys) - 50,
    Math.max(...xs) + 50,
    Math.max(...ys) + 50,
  ];

  return (
    <svg
      viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`}
      className="aspect-[16/10] w-full bg-[#EAF1EC] p-5"
    >
      {rooms.map((r) => (
        <polygon
          key={r.id}
          points={(r.polygon ?? []).map((p) => `${p.x},${p.y}`).join(' ')}
          fill="#FFFFFF"
        />
      ))}

      {walls.map((w) => (
        <line
          key={w.id}
          x1={w.a.x}
          y1={w.a.y}
          x2={w.b.x}
          y2={w.b.y}
          stroke="#173D2B"
          strokeWidth={12}
        />
      ))}
    </svg>
  );
}
