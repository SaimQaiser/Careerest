import pool, { query } from '../database/db.js';

// ============================================================
// Pre-screening — content & attempts, keyed by job_posting_id.
// Modules:
//   hr_assessment | technical | cognitive  -> MCQ banks
//   coding                                 -> code exercises (hidden tests)
// ============================================================

export const MCQ_MODULES = ['hr_assessment', 'technical', 'cognitive'];
export const MODULES = [...MCQ_MODULES, 'coding'];

// ------------------------------------------------------------
// Config (per posting, per module)
// ------------------------------------------------------------
export async function getConfig(jobPostingId) {
  const { rows } = await query(
    `SELECT module, enabled, pass_score, question_count, time_limit_seconds
       FROM prescreen_config
      WHERE job_posting_id = $1`,
    [jobPostingId]
  );
  return rows;
}

export async function getModuleConfig(jobPostingId, module) {
  const { rows } = await query(
    `SELECT module, enabled, pass_score, question_count, time_limit_seconds
       FROM prescreen_config
      WHERE job_posting_id = $1 AND module = $2`,
    [jobPostingId, module]
  );
  return rows[0] || null;
}

export async function upsertConfig(jobPostingId, module, { enabled, passScore, questionCount, timeLimitSeconds }) {
  const { rows } = await query(
    `INSERT INTO prescreen_config (job_posting_id, module, enabled, pass_score, question_count, time_limit_seconds)
          VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (job_posting_id, module) DO UPDATE SET
        enabled            = EXCLUDED.enabled,
        pass_score         = EXCLUDED.pass_score,
        question_count     = EXCLUDED.question_count,
        time_limit_seconds = EXCLUDED.time_limit_seconds,
        updated_at         = NOW()
     RETURNING module, enabled, pass_score, question_count, time_limit_seconds`,
    [jobPostingId, module, enabled, passScore, questionCount ?? null, timeLimitSeconds ?? null]
  );
  return rows[0];
}

// ------------------------------------------------------------
// MCQ questions (admin view — includes points + feedback)
// ------------------------------------------------------------
export async function getQuestionsAdmin(jobPostingId, module) {
  const { rows: questions } = await query(
    `SELECT id, job_posting_id, module, title, prompt, position
       FROM prescreen_questions
      WHERE job_posting_id = $1 AND module = $2
      ORDER BY position, id`,
    [jobPostingId, module]
  );
  if (questions.length === 0) return [];

  const ids = questions.map((q) => q.id);
  const { rows: options } = await query(
    `SELECT id, question_id, option_text, points, feedback
       FROM prescreen_options
      WHERE question_id = ANY($1::int[])
      ORDER BY id`,
    [ids]
  );
  const byQuestion = options.reduce((acc, o) => {
    (acc[o.question_id] ||= []).push(o);
    return acc;
  }, {});
  return questions.map((q) => ({ ...q, options: byQuestion[q.id] || [] }));
}

export async function createQuestion(jobPostingId, module, { title, prompt, options }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: posRows } = await client.query(
      'SELECT COALESCE(MAX(position) + 1, 0)::int AS pos FROM prescreen_questions WHERE job_posting_id = $1 AND module = $2',
      [jobPostingId, module]
    );
    const { rows } = await client.query(
      `INSERT INTO prescreen_questions (job_posting_id, module, title, prompt, position)
            VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
      [jobPostingId, module, title, prompt, posRows[0].pos]
    );
    const questionId = rows[0].id;
    await insertOptions(client, questionId, options);
    await client.query('COMMIT');
    return questionId;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function createQuestionsBulk(jobPostingId, module, questions) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: posRows } = await client.query(
      'SELECT COALESCE(MAX(position) + 1, 0)::int AS pos FROM prescreen_questions WHERE job_posting_id = $1 AND module = $2',
      [jobPostingId, module]
    );
    let pos = posRows[0].pos;
    for (const q of questions) {
      const { rows } = await client.query(
        `INSERT INTO prescreen_questions (job_posting_id, module, title, prompt, position)
              VALUES ($1, $2, $3, $4, $5)
           RETURNING id`,
        [jobPostingId, module, q.title, q.prompt, pos++]
      );
      await insertOptions(client, rows[0].id, q.options);
    }
    await client.query('COMMIT');
    return questions.length;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function updateQuestion(questionId, { title, prompt, options }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE prescreen_questions SET title = $2, prompt = $3 WHERE id = $1 RETURNING id`,
      [questionId, title, prompt]
    );
    if (!rows[0]) {
      await client.query('ROLLBACK');
      return false;
    }
    await client.query('DELETE FROM prescreen_options WHERE question_id = $1', [questionId]);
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
  const { rowCount } = await query('DELETE FROM prescreen_questions WHERE id = $1', [questionId]);
  return rowCount > 0;
}

