import { query } from '../database/db.js';

// ============================================================
// Job postings — company-owned (created by an admin/HR user).
// Standalone: NOT derived from the career catalog.
// ============================================================

const POSTING_FIELDS = 'id, title, department, location, employment_type, description, status, created_by, created_at, updated_at';

export async function listPostings() {
  const { rows } = await query(
    `SELECT p.id, p.title, p.department, p.location, p.employment_type, p.description,
            p.status, p.created_by, p.created_at, p.updated_at,
            COUNT(DISTINCT a.id)::int AS assigned_count,
            COUNT(DISTINCT c.module) FILTER (WHERE c.enabled)::int AS enabled_modules
       FROM job_postings p
       LEFT JOIN prescreen_assignments a ON a.job_posting_id = p.id
       LEFT JOIN prescreen_config c ON c.job_posting_id = p.id
      GROUP BY p.id
      ORDER BY p.created_at DESC, p.id DESC`
  );
  return rows;
}

export async function getPostingById(id) {
  const { rows } = await query(`SELECT ${POSTING_FIELDS} FROM job_postings WHERE id = $1`, [id]);
  return rows[0] || null;
}

export async function createPosting({ title, department, location, employmentType, description, status, createdBy }) {
  const { rows } = await query(
    `INSERT INTO job_postings (title, department, location, employment_type, description, status, created_by)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${POSTING_FIELDS}`,
    [title, department, location, employmentType, description, status, createdBy]
  );
  return rows[0];
}

export async function updatePosting(id, { title, department, location, employmentType, description, status }) {
  const { rows } = await query(
    `UPDATE job_postings
        SET title = $2, department = $3, location = $4, employment_type = $5,
            description = $6, status = $7, updated_at = NOW()
      WHERE id = $1
       RETURNING ${POSTING_FIELDS}`,
    [id, title, department, location, employmentType, description, status]
  );
  return rows[0] || null;
}

export async function deletePosting(id) {
  const { rowCount } = await query('DELETE FROM job_postings WHERE id = $1', [id]);
  return rowCount > 0;
}

// ============================================================
// Candidates (non-admin users) — for the assignment picker
// ============================================================
export async function listCandidates() {
  const { rows } = await query(
    `SELECT id, name, email FROM users WHERE is_admin = FALSE ORDER BY name, id`
  );
  return rows;
}

// ============================================================
// Assignments — which candidate takes which tests
// ============================================================
export async function listAssignments(jobPostingId) {
  const { rows } = await query(
    `SELECT a.id, a.user_id, a.modules, a.status, a.created_at,
            u.name, u.email
       FROM prescreen_assignments a
       JOIN users u ON u.id = a.user_id
      WHERE a.job_posting_id = $1
      ORDER BY u.name, a.id`,
    [jobPostingId]
  );
  return rows;
}

export async function upsertAssignment(jobPostingId, userId, modules, assignedBy) {
  const { rows } = await query(
    `INSERT INTO prescreen_assignments (job_posting_id, user_id, modules, assigned_by)
          VALUES ($1, $2, $3::jsonb, $4)
     ON CONFLICT (job_posting_id, user_id) DO UPDATE SET
        modules = EXCLUDED.modules
     RETURNING id, user_id, modules, status, created_at`,
    [jobPostingId, userId, JSON.stringify(modules), assignedBy]
  );
  return rows[0];
}

export async function removeAssignment(jobPostingId, userId) {
  const { rowCount } = await query(
    'DELETE FROM prescreen_assignments WHERE job_posting_id = $1 AND user_id = $2',
    [jobPostingId, userId]
  );
  return rowCount > 0;
}

export async function getAssignment(jobPostingId, userId) {
  const { rows } = await query(
    'SELECT id, modules, status FROM prescreen_assignments WHERE job_posting_id = $1 AND user_id = $2',
    [jobPostingId, userId]
  );
  return rows[0] || null;
}

/** Postings a candidate is assigned to, with their assigned module list. */
export async function getAssignmentsForUser(userId) {
  const { rows } = await query(
    `SELECT a.job_posting_id, a.modules, a.status,
            p.title, p.department, p.status AS posting_status
       FROM prescreen_assignments a
       JOIN job_postings p ON p.id = a.job_posting_id
      WHERE a.user_id = $1
      ORDER BY p.title, a.job_posting_id`,
    [userId]
  );
  return rows;
}
