import { mimeFor, readLocalFile } from '@/server/adapters/storage';

export async function GET(_req: Request, { params }: { params: { key: string[] } }) {
  const key = params.key.join('/');
  try {
    const data = await readLocalFile(key);
    const mime = mimeFor(key);
    return new Response(new Uint8Array(data), {
      headers: {
        'content-type': mime,
        'cache-control': 'public, max-age=31536000, immutable',
        'x-content-type-options': 'nosniff',
        ...(mime === 'image/svg+xml' ? { 'content-security-policy': "default-src 'none'; img-src data:; style-src 'unsafe-inline'" } : {}),
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}

export const dynamic = 'force-dynamic';
