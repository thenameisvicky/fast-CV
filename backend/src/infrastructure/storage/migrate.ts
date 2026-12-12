import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { Client } from 'pg';

const MIGRATION_LOCK = 727001;

/** Applies every migrations/*.sql in name order. The files are idempotent. */
export async function applyMigrations(
  connectionString: string,
  dir = 'migrations',
): Promise<string[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK]);
    for (const file of files) {
      // A multi-statement simple query runs as one implicit transaction.
      await client.query(await readFile(path.join(dir, file), 'utf8'));
    }
  } finally {
    await client.end();
  }
  return files;
}

if (require.main === module) {
  const url = process.env.DB_URI;
  if (!url) throw new Error('DB_URI is required');
  applyMigrations(url).then(
    (files) => console.log(`[INTERNAL][STORAGE][MIGRATE] applied ${files.join(', ')}`),
    (err) => {
      console.error('[INTERNAL][STORAGE][MIGRATE] failed', err);
      process.exit(1);
    },
  );
}
