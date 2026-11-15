import { NextResponse } from 'next/server';
import { ZodError, type z, type ZodTypeAny } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const ok = <T>(data: T, init?: ResponseInit) => NextResponse.json(data, init);
export const fail = (status: number, error: string, details?: unknown) => NextResponse.json({ error, details }, { status });

export async function body<S extends ZodTypeAny>(req: Request, schema: S): Promise<z.output<S>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, 'Invalid JSON body');
  }
  return schema.parse(raw);
}

type Ctx = { params: Record<string, string> };

/** Wrap a route handler: converts HttpError / ZodError into JSON responses. */
export function route<C extends Ctx = Ctx>(fn: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) return fail(e.status, e.message, e.details);
      if (e instanceof ZodError) return fail(422, 'Validation failed', e.flatten());
      console.error('[api]', req.method, req.url, e);
      return fail(500, 'Something went wrong');
    }
  };
}

export const json = <T>(s: string | null | undefined, fallback: T): T => {
  if (!s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
};
