import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pool from './db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function setup() {
  const schema = await readFile(join(__dirname, 'schema.sql'), 'utf-8');
  console.log('Applying schema...');
  await pool.query(schema);
  console.log('✓ Schema created.');
  await pool.end();
}

setup().catch((err) => {
  console.error('Schema setup failed:', err.message);
  process.exit(1);
});
