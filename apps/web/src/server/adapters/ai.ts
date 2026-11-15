/**
 * AI adapter. When AI_SERVICE_URL is set and reachable, work is sent to the Python
 * service (services/ai), which runs OpenCV floor-plan detection and image models
 * (mock or Replicate). When it is not reachable, a small built-in fallback keeps
 * every screen usable: images are re-graded with an SVG colour filter and floor
 * plans fall back to an editable template.
 */
import {
  addRoomFromPolygon,
  dist,
  distToSegment,
  emptyPlan,
  newId,
  polygonArea,
  projectOnWall,
  roomWalls as roomWallsOf,
  styleBySlug,
  twoBhkPlan,
  wallLength,
  type HomePlan,
  type Room,
  type Vec2,
} from '@gs/room-model';
import { config } from '../config';
import { putFile, readByUrl } from './storage';

export interface RedesignInput {
  imageUrl: string;
  maskUrl?: string;
  style?: string;
  prompt?: string;
  roomType?: string;
  strength?: number;
  count?: number;
  mode: 'redesign' | 'inpaint' | 'stage';
}

export interface RedesignOutput {
  images: string[];
  provider: string;
  note?: string;
}

export interface FloorplanOutput {
  plan: HomePlan;
  provider: string;
  confidence: number;
  note?: string;
}

export interface WallScanOutput {
  openings: { kind: 'door' | 'window'; offsetPct: number; widthPct: number; sillPct: number; heightPct: number }[];
  provider: string;
  note?: string;
}

async function callService<T>(path: string, form: FormData): Promise<T | null> {
  if (!config.aiUrl) return null;
  try {
    const res = await fetch(`${config.aiUrl}${path}`, {
      method: 'POST',
      body: form,
      headers: config.aiToken ? { authorization: `Bearer ${config.aiToken}` } : undefined,
      signal: AbortSignal.timeout(180_000),
    });
    if (!res.ok) {
      console.warn('[ai] service error', res.status, await res.text().catch(() => ''));
      return null;
    }
    return (await res.json()) as T;
  } catch (e) {
    console.warn('[ai] service unreachable, using fallback:', (e as Error).message);
    return null;
  }
}

export async function aiHealth(): Promise<{ ok: boolean; provider?: string }> {
  if (!config.aiUrl) return { ok: false };
  try {
    const r = await fetch(`${config.aiUrl}/health`, { signal: AbortSignal.timeout(2000) });
    return r.ok ? ((await r.json()) as { ok: boolean; provider?: string }) : { ok: false };
  } catch {
    return { ok: false };
  }
}

const blobOf = (b: Buffer, mime: string) => new Blob([new Uint8Array(b)], { type: mime });

export async function redesign(input: RedesignInput): Promise<RedesignOutput> {
  const src = await readByUrl(input.imageUrl);
  if (!src) throw new Error('Could not read the source image');
  const form = new FormData();
  form.set('image', blobOf(src.data, src.mime), 'room');
  if (input.maskUrl) {
    const m = await readByUrl(input.maskUrl);
    if (m) form.set('mask', blobOf(m.data, m.mime), 'mask.png');
  }
  const style = styleBySlug(input.style);
  form.set('mode', input.mode);
  form.set('style', style.slug);
  form.set('prompt', [input.prompt, style.prompt].filter(Boolean).join(', '));
  form.set('negative', style.negative);
  form.set('room_type', input.roomType ?? 'living');
  form.set('strength', String(input.strength ?? 0.6));
  form.set('count', String(input.count ?? 3));
  const r = await callService<{ images: string[]; provider: string; note?: string }>('/v1/redesign', form);
  if (r) {
    const urls: string[] = [];
    for (const b64 of r.images) {
      const f = await putFile(Buffer.from(b64, 'base64'), 'image/png', { folder: 'ai' });
      urls.push(f.url);
    }
    return { images: urls, provider: r.provider, note: r.note };
  }
  return fallbackRedesign(src, input);
}

