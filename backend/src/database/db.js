import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Neon (and most hosted Postgres) require SSL. node-postgres does not
// always enable SSL from the URL alone, so turn it on for remote hosts.
function sslOption(connectionString) {
  if (!connectionString) return false;
  const isLocal = /@(localhost|127\.0\.0\.1)/.test(connectionString);
  const wantsSsl = /sslmode=require/.test(connectionString) || /\.neon\.tech/.test(connectionString) || !isLocal;
  return wantsSsl ? { rejectUnauthorized: false } : false;
}

// Prefer a single connection string when provided (e.g. your Neon URL),
// otherwise fall back to the individual PG* variables.
const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: sslOption(process.env.DATABASE_URL),
    })
  : new Pool({
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT) || 5432,
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || 'postgres',
      database: process.env.PGDATABASE || 'career_simulator',
    });

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

export const query = (text, params) => pool.query(text, params);

export default pool;