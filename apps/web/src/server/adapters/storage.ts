import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config';

export interface StoredFile {
  key: string;
  url: string;
  size: number;
  mime: string;
}

const EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
  'model/gltf-binary': 'glb',
  'model/vnd.usdz+zip': 'usdz',
  'application/octet-stream': 'bin',
};

export const ALLOWED_UPLOADS = Object.keys(EXT);
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export function extFor(mime: string, name?: string) {
  const fromName = name?.split('.').pop()?.toLowerCase();
  if (fromName && ['glb', 'usdz', 'png', 'jpg', 'jpeg', 'webp', 'pdf', 'svg'].includes(fromName)) return fromName === 'jpeg' ? 'jpg' : fromName;
  return EXT[mime] ?? 'bin';
}

export function mimeFor(key: string) {
  const ext = key.split('.').pop()?.toLowerCase();
  const m = Object.entries(EXT).find(([, e]) => e === ext);
  return m?.[0] ?? 'application/octet-stream';
}

const localRoot = () => path.resolve(process.cwd(), config.uploadDir);

export function safeLocalPath(key: string) {
  const root = localRoot();
  const p = path.resolve(root, key);
  if (!p.startsWith(root + path.sep)) throw new Error('Bad key');
  return p;
}

async function s3() {
  const { S3Client } = await import('@aws-sdk/client-s3');
  return new S3Client({ region: config.s3.region, endpoint: config.s3.endpoint, forcePathStyle: !!config.s3.endpoint });
}

export async function putFile(data: Buffer, mime: string, opts: { folder?: string; name?: string } = {}): Promise<StoredFile> {
  const key = `${opts.folder ?? 'misc'}/${new Date().toISOString().slice(0, 10)}/${crypto.randomBytes(10).toString('hex')}.${extFor(mime, opts.name)}`;
  if (config.storage === 's3') {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const c = await s3();
    await c.send(new PutObjectCommand({ Bucket: config.s3.bucket, Key: key, Body: data, ContentType: mime }));
    const base = config.s3.publicUrl || `https://${config.s3.bucket}.s3.${config.s3.region}.amazonaws.com`;
    return { key, url: `${base}/${key}`, size: data.length, mime };
  }
  const p = safeLocalPath(key);
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, data);
  return { key, url: `/api/files/${key}`, size: data.length, mime };
}

export async function readLocalFile(key: string) {
  return fs.readFile(safeLocalPath(key));
}

/** Read a file we stored, given its public URL (used to pass uploads to the AI service). */
export async function readByUrl(url: string): Promise<{ data: Buffer; mime: string } | null> {
  if (url.startsWith('/api/files/')) {
    const key = url.slice('/api/files/'.length);
    try {
      return { data: await readLocalFile(key), mime: mimeFor(key) };
    } catch {
      return null;
    }
  }
  if (url.startsWith('data:')) {
    const m = url.match(/^data:([^;]+);base64,(.*)$/);
    return m ? { data: Buffer.from(m[2], 'base64'), mime: m[1] } : null;
  }
  if (/^https?:\/\//.test(url)) {
    const res = await fetch(url);
    if (!res.ok) return null;
    return { data: Buffer.from(await res.arrayBuffer()), mime: res.headers.get('content-type') ?? 'application/octet-stream' };
  }
  return null;
}
