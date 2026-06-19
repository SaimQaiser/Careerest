import pool, { query } from '../database/db.js';

// ============================================================
// Careers
// ============================================================
export async function createCareer({ title, description, difficulty }) {
  const { rows } = await query(
    `INSERT INTO careers (title, description, difficulty)
          VALUES ($1, $2, $3)
       RETURNING id, title, description, difficulty`,
    [title, description, difficulty]
  );
  return rows[0];
}

export async function updateCareer(id, { title, description, difficulty }) {
  const { rows } = await query(
    `UPDATE careers SET title = $2, description = $3, difficulty = $4
      WHERE id = $1
       RETURNING id, title, description, difficulty`,
    [id, title, description, difficulty]
  );
  return rows[0] || null;
}

export async function deleteCareer(id) {
  const { rowCount } = await query('DELETE FROM careers WHERE id = $1', [id]);
  return rowCount > 0;
}

// ============================================================
// Roles
// ============================================================
export async function createRole(careerId, { title, blurb, passScore = 80 }) {
  const { rows: posRows } = await query(
    'SELECT COALESCE(MAX(position) + 1, 0)::int AS pos FROM career_roles WHERE career_id = $1',
    [careerId]
  );
  const { rows } = await query(
    `INSERT INTO career_roles (career_id, title, blurb, position, pass_score)
          VALUES ($1, $2, $3, $4, $5)
       RETURNING id, career_id, title, blurb, position, pass_score`,
    [careerId, title, blurb, posRows[0].pos, passScore]
  );
  return rows[0];
}

export async function updateRole(roleId, { title, blurb, passScore }) {
  const { rows } = await query(
    `UPDATE career_roles SET title = $2, blurb = $3, pass_score = $4
      WHERE id = $1
       RETURNING id, career_id, title, blurb, position, pass_score`,
    [roleId, title, blurb, passScore]
  );
  return rows[0] || null;
}

export async function deleteRole(roleId) {
  const { rowCount } = await query('DELETE FROM career_roles WHERE id = $1', [roleId]);
  return rowCount > 0;
}

export async function getRoleRow(roleId) {
  const { rows } = await query(
    'SELECT id, career_id, title FROM career_roles WHERE id = $1',
    [roleId]
  );
  return rows[0] || null;
}

// ============================================================
// Overview (careers -> roles -> question counts)
// ============================================================
export async function getAdminOverview() {
  const { rows: careers } = await query(
    'SELECT id, title, description, difficulty FROM careers ORDER BY id'
  );
  const { rows: roles } = await query(
    `SELECT r.id, r.career_id, r.title, r.blurb, r.position, r.pass_score,
            COUNT(s.id)::int AS question_count
       FROM career_roles r
       LEFT JOIN scenarios s ON s.role_id = r.id
      GROUP BY r.id
      ORDER BY r.career_id, r.position, r.id`
  );
  const rolesByCareer = roles.reduce((acc, r) => {
    (acc[r.career_id] ||= []).push(r);
    return acc;
  }, {});
  return careers.map((c) => ({ ...c, roles: rolesByCareer[c.id] || [] }));
}

// ============================================================
// Questions (scenarios + options, including feedback)
// ============================================================
export async function getQuestionsAdmin(roleId) {
  const { rows: questions } = await query(
    `SELECT id, career_id, role_id, title, description, position
       FROM scenarios
      WHERE role_id = $1
      ORDER BY position, id`,
    [roleId]
  );
  if (questions.length === 0) return [];

  const ids = questions.map((q) => q.id);
  const { rows: options } = await query(
    `SELECT id, scenario_id, option_text, xp_reward, feedback
       FROM scenario_options
      WHERE scenario_id = ANY($1::int[])
      ORDER BY id`,
    [ids]
  );
  const byScenario = options.reduce((acc, o) => {
    (acc[o.scenario_id] ||= []).push(o);
    return acc;
  }, {});
  return questions.map((q) => ({ ...q, options: byScenario[q.id] || [] }));
}

export async function createQuestion(roleId, careerId, { title, description, options }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: posRows } = await client.query(
      'SELECT COALESCE(MAX(position) + 1, 0)::int AS pos FROM scenarios WHERE role_id = $1',
      [roleId]
    );
    const { rows } = await client.query(
      `INSERT INTO scenarios (career_id, role_id, title, description, position)
            VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
      [careerId, roleId, title, description, posRows[0].pos]
    );
    const scenarioId = rows[0].id;
    await insertOptions(client, scenarioId, options);
    await client.query('COMMIT');
    return scenarioId;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function updateQuestion(questionId, { title, description, options }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE scenarios SET title = $2, description = $3 WHERE id = $1 RETURNING id`,
      [questionId, title, description]
    );
    if (!rows[0]) {
      await client.query('ROLLBACK');
      return false;
    }
    await client.query('DELETE FROM scenario_options WHERE scenario_id = $1', [questionId]);
    await insertOptions(client, questionId, options);
    await client.query('COMMIT');
    return true;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function deleteQuestion(questionId) {
  const { rowCount } = await query('DELETE FROM scenarios WHERE id = $1', [questionId]);
  return rowCount > 0;
}

async function insertOptions(client, scenarioId, options) {
  for (const opt of options) {
    await client.query(
      'INSERT INTO scenario_options (scenario_id, option_text, xp_reward, feedback) VALUES ($1, $2, $3, $4)',
      [scenarioId, opt.text, opt.xp, opt.feedback]
    );
  }
}
