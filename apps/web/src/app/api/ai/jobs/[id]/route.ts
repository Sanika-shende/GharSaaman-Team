import { eq } from 'drizzle-orm';
import { db, schema } from '@/server/db';
import { fail, json, ok, route } from '@/server/http';
import { getSession } from '@/server/session';

export const GET = route(async (_req, { params }) => {
  const s = await getSession();
  const job = await db.query.aiJobs.findFirst({ where: eq(schema.aiJobs.id, params.id) });
  if (!job || (job.userId && job.userId !== s?.sub)) return fail(404, 'Job not found');
  return ok({ job: { id: job.id, kind: job.kind, status: job.status, error: job.error, output: json(job.output, null), createdAt: job.createdAt } });
});

export const dynamic = 'force-dynamic';
