import { eq } from 'drizzle-orm';
import { detectFloorplan, redesign, scanWall } from './adapters/ai';
import { db, schema } from './db';

type JobInput =
  | { kind: 'redesign' | 'inpaint' | 'stage'; imageUrl: string; maskUrl?: string; style?: string; prompt?: string; roomType?: string; strength?: number; count?: number }
  | { kind: 'floorplan'; fileUrl: string }
  | { kind: 'wallscan'; imageUrl: string };

/**
 * Jobs run in the background of the Node process and update their row when done; the
 * browser polls /api/ai/jobs/:id. For multi-instance production, move run() to a queue
 * worker (BullMQ / Cloud Tasks) – the table and API stay the same.
 */
export async function startJob(userId: string | null, input: JobInput) {
  const [job] = await db.insert(schema.aiJobs).values({ userId, kind: input.kind, input: JSON.stringify(input), status: 'QUEUED' }).returning();
  void run(job.id, input);
  return { id: job.id, status: job.status, kind: job.kind };
}

async function run(id: string, input: JobInput) {
  await db.update(schema.aiJobs).set({ status: 'RUNNING' }).where(eq(schema.aiJobs.id, id));
  try {
    let output: unknown;
    if (input.kind === 'floorplan') output = await detectFloorplan(input.fileUrl);
    else if (input.kind === 'wallscan') output = await scanWall(input.imageUrl);
    else output = await redesign({ ...input, mode: input.kind });
    await db.update(schema.aiJobs).set({ status: 'DONE', output: JSON.stringify(output) }).where(eq(schema.aiJobs.id, id));
  } catch (e) {
    console.error('[ai-job]', id, e);
    await db.update(schema.aiJobs).set({ status: 'FAILED', error: (e as Error).message }).where(eq(schema.aiJobs.id, id));
  }
}
