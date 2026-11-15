import { desc, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { PageTitle } from '@/components/ui';
import { db, schema } from '@/server/db';
import { currentUser } from '@/server/session';
import { ProWorkspace } from './ProWorkspace';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pro workspace' };

export default async function ProPage() {
  const u = await currentUser();
  if (!u) redirect('/login?next=/pro');
  if (u.role !== 'DESIGNER' && u.role !== 'ADMIN') redirect('/account?denied=/pro');

  let clientsData: { id: string; name: string; phone: string | null; email: string | null; notes: string | null; projects: { id: string; name: string; designs: { id: string; name: string }[] }[] }[] = [];
  let projectsData: { id: string; name: string; clientId: string | null; designs: { id: string; name: string }[] }[] = [];
  let proposalsData: { id: string; title: string; status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'DECLINED'; feePaise: number; shareToken: string; project: string; createdAt: string }[] = [];

  try {
    const clients = await db.query.clients.findMany({ where: eq(schema.clients.designerId, u.id), with: { projects: { with: { designs: true } } }, orderBy: desc(schema.clients.createdAt) });
    const loose = await db.query.projects.findMany({ where: eq(schema.projects.ownerId, u.id), with: { designs: true } });
    const proposals = await db.query.proposals.findMany({ where: eq(schema.proposals.designerId, u.id), with: { project: true }, orderBy: desc(schema.proposals.createdAt) });

    clientsData = clients.map((c) => ({ id: c.id, name: c.name, phone: c.phone, email: c.email, notes: c.notes, projects: c.projects.map((p) => ({ id: p.id, name: p.name, designs: p.designs.map((d) => ({ id: d.id, name: d.name })) })) }));
    projectsData = loose.map((p) => ({ id: p.id, name: p.name, clientId: p.clientId, designs: p.designs.map((d) => ({ id: d.id, name: d.name })) }));
    proposalsData = proposals.map((p) => ({ id: p.id, title: p.title, status: p.status, feePaise: p.feePaise, shareToken: p.shareToken, project: p.project.name, createdAt: p.createdAt.toISOString() }));
  } catch {
    // Demo fallback for frontend-only Vercel deployment
    clientsData = [
      {
        id: 'demo-client-1',
        name: 'Anil & Kavya Rao',
        phone: '9555555555',
        email: 'anil@example.com',
        notes: '3BHK in HSR, budget ₹8L, wants pooja corner.',
        projects: [
          {
            id: 'demo-p2',
            name: 'Rao residence – living',
            designs: [
              { id: 'demo-d2a', name: 'Option A – Luxe' },
              { id: 'demo-d2b', name: 'Option B – Minimal' },
            ],
          },
        ],
      },
    ];
    projectsData = [
      {
        id: 'demo-p2',
        name: 'Rao residence – living',
        clientId: 'demo-client-1',
        designs: [{ id: 'demo-d2a', name: 'Option A – Luxe' }],
      },
    ];
    proposalsData = [
      {
        id: 'demo-prop-1',
        title: 'HSR Layout 3BHK Proposal',
        status: 'SENT',
        feePaise: 2500000,
        shareToken: 'demo-proposal-token',
        project: 'Rao residence – living',
        createdAt: new Date().toISOString(),
      },
    ];
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <PageTitle title="Pro workspace" sub="Clients, their homes, design options and proposals." />
      <ProWorkspace
        clients={clientsData}
        projects={projectsData}
        proposals={proposalsData}
      />
    </div>
  );
}
