import fs from 'node:fs';
import path from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import * as schema from './schema';

export type DB = LibSQLDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __gsClient?: Client; __gsDb?: DB };

function resolveDbUrl(): string {
  if (process.env.DATABASE_URL && !process.env.DATABASE_URL.startsWith('file:.')) {
    return process.env.DATABASE_URL;
  }

  // On Vercel / serverless: filesystem is read-only except /tmp
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const tmpPath = '/tmp/gharsaaman.sqlite';
    try {
      if (!fs.existsSync(tmpPath)) {
        const candidates = [
          path.join(process.cwd(), 'apps', 'web', 'seed.sqlite'),
          path.join(process.cwd(), 'seed.sqlite'),
          path.join(process.cwd(), 'apps', 'web', 'dev.db'),
          path.join(process.cwd(), 'dev.db'),
          path.resolve('./apps/web/seed.sqlite'),
          path.resolve('./seed.sqlite'),
        ];
        for (const candidate of candidates) {
          if (fs.existsSync(candidate)) {
            fs.copyFileSync(candidate, tmpPath);
            break;
          }
        }
      }
      if (fs.existsSync(tmpPath)) {
        return `file:${tmpPath}`;
      }
    } catch {
      // ignore copy errors
    }
    return ':memory:';
  }

  // Local development: find existing dev.db or seed.sqlite
  const localCandidates = [
    path.join(process.cwd(), 'apps', 'web', 'dev.db'),
    path.join(process.cwd(), 'dev.db'),
    path.join(process.cwd(), 'apps', 'web', 'seed.sqlite'),
    path.join(process.cwd(), 'seed.sqlite'),
  ];
  for (const c of localCandidates) {
    if (fs.existsSync(c)) return `file:${c}`;
  }
  return 'file:./dev.db';
}

function makeClient(): Client {
  const url = resolveDbUrl();
  try {
    return createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  } catch {
    return createClient({ url: ':memory:' });
  }
}

export const client: Client = globalForDb.__gsClient ?? makeClient();
export const db: DB = globalForDb.__gsDb ?? drizzle(client, { schema });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__gsClient = client;
  globalForDb.__gsDb = db;
}

export { schema };
