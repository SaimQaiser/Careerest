import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pool from './db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Apply the additive portal migration. Idempotent — safe to re-run.
 */
async function migrate() {
  const sql = await readFile(join(__dirname, 'migrate.sql'), 'utf8');
  console.log('Applying CareerVerse AI migration (additive)...');
  await pool.query(sql);
  console.log('Migration complete.');
  await pool.end();
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
