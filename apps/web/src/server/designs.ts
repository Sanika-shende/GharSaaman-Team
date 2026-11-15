import crypto from 'node:crypto';
import { desc, eq } from 'drizzle-orm';
import { autoDesign, computeBOQ, type BudgetTier, type HomePlan, type RoomDesign, type SurfaceKey } from '@gs/room-model';
import { catalogueLite, productsByIds, toLite } from './catalog';
import { db, schema } from './db';
import { HttpError, json } from './http';

type UserRow = typeof schema.users.$inferSelect;

export async function loadProject(projectId: string, user: UserRow | null) {
  const project = await db.query.projects.findFirst({ where: eq(schema.projects.id, projectId) });
  if (!project) throw new HttpError(404, 'Project not found');
  if (!user) throw new HttpError(401, 'Please log in');

  const isOwner = project.ownerId === user.id || user.role === 'ADMIN';
  if (!isOwner) {
    const owner = await db.query.users.findFirst({ where: eq(schema.users.id, project.ownerId) });
    if (!owner || owner.phone !== user.phone) {
      throw new HttpError(404, 'Project not found');
    }
  }
  return { project, plan: json<HomePlan>(project.plan, { version: 1, walls: [], rooms: [] }) };
}

export async function loadDesign(designId: string, user: UserRow | null, opts: { shareToken?: string } = {}) {
  const design = await db.query.designs.findFirst({ where: eq(schema.designs.id, designId) });
  if (!design) throw new HttpError(404, 'Design not found');
  const project = (await db.query.projects.findFirst({ where: eq(schema.projects.id, design.projectId) }))!;
  const shared = opts.shareToken && design.shareToken === opts.shareToken;
  let owner = !!user && (project.ownerId === user.id || user.role === 'ADMIN');
  if (!owner && user) {
    const projOwner = await db.query.users.findFirst({ where: eq(schema.users.id, project.ownerId) });
    if (projOwner && projOwner.phone === user.phone) {
      owner = true;
    }
  }
  if (!owner && !shared) throw new HttpError(404, 'Design not found');
  return {
    design,
    project,
    plan: json<HomePlan>(project.plan, { version: 1, walls: [], rooms: [] }),
    scene: json<RoomDesign>(design.scene, { roomId: design.roomId, finishes: {}, items: [], lighting: { preset: 'day' }, keep: [] }),
    canEdit: owner,
  };
}

export async function loadDesignByToken(token: string) {
  const design = await db.query.designs.findFirst({ where: eq(schema.designs.shareToken, token) });
  if (!design) throw new HttpError(404, 'This link is no longer shared');
  return loadDesign(design.id, null, { shareToken: token });
}

export async function createDesign(opts: {
  projectId: string;
  plan: HomePlan;
  roomId: string;
  name?: string;
  style?: string;
  budget?: BudgetTier;
  scope?: SurfaceKey[];
  furnish?: boolean;
  variant?: number;
}) {
  const room = opts.plan.rooms.find((r) => r.id === opts.roomId);
  if (!room) throw new HttpError(404, 'Room not found in plan');
  const products = await catalogueLite();
  const scene = autoDesign({ plan: opts.plan, roomId: room.id, products, style: opts.style, budget: opts.budget, scope: opts.scope, furnish: opts.furnish, variant: opts.variant });
  const [d] = await db
    .insert(schema.designs)
    .values({ projectId: opts.projectId, roomId: room.id, name: opts.name || `${room.name} – ${opts.style ?? 'design'}`, scene: JSON.stringify(scene) })
    .returning();
  return d;
}

/** Save a new scene. Every save bumps the version; a snapshot is kept every 10 saves or when labelled. */
export async function saveScene(designId: string, scene: RoomDesign, label?: string) {
  const d = (await db.query.designs.findFirst({ where: eq(schema.designs.id, designId) }))!;
  const version = d.version + 1;
  await db.update(schema.designs).set({ scene: JSON.stringify(scene), version }).where(eq(schema.designs.id, designId));
  if (label || version % 10 === 0) {
    await db.insert(schema.designSnapshots).values({ designId, version, scene: JSON.stringify(scene), label: label ?? `Auto-save v${version}` });
  }
  return version;
}

export async function listSnapshots(designId: string) {
  return db.select().from(schema.designSnapshots).where(eq(schema.designSnapshots.designId, designId)).orderBy(desc(schema.designSnapshots.createdAt));
}

export async function designBoq(plan: HomePlan, scene: RoomDesign) {
  const ids = [...new Set([...scene.items.map((i) => i.productId), ...Object.values(scene.finishes).map((f) => f!.productId)])];
  const products = await productsByIds(ids);
  return { boq: computeBOQ(plan, scene, products.map(toLite)), products };
}

export const newToken = () => crypto.randomBytes(9).toString('base64url');

export async function productsMapForScene(scene: RoomDesign, extra: import('@gs/room-model').ProductLite[] = []) {
  const ids = [...new Set(scene.items.map((i) => i.productId))];
  const list = (await productsByIds(ids)).map(toLite);
  return new Map([...list, ...extra].map((p) => [p.id, p]));
}
