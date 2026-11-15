import { z } from 'zod';
import { startJob } from '@/server/ai-jobs';
import { body, ok, route } from '@/server/http';
import { getSession } from '@/server/session';

const input = z.discriminatedUnion('kind', [
  z.object({
    kind: z.enum(['redesign', 'inpaint', 'stage']),
    imageUrl: z.string().min(5),
    maskUrl: z.string().optional(),
    style: z.string().optional(),
    prompt: z.string().max(400).optional(),
    roomType: z.string().optional(),
    strength: z.number().min(0.1).max(1).optional(),
    count: z.number().int().min(1).max(4).optional(),
  }),
  z.object({ kind: z.literal('floorplan'), fileUrl: z.string().min(5) }),
  z.object({ kind: z.literal('wallscan'), imageUrl: z.string().min(5) }),
]);

/** Start an AI job. Works for guests too (AI Studio is usable without an account). */
export const POST = route(async (req) => {
  const s = await getSession();
  const data = await body(req, input);
  const job = await startJob(s?.sub ?? null, data);
  return ok({ job });
});

export const dynamic = 'force-dynamic';
