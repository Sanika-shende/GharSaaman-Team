import { notFound } from 'next/navigation';
import { designBoq, loadDesignByToken } from '@/server/designs';
import { productsByIds } from '@/server/catalog';
import { getSession } from '@/server/session';
import { SharedView } from './SharedView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { token: string } }) {
  const d = await loadDesignByToken(params.token).catch(() => null);
  return { title: d ? d.design.name : 'Shared design', openGraph: d?.design.renderUrl ? { images: [d.design.renderUrl] } : undefined };
}

export default async function SharePage({ params }: { params: { token: string } }) {
  const d = await loadDesignByToken(params.token).catch(() => null);
  if (!d) notFound();
  const { boq } = await designBoq(d.plan, d.scene);
  const ids = [...new Set([...d.scene.items.map((i) => i.productId), ...Object.values(d.scene.finishes).map((f) => f!.productId)])];
  const products = await productsByIds(ids);
  const s = await getSession();
  return <SharedView token={params.token} design={{ id: d.design.id, name: d.design.name }} projectName={d.project.name} plan={d.plan} scene={d.scene} boq={boq} products={products} loggedIn={!!s} />;
}
