import { query } from '../database/db.js';

/** How many questions a single play session serves from a role's pool. */
export const ROUND_SIZE = Number(process.env.ROUND_SIZE) || 5;

/**
 * Given roles ordered by position and a progress map (role_id -> row),
 * return a map of role_id -> boolean unlocked. The first role is always
 * unlocked; every later role unlocks only once the previous one is completed.
 */
export function unlockedMap(orderedRoles, progress) {
  const map = {};
  let prevCompleted = true; // entry role is always unlocked
  for (const role of orderedRoles) {
    map[role.id] = prevCompleted;
    prevCompleted = Boolean(progress[role.id]?.completed);
  }
  return map;
}

/** All roles for a career, ordered by ladder position, with question counts. */
export async function getRolesForCareer(careerId) {
  const { rows } = await query(
    `SELECT r.id, r.career_id, r.title, r.blurb, r.position, r.pass_score,
            COUNT(s.id)::int AS question_count
       FROM career_roles r
       LEFT JOIN scenarios s ON s.role_id = r.id
      WHERE r.career_id = $1
      GROUP BY r.id
      ORDER BY r.position, r.id`,
    [careerId]
  );
  return rows;
}

/** A single role's metadata (career, position, pass score). */
export async function getRoleById(roleId) {
  const { rows } = await query(
    `SELECT id, career_id, title, blurb, position, pass_score
       FROM career_roles WHERE id = $1`,
    [roleId]
  );
  return rows[0] || null;
}

/**
 * A role plus its ordered questions, each with options nested.
 * Options omit feedback so it is only revealed after answering.
 */
export async function getRoleWithQuestions(roleId) {
  const role = await getRoleById(roleId);
  if (!role) return null;

  // Play path: serve a random subset of the pool (all of it if smaller).
  const { rows: questions } = await query(
    `SELECT id, career_id, role_id, title, description, position
       FROM scenarios
      WHERE role_id = $1
      ORDER BY RANDOM()
      LIMIT $2`,
    [roleId, ROUND_SIZE]
  );

  if (questions.length === 0) return { role, questions: [] };

  const ids = questions.map((q) => q.id);
  const { rows: options } = await query(
    `SELECT id, scenario_id, option_text, xp_reward
       FROM scenario_options
      WHERE scenario_id = ANY($1::int[])
      ORDER BY id`,
    [ids]
  );

  const optionsByScenario = options.reduce((acc, opt) => {
    (acc[opt.scenario_id] ||= []).push({
      id: opt.id,
      option_text: opt.option_text,
      xp_reward: opt.xp_reward,
    });
    return acc;
  }, {});

  return {
    role,
    questions: questions.map((q) => ({ ...q, options: optionsByScenario[q.id] || [] })),
  };
}

/** This user's progress rows for every role of a career (keyed by role_id). */
export async function getRoleProgress(userId, careerId) {
  const { rows } = await query(
    `SELECT p.role_id, p.best_score, p.best_answer_score, p.best_time_seconds,
            p.attempts, p.completed
       FROM user_role_progress p
       JOIN career_roles r ON r.id = p.role_id
      WHERE p.user_id = $1 AND r.career_id = $2`,
    [userId, careerId]
  );
  return rows.reduce((acc, row) => {
    acc[row.role_id] = row;
    return acc;
  }, {});
}

/** Number of questions in a role's pool. */
export async function countQuestionsInRole(roleId) {
  const { rows } = await query('SELECT COUNT(*)::int AS n FROM scenarios WHERE role_id = $1', [roleId]);
  return rows[0].n;
}

/**
 * Authoritative scoring data for the SUBMITTED questions only: for
 * each scenario id that genuinely belongs to the role, its best
 * possible XP and the XP of every option (so the server scores a
 * submission without trusting client-supplied XP values). Scenario
 * ids that don't belong to the role are silently dropped, so the
 * caller can detect tampering by comparing counts.
 */
export async function getScoringForScenarios(roleId, scenarioIds) {
  if (!scenarioIds.length) return [];
  const { rows } = await query(
    `SELECT s.id AS scenario_id, o.id AS option_id, o.xp_reward
       FROM scenarios s
       JOIN scenario_options o ON o.scenario_id = s.id
      WHERE s.role_id = $1 AND s.id = ANY($2::int[])
      ORDER BY s.id, o.id`,
    [roleId, scenarioIds]
  );

  const byScenario = new Map();
  for (const row of rows) {
    if (!byScenario.has(row.scenario_id)) {
      byScenario.set(row.scenario_id, { scenarioId: row.scenario_id, maxXp: 0, options: new Map() });
    }
    const q = byScenario.get(row.scenario_id);
    q.options.set(row.option_id, row.xp_reward);
    if (row.xp_reward > q.maxXp) q.maxXp = row.xp_reward;
  }
  return byScenario;
}

/**
 * Upsert the best result for a user on a role. Keeps the highest
 * scores, records the best run's time, increments attempts, and
 * latches `completed` once a passing score has ever been reached.
 */
export async function saveRoleResult({ userId, roleId, finalScore, answerScore, timeSeconds, passed }) {
  const { rows } = await query(
    `INSERT INTO user_role_progress
        (user_id, role_id, best_score, best_answer_score, best_time_seconds, attempts, completed, updated_at)
     VALUES ($1, $2, $3, $4, $5, 1, $6, NOW())
     ON CONFLICT (user_id, role_id) DO UPDATE SET
        attempts          = user_role_progress.attempts + 1,
        best_time_seconds = CASE
            WHEN $3 > user_role_progress.best_score OR user_role_progress.best_time_seconds IS NULL
              THEN $5 ELSE user_role_progress.best_time_seconds END,
        best_score        = GREATEST(user_role_progress.best_score, $3),
        best_answer_score = GREATEST(user_role_progress.best_answer_score, $4),
        completed         = user_role_progress.completed OR $6,
        updated_at        = NOW()
     RETURNING role_id, best_score, best_answer_score, best_time_seconds, attempts, completed`,
    [userId, roleId, finalScore, answerScore, timeSeconds ?? null, passed]
  );
  return rows[0];
}
