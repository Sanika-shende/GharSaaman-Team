import { z } from 'zod';
import { createDesign, loadProject } from '@/server/designs';
import { body, ok, route } from '@/server/http';
import { requireUser } from '@/server/session';

/** AI-design a room of the project: finishes for every surface (or the chosen ones) plus furniture. */
export const POST = route(async (req, { params }) => {
  const u = await requireUser();
  const { project, plan } = await loadProject(params.id, u);
  const d = await body(
    req,
    z.object({
      roomId: z.string(),
      name: z.string().max(80).optional(),
      style: z.string().optional(),
      budget: z.enum(['value', 'mid', 'premium']).optional(),
      scope: z.array(z.string()).optional(),
      furnish: z.boolean().optional(),
      variant: z.number().int().min(0).max(10).optional(),
    }),
  );
  const design = await createDesign({ projectId: project.id, plan, ...d, scope: d.scope as never });
  return ok({ design });
});

export const dynamic = 'force-dynamic';
