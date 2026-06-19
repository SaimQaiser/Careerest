import { query } from '../database/db.js';

const PUBLIC_FIELDS = 'id, name, email, avatar_url, provider, created_at, is_admin';

export async function findUserByEmail(email) {
  const { rows } = await query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email]);
  return rows[0] || null;
}

export async function findUserById(id) {
  const { rows } = await query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = $1`, [id]);
  return rows[0] || null;
}

export async function createUser({ name, email, passwordHash = null, provider = 'email', avatarUrl = null }) {
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash, provider, avatar_url)
          VALUES ($1, $2, $3, $4, $5)
       RETURNING ${PUBLIC_FIELDS}`,
    [name, email, passwordHash, provider, avatarUrl]
  );
  return rows[0];
}

export async function updateUserName(id, name) {
  const { rows } = await query(
    `UPDATE users SET name = $2 WHERE id = $1 RETURNING ${PUBLIC_FIELDS}`,
    [id, name]
  );
  return rows[0] || null;
}

export async function setUserAdmin(id, isAdmin) {
  const { rows } = await query(
    `UPDATE users SET is_admin = $2 WHERE id = $1 RETURNING ${PUBLIC_FIELDS}`,
    [id, Boolean(isAdmin)]
  );
  return rows[0] || null;
}

/** Public-safe view of a user row (strips password_hash). */
export function toPublicUser(row) {
  if (!row) return null;
  const { password_hash, ...rest } = row;
  return rest;
}
