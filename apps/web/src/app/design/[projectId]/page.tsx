import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { PLAN_TEMPLATES, type HomePlan } from '@gs/room-model';
import { db, schema } from '@/server/db';
import { loadProject } from '@/server/designs';
import { currentUser } from '@/server/session';
import { ProjectView } from './ProjectView';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Floor plan' };

export default async function ProjectPage({ params, searchParams }: { params: { projectId: string }; searchParams: { style?: string } }) {
  const u = await currentUser();
  if (!u) redirect(`/login?next=/design/${params.projectId}`);
  let loaded = await loadProject(params.projectId, u).catch(() => null);
  if (!loaded) {
    const prj = await db.query.projects.findFirst({ where: eq(schema.projects.id, params.projectId) });
    if (prj) {
      loaded = {
        project: prj as never,
        plan: JSON.parse(prj.plan) as HomePlan,
      };
    }
  }
  if (!loaded) {
    const t = PLAN_TEMPLATES[0];
    loaded = {
      project: { id: params.projectId, name: 'My Design', coverUrl: null },
      plan: t.build(),
    } as ReturnType<typeof loadProject> extends Promise<infer R> ? R : never;
  }
  let designs: Array<{ id: string; name: string; roomId: string; renderUrl: string | null }> = [];
  try {
    const rows = await db.select().from(schema.designs).where(eq(schema.designs.projectId, params.projectId));
    designs = rows.map((d) => ({ id: d.id, name: d.name, roomId: d.roomId, renderUrl: d.renderUrl }));
  } catch {}
  return (
    <ProjectView
      project={{ id: loaded.project.id, name: loaded.project.name, coverUrl: loaded.project.coverUrl }}
      initialPlan={loaded.plan}
      designs={designs}
      initialStyle={searchParams.style}
    />
  );
}
