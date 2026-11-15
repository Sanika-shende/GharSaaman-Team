import { ALLOWED_UPLOADS, MAX_UPLOAD_BYTES, putFile } from '@/server/adapters/storage';
import { db, schema } from '@/server/db';
import { HttpError, ok, route } from '@/server/http';
import { getSession } from '@/server/session';

/** Multipart upload: field "file", optional "folder". Guests may upload room photos for AI Studio. */
export const POST = route(async (req) => {
  const s = await getSession();
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) throw new HttpError(422, 'No file');
  if (file.size > MAX_UPLOAD_BYTES) throw new HttpError(413, 'File is larger than 25 MB');
  const name = file.name.toLowerCase();
  const mime = file.type || (name.endsWith('.glb') ? 'model/gltf-binary' : name.endsWith('.usdz') ? 'model/vnd.usdz+zip' : 'application/octet-stream');
  const okType = ALLOWED_UPLOADS.includes(mime) || name.endsWith('.glb') || name.endsWith('.usdz');
  if (!okType || mime === 'image/svg+xml') throw new HttpError(415, 'Upload a JPG, PNG, WebP, PDF, GLB or USDZ file');
  const folder = String(form.get('folder') || 'uploads').replace(/[^a-z0-9-]/gi, '').slice(0, 20) || 'uploads';
  const stored = await putFile(Buffer.from(await file.arrayBuffer()), mime, { folder, name });
  await db.insert(schema.uploads).values({ userId: s?.sub ?? null, key: stored.key, url: stored.url, mime: stored.mime, size: stored.size });
  return ok(stored);
});

export const dynamic = 'force-dynamic';
