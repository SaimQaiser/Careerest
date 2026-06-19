import { query } from '../database/db.js';
import { levelForXp } from '../services/levelService.js';

/** Ensure a demo user exists and return its id (single-user MVP). */
export async function getOrCreateDemoUser() {
  const existing = await query('SELECT id FROM users ORDER BY id LIMIT 1');
  if (existing.rows[0]) return existing.rows[0].id;

  const created = await query(
    'INSERT INTO users (name, email) VALUES ($1, $2) RETURNING id',
    ['Demo Explorer', 'demo@careersim.app']
  );
  return created.rows[0].id;
}

/**
 * Apply XP for a career: upserts user_progress, recomputes level,
 * and records the decision. Returns the updated progress row.
 */
export async function applyDecision({ userId, careerId, scenarioId, optionId, xpReward }) {
  const upsert = await query(
    `INSERT INTO user_progress (user_id, career_id, xp, level)
          VALUES ($1, $2, $3, 1)
     ON CONFLICT (user_id, career_id)
     DO UPDATE SET xp = user_progress.xp + EXCLUDED.xp
       RETURNING id, user_id, career_id, xp, level`,
    [userId, careerId, xpReward]
  );

  const row = upsert.rows[0];
  const newLevel = levelForXp(row.xp);

  if (newLevel !== row.level) {
    const updated = await query(
      'UPDATE user_progress SET level = $1 WHERE id = $2 RETURNING id, user_id, career_id, xp, level',
      [newLevel, row.id]
    );
    Object.assign(row, updated.rows[0]);
  }

  await query(
    `INSERT INTO user_decisions (user_id, career_id, scenario_id, option_id, xp_earned)
          VALUES ($1, $2, $3, $4, $5)`,
    [userId, careerId, scenarioId, optionId, xpReward]
  );

  return row;
}

export async function getProgressForCareer(userId, careerId) {
  const { rows } = await query(
    'SELECT user_id, career_id, xp, level FROM user_progress WHERE user_id = $1 AND career_id = $2',
    [userId, careerId]
  );
  return rows[0] || { user_id: userId, career_id: careerId, xp: 0, level: 1 };
}

export async function getAllProgress(userId) {
  const { rows } = await query(
    `SELECT p.user_id, p.career_id, p.xp, p.level, c.title AS career_title, c.difficulty
       FROM user_progress p
       JOIN careers c ON c.id = p.career_id
      WHERE p.user_id = $1
      ORDER BY p.xp DESC`,
    [userId]
  );
  return rows;
}

/** Aggregate numbers + recent decisions for the dashboard. */
export async function getDashboardData(userId) {
  const progress = await getAllProgress(userId);

  const { rows: completedRows } = await query(
    'SELECT COUNT(DISTINCT scenario_id)::int AS completed FROM user_decisions WHERE user_id = $1',
    [userId]
  );

  const { rows: totalRows } = await query(
    'SELECT COUNT(*)::int AS total, COALESCE(SUM(xp_earned), 0)::int AS total_xp FROM user_decisions WHERE user_id = $1',
    [userId]
  );

  const { rows: recent } = await query(
    `SELECT d.id, d.xp_earned, d.created_at,
            s.title AS scenario_title,
            o.option_text,
            c.title AS career_title
       FROM user_decisions d
       JOIN scenarios s        ON s.id = d.scenario_id
       JOIN scenario_options o ON o.id = d.option_id
       JOIN careers c          ON c.id = d.career_id
      WHERE d.user_id = $1
      ORDER BY d.created_at DESC
      LIMIT 8`,
    [userId]
  );

  return {
    progress,
    completedScenarios: completedRows[0].completed,
    totalDecisions: totalRows[0].total,
    totalXp: totalRows[0].total_xp,
    recentDecisions: recent,
  };
}
