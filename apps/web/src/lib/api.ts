/** Small fetch wrapper for client components: JSON in, JSON out, readable errors. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(url: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const res = await fetch(url, {
    method: opts.method ?? (opts.body || opts.form ? 'POST' : 'GET'),
    headers: opts.body ? { 'content-type': 'application/json' } : undefined,
    body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    credentials: 'same-origin',
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    let msg = data.error || `Request failed (${res.status})`;
    const fe = data.details?.fieldErrors as Record<string, string[]> | undefined;
    if (fe) {
      const first = Object.entries(fe).find(([, v]) => v?.length);
      if (first) msg = `${first[0]}: ${first[1][0]}`;
    }
    throw new ApiError(res.status, msg, data.details);
  }
  return data as T;
}

export async function upload(file: File, folder = 'uploads') {
  const form = new FormData();
  form.set('file', file);
  form.set('folder', folder);
  return api<{ url: string; key: string; mime: string; size: number }>('/api/uploads', { form });
}

/** Poll an AI job until it finishes. */
export async function waitForJob<T>(id: string, onTick?: (status: string) => void, timeoutMs = 240_000): Promise<T> {
  const start = Date.now();
  for (;;) {
    const { job } = await api<{ job: { status: string; output: T; error?: string } }>(`/api/ai/jobs/${id}`);
    onTick?.(job.status);
    if (job.status === 'DONE') return job.output;
    if (job.status === 'FAILED') throw new Error(job.error || 'AI job failed');
    if (Date.now() - start > timeoutMs) throw new Error('AI is taking too long. Try again.');
    await new Promise((r) => setTimeout(r, 1200));
  }
}

export function notifyCartChanged(count?: number) {
  window.dispatchEvent(new CustomEvent('gs:cart', { detail: count }));
}