/** SVG wrapper that re-grades the photo toward the style palette (no native deps). */
async function fallbackRedesign(src: { data: Buffer; mime: string }, input: RedesignInput): Promise<RedesignOutput> {
  const style = styleBySlug(input.style);
  const href = `data:${src.mime};base64,${src.data.toString('base64')}`;
  const out: string[] = [];
  const n = Math.min(4, Math.max(1, input.count ?? 3));
  for (let i = 0; i < n; i++) {
    const hex = style.palette[i % style.palette.length];
    const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
    const amt = 0.18 + 0.08 * i;
    const sat = [1.05, 0.9, 1.15, 0.8][i];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1200 900" width="1200" height="900">
<defs><filter id="g" color-interpolation-filters="sRGB">
<feColorMatrix type="saturate" values="${sat}"/>
<feComponentTransfer><feFuncR type="linear" slope="${(1 - amt).toFixed(3)}" intercept="${(amt * r).toFixed(3)}"/><feFuncG type="linear" slope="${(1 - amt).toFixed(3)}" intercept="${(amt * g).toFixed(3)}"/><feFuncB type="linear" slope="${(1 - amt).toFixed(3)}" intercept="${(amt * b).toFixed(3)}"/></feComponentTransfer>
</filter>
<radialGradient id="v" cx="50%" cy="45%" r="75%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.28"/></radialGradient></defs>
<image href="${href}" xlink:href="${href}" x="0" y="0" width="1200" height="900" preserveAspectRatio="xMidYMid slice" filter="url(#g)"/>
<rect width="1200" height="900" fill="url(#v)"/>
</svg>`;
    const f = await putFile(Buffer.from(svg), 'image/svg+xml', { folder: 'ai' });
    out.push(f.url);
  }
  return {
    images: out,
    provider: 'builtin-preview',
    note: 'Preview mode: the AI service is offline, so these are colour-graded previews. Start services/ai for full redesigns.',
  };
}

export async function detectFloorplan(fileUrl: string): Promise<FloorplanOutput> {
  const src = await readByUrl(fileUrl);
  if (!src) throw new Error('Could not read the uploaded plan');
  const form = new FormData();
  form.set('image', blobOf(src.data, src.mime), 'plan');
  const r = await callService<Detected>('/v1/floorplan', form);
  if (r && r.rooms.length) {
    const plan = planFromDetection(r);
    return { plan: { ...plan, source: { kind: 'upload', fileUrl, pxPerCm: r.pxPerCm } }, provider: r.provider, confidence: r.confidence, note: r.note };
  }
  if (r) {
    return { plan: { ...emptyPlan(), source: { kind: 'upload', fileUrl, pxPerCm: r.pxPerCm } }, provider: r.provider, confidence: 0, note: r.note ?? 'No rooms found. Draw the rooms over your plan.' };
  }
  const plan = twoBhkPlan();
  return {
    plan: { ...plan, source: { kind: 'upload', fileUrl } },
    provider: 'builtin-template',
    confidence: 0,
    note: 'The AI service is offline, so we started you from a 2BHK template. Trace over your plan to match it.',
  };
}

export async function scanWall(imageUrl: string): Promise<WallScanOutput> {
  const src = await readByUrl(imageUrl);
  if (!src) throw new Error('Could not read the wall photo');
  const form = new FormData();
  form.set('image', blobOf(src.data, src.mime), 'wall');
  const r = await callService<WallScanOutput>('/v1/wallscan', form);
  if (r) return r;
  return {
    openings: [{ kind: 'window', offsetPct: 0.35, widthPct: 0.3, sillPct: 0.3, heightPct: 0.45 }],
    provider: 'builtin-guess',
    note: 'AI service offline: we placed a typical window. Drag it to match your photo.',
  };
}

interface Detected {
  rooms: { polygon: Vec2[] }[];
  openings: { kind: 'door' | 'window' | 'opening'; a: Vec2; b: Vec2 }[];
  pxPerCm: number;
  confidence: number;
  provider: string;
  note?: string;
}

/** Name rooms by size and shape; the user can rename them in the plan editor. */
function guessRooms(polys: Vec2[][]): { name: string; type: Room['type'] }[] {
  const order = polys.map((p, i) => ({ i, a: polygonArea(p), p })).sort((x, y) => y.a - x.a);
  const out: { name: string; type: Room['type'] }[] = new Array(polys.length);
  let bed = 0;
  let bath = 0;
  let kitchen = false;
  order.forEach(({ i, a, p }, rank) => {
    const xs = p.map((v) => v.x);
    const ys = p.map((v) => v.y);
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    const aspect = Math.max(w, h) / Math.max(1, Math.min(w, h));
    if (rank === 0) out[i] = { name: 'Living room', type: 'living' };
    else if (aspect > 3) out[i] = { name: 'Passage', type: 'passage' };
    else if (a < 55000) out[i] = { name: `Bathroom ${++bath}`, type: 'bathroom' };
    else if (!kitchen && a < 95000) {
      kitchen = true;
      out[i] = { name: 'Kitchen', type: 'kitchen' };
    } else out[i] = { name: `Bedroom ${++bed}`, type: 'bedroom' };
  });
  return out;
}

/** Turn detected room polygons and opening segments into a HomePlan with shared walls. */
export function planFromDetection(d: Pick<Detected, 'rooms' | 'openings'>): HomePlan {
  const snap = (v: number) => Math.round(v / 5) * 5;
  const polys = d.rooms.map((r) => r.polygon.map((p) => ({ x: snap(p.x), y: snap(p.y) })));
  const names = guessRooms(polys);
  let plan = emptyPlan();
  polys.forEach((p, i) => {
    plan = addRoomFromPolygon(plan, p, { ...names[i], ceilingHeight: 300 });
  });
  for (const o of d.openings) {
    const mid = { x: (o.a.x + o.b.x) / 2, y: (o.a.y + o.b.y) / 2 };
    const wall = plan.walls
      .map((w) => ({ w, d: distToSegment(mid, w.a, w.b) }))
      .filter((x) => x.d < 35)
      .sort((x, y) => x.d - y.d)[0]?.w;
    if (!wall) continue;
    const len = wallLength(wall);
    const s0 = projectOnWall(o.a, wall).offset;
    const s1 = projectOnWall(o.b, wall).offset;
    const offset = Math.max(0, Math.round(Math.min(s0, s1)));
    const width = Math.min(len - offset, Math.round(Math.abs(s1 - s0)) || Math.round(dist(o.a, o.b)));
    if (width < 50 || wall.openings.some((x) => offset < x.offset + x.width && x.offset < offset + width)) continue;
    wall.openings.push({
      id: newId('o'),
      kind: o.kind,
      offset,
      width,
      height: o.kind === 'window' ? 135 : 210,
      sill: o.kind === 'window' ? 90 : 0,
      swing: o.kind === 'door' ? 'left' : undefined,
    });
  }
  // A small room with three or more doorways is a passage, whatever its shape.
  for (const r of plan.rooms) {
    const doors = roomWallsOf(plan, r).flatMap((w) => w.openings).filter((o) => o.kind !== 'window').length;
    if (doors >= 3 && polygonArea(r.polygon) < 120000 && r.type !== 'living') {
      r.type = 'passage';
      r.name = 'Passage';
    }
  }
  return plan;
}
