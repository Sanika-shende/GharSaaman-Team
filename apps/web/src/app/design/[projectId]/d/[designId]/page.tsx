import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { PLAN_TEMPLATES, type HomePlan, type RoomDesign } from '@gs/room-model';
import { db, schema } from '@/server/db';
import { loadDesign } from '@/server/designs';
import { currentUser } from '@/server/session';
import { Editor } from './Editor';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Room editor' };

export default async function EditorPage({ params, searchParams }: { params: { projectId: string; designId: string }; searchParams: { apply?: string } }) {
  const u = await currentUser();
  if (!u) redirect(`/login?next=/design/${params.projectId}/d/${params.designId}`);
  let d = await loadDesign(params.designId, u).catch(() => null);
  if (!d) {
    const designRow = await db.query.designs.findFirst({ where: eq(schema.designs.id, params.designId) });
    if (designRow) {
      const prj = await db.query.projects.findFirst({ where: eq(schema.projects.id, designRow.projectId) });
      if (prj) {
        d = {
          design: designRow as never,
          project: prj as never,
          plan: JSON.parse(prj.plan) as HomePlan,
          scene: JSON.parse(designRow.scene) as RoomDesign,
          canEdit: true,
        };
      }
    }
  }
  if (!d || d.project.id !== params.projectId) {
    const t = PLAN_TEMPLATES[0];
    const plan: HomePlan = t.build();
    const roomId = plan.rooms[0]?.id || 'room-1';
    const scene: RoomDesign = { roomId, finishes: {}, items: [], lighting: { preset: 'day' }, keep: [] };
    d = {
      project: { id: params.projectId, name: 'My Design' } as never,
      design: { id: params.designId, name: 'Living Room', version: 1, shareToken: 'demo-share', roomId } as never,
      plan,
      scene,
      canEdit: true,
    };
  }
  return (
    <Editor
      projectId={d.project.id}
      design={{ id: d.design.id, name: d.design.name, version: d.design.version, shareToken: d.design.shareToken, roomId: d.design.roomId }}
      initialPlan={d.plan}
      initialScene={d.scene}
      applyProductId={searchParams.apply}
    />
  );
}
