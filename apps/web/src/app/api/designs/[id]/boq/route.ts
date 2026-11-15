import { boqToCSV } from '@gs/room-model';
import { designBoq, loadDesign } from '@/server/designs';
import { ok, route } from '@/server/http';
import { currentUser } from '@/server/session';

export const GET = route(async (req, { params }) => {
  const sp = new URL(req.url).searchParams;
  const d = await loadDesign(params.id, await currentUser(), { shareToken: sp.get('token') ?? undefined });
  const { boq } = await designBoq(d.plan, d.scene);
  if (sp.get('format') === 'csv') {
    const name = d.design.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    return new Response('﻿' + boqToCSV(boq), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${name}-boq.csv"` } });
  }
  return ok({ boq });
});

export const dynamic = 'force-dynamic';