async function insertOptions(client, questionId, options) {
  for (const opt of options) {
    await client.query(
      'INSERT INTO prescreen_options (question_id, option_text, points, feedback) VALUES ($1, $2, $3, $4)',
      [questionId, opt.text, opt.points, opt.feedback]
    );
  }
}

// ------------------------------------------------------------
// Coding exercises (admin view — includes tests)
// ------------------------------------------------------------
export async function getCodingAdmin(jobPostingId) {
  const { rows } = await query(
    `SELECT id, job_posting_id, title, prompt, language, starter_code, tests, position
       FROM prescreen_coding
      WHERE job_posting_id = $1
      ORDER BY position, id`,
    [jobPostingId]
  );
  return rows;
}

export async function getCodingById(exerciseId) {
  const { rows } = await query(
    `SELECT id, job_posting_id, title, prompt, language, starter_code, tests, position
       FROM prescreen_coding WHERE id = $1`,
    [exerciseId]
  );
  return rows[0] || null;
}

export async function createCoding(jobPostingId, { title, prompt, language, starterCode, tests }) {
  const { rows } = await query(
    `INSERT INTO prescreen_coding (job_posting_id, title, prompt, language, starter_code, tests, position)
          VALUES ($1, $2, $3, $4, $5, $6::jsonb,
                  (SELECT COALESCE(MAX(position) + 1, 0)::int FROM prescreen_coding WHERE job_posting_id = $1))
       RETURNING id, job_posting_id, title, prompt, language, starter_code, tests, position`,
    [jobPostingId, title, prompt, language, starterCode, JSON.stringify(tests)]
  );
  return rows[0];
}

export async function updateCoding(exerciseId, { title, prompt, language, starterCode, tests }) {
  const { rows } = await query(
    `UPDATE prescreen_coding
        SET title = $2, prompt = $3, language = $4, starter_code = $5, tests = $6::jsonb
      WHERE id = $1
       RETURNING id, job_posting_id, title, prompt, language, starter_code, tests, position`,
    [exerciseId, title, prompt, language, starterCode, JSON.stringify(tests)]
  );
  return rows[0] || null;
}

export async function deleteCoding(exerciseId) {
  const { rowCount } = await query('DELETE FROM prescreen_coding WHERE id = $1', [exerciseId]);
  return rowCount > 0;
}

// ------------------------------------------------------------
// Candidate-facing battery (one enabled module for a posting).
// MCQ options omit `points` so the answer key never reaches the client.
// ------------------------------------------------------------
export async function getMcqForCandidate(jobPostingId, module, limit) {
  const { rows: questions } = await query(
    `SELECT id, job_posting_id, module, title, prompt, position
       FROM prescreen_questions
      WHERE job_posting_id = $1 AND module = $2
      ORDER BY ${limit ? 'RANDOM()' : 'position, id'}
      ${limit ? 'LIMIT $3' : ''}`,
    limit ? [jobPostingId, module, limit] : [jobPostingId, module]
  );
  if (questions.length === 0) return [];

  const ids = questions.map((q) => q.id);
  const { rows: options } = await query(
    `SELECT id, question_id, option_text
       FROM prescreen_options
      WHERE question_id = ANY($1::int[])
      ORDER BY id`,
    [ids]
  );
  const byQuestion = options.reduce((acc, o) => {
    (acc[o.question_id] ||= []).push({ id: o.id, option_text: o.option_text });
    return acc;
  }, {});
  return questions.map((q) => ({ ...q, options: byQuestion[q.id] || [] }));
}

