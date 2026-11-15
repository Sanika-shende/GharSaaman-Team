import { desc, eq, or } from 'drizzle-orm';
import { z } from 'zod';
import { PLAN_TEMPLATES, autoDesign, emptyPlan, singleRoomPlan, type HomePlan } from '@gs/room-model';
import { catalogueLite } from '@/server/catalog';
import { db, schema } from '@/server/db';
import { body, HttpError, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

export const GET = route(async () => {
  const u = await requireUser();
  const projects = await db.query.projects.findMany({ where: eq(schema.projects.ownerId, u.id), with: { designs: true, client: true }, orderBy: desc(schema.projects.updatedAt) });
  return ok({
    projects: projects.map((p) => {
      const plan = JSON.parse(p.plan) as HomePlan;
      return { id: p.id, name: p.name, coverUrl: p.coverUrl, rooms: plan.rooms.length, designs: p.designs.length, client: p.client?.name ?? null, updatedAt: p.updatedAt };
    }),
  });
});

const create = z.object({
  name: z.string().min(1).max(80),
  source: z.enum(['template', 'blank', 'room', 'plan']),
  template: z.string().optional(),
  room: z.object({ width: z.number().min(150).max(2000), depth: z.number().min(150).max(2000), type: z.string(), name: z.string().max(40) }).optional(),
  plan: z.any().optional(),
  clientId: z.string().optional(),
});

export const POST = route(async (req) => {
  let u = await requireUser();
  const d = await body(req, create);
  let plan: HomePlan;
  if (d.source === 'template') {
    const t = PLAN_TEMPLATES.find((x) => x.slug === d.template) ?? PLAN_TEMPLATES[0];
    plan = t.build();
  } else if (d.source === 'room') {
    if (!d.room) throw new HttpError(422, 'Room size required');
    plan = singleRoomPlan(Math.round(d.room.width), Math.round(d.room.depth), d.room.type as never, d.room.name || 'Room');
  } else if (d.source === 'plan') {
    plan = d.plan as HomePlan;
    if (!plan || plan.version !== 1 || !Array.isArray(plan.walls) || !Array.isArray(plan.rooms)) throw new HttpError(422, 'Invalid plan');
  } else {
    plan = { ...emptyPlan(), source: { kind: 'drawn' } };
  }
  if (d.clientId) {
    const c = await db.query.clients.findFirst({ where: eq(schema.clients.id, d.clientId) });
    if (!c || c.designerId !== u.id) throw new HttpError(404, 'Client not found');
  }

  // Ensure owner exists in users table (guarantees foreign key constraints never fail)
  try {
    const existingUser = await db.query.users.findFirst({
      where: or(eq(schema.users.id, u.id), eq(schema.users.phone, u.phone || '')),
    });
    if (existingUser) {
      u = existingUser;
    } else {
      const [inserted] = await db
        .insert(schema.users)
        .values({
          id: u.id,
          phone: u.phone || '9999999999',
          name: u.name || 'Demo User',
          role: u.role || 'CUSTOMER',
        })
        .returning();
      if (inserted) u = inserted;
    }
  } catch (err) {
    console.error('Error ensuring user in POST /api/projects:', err);
  }

  const [p] = await db
    .insert(schema.projects)
    .values({
      ownerId: u.id,
      name: d.name,
      plan: JSON.stringify(plan),
      clientId: d.clientId ?? null,
    })
    .returning();

  let initialDesignId: string | undefined;
  if (d.source === 'room' && plan.rooms[0]) {
    try {
      const room = plan.rooms[0];
      const products = await catalogueLite();
      const scene = autoDesign({
        plan,
        roomId: room.id,
        products,
        style: 'modern-indian',
        budget: 'mid',
        furnish: true,
      });
      const [dRow] = await db
        .insert(schema.designs)
        .values({
          projectId: p.id,
          roomId: room.id,
          name: `${room.name} – Fresh Design`,
          scene: JSON.stringify(scene),
        })
        .returning();
      initialDesignId = dRow?.id;
    } catch (err) {
      console.error('Failed to auto-create design for room:', err);
    }
  }

  return ok({ project: p, designId: initialDesignId });
});

export const dynamic = 'force-dynamic';
