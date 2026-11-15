/** Applies SQL migrations in ./drizzle to DATABASE_URL. Run with `npm run db:setup`. */
import { migrate } from 'drizzle-orm/libsql/migrator';
import { loadEnv } from './env';

loadEnv();

async function main() {
  const { db, client } = await import('./index');
  await client.execute('PRAGMA foreign_keys = ON');
  await migrate(db, { migrationsFolder: './drizzle' });
  console.log('Database migrated:', process.env.DATABASE_URL);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