export async function getCodingForCandidate(jobPostingId) {
  const { rows } = await query(
    `SELECT id, job_posting_id, title, prompt, language, starter_code, position
       FROM prescreen_coding
      WHERE job_posting_id = $1
      ORDER BY position, id`,
    [jobPostingId]
  );
  return rows;
}

/**
 * Authoritative answer key for the SUBMITTED MCQ questions only. Ids that
 * don't belong to this posting+module are dropped, so the server never
 * trusts client-supplied scores. Returns a Map keyed by question id.
 */
export async function getMcqScoring(jobPostingId, module, questionIds) {
  if (!questionIds.length) return new Map();
  const { rows } = await query(
    `SELECT q.id AS question_id, o.id AS option_id, o.points, o.feedback
       FROM prescreen_questions q
       JOIN prescreen_options o ON o.question_id = q.id
      WHERE q.job_posting_id = $1 AND q.module = $2 AND q.id = ANY($3::int[])
      ORDER BY q.id, o.id`,
    [jobPostingId, module, questionIds]
  );
  const byQuestion = new Map();
  for (const row of rows) {
    if (!byQuestion.has(row.question_id)) {
      byQuestion.set(row.question_id, { questionId: row.question_id, maxPoints: 0, options: new Map() });
    }
    const q = byQuestion.get(row.question_id);
    q.options.set(row.option_id, { points: row.points, feedback: row.feedback });
    if (row.points > q.maxPoints) q.maxPoints = row.points;
  }
  return byQuestion;
}

// ------------------------------------------------------------
// Attempts
// ------------------------------------------------------------
export async function recordAttempt({ userId, jobPostingId, module, score, passed, timeSeconds, details }) {
  const { rows } = await query(
    `INSERT INTO prescreen_attempts (user_id, job_posting_id, module, score, passed, time_seconds, details)
          VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
       RETURNING id, score, passed, time_seconds, created_at`,
    [userId, jobPostingId, module, score, passed, timeSeconds ?? null, JSON.stringify(details ?? [])]
  );
  return rows[0];
}

/** This user's best attempt per module for a posting (for the candidate's own view). */
export async function getMyAttempts(userId, jobPostingId) {
  const { rows } = await query(
    `SELECT DISTINCT ON (module) module, score, passed, time_seconds, created_at
       FROM prescreen_attempts
      WHERE user_id = $1 AND job_posting_id = $2
      ORDER BY module, score DESC, created_at DESC`,
    [userId, jobPostingId]
  );
  return rows;
}

/**
 * HR results: best attempt per candidate per module for a posting, plus an
 * overall average across the modules the candidate has attempted.
 */
export async function getResultsForPosting(jobPostingId) {
  const { rows } = await query(
    `SELECT a.user_id, u.name, u.email, a.module,
            MAX(a.score)      AS best_score,
            BOOL_OR(a.passed) AS passed,
            COUNT(*)::int     AS attempts,
            MAX(a.created_at) AS last_attempt
       FROM prescreen_attempts a
       JOIN users u ON u.id = a.user_id
      WHERE a.job_posting_id = $1
      GROUP BY a.user_id, u.name, u.email, a.module
      ORDER BY u.name, a.module`,
    [jobPostingId]
  );

  const byUser = new Map();
  for (const r of rows) {
    if (!byUser.has(r.user_id)) {
      byUser.set(r.user_id, { userId: r.user_id, name: r.name, email: r.email, modules: {}, lastAttempt: r.last_attempt });
    }
    const u = byUser.get(r.user_id);
    u.modules[r.module] = { score: r.best_score, passed: r.passed, attempts: r.attempts };
    if (r.last_attempt > u.lastAttempt) u.lastAttempt = r.last_attempt;
  }
  return [...byUser.values()].map((u) => {
    const scores = Object.values(u.modules).map((m) => m.score);
    const overall = scores.length ? Math.round(scores.reduce((s, n) => s + n, 0) / scores.length) : 0;
    return { ...u, overall };
  });
}
