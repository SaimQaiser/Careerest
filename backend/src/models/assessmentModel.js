import { query } from '../database/db.js';

// ---- assessments -------------------------------------------
export async function createAssessment(userId) {
  const { rows } = await query(
    `INSERT INTO assessments (user_id, status) VALUES ($1, 'in_progress')
       RETURNING id, user_id, status, created_at`,
    [userId]
  );
  return rows[0];
}

export async function getAssessment(id, userId) {
  const { rows } = await query('SELECT * FROM assessments WHERE id = $1 AND user_id = $2', [id, userId]);
  return rows[0] || null;
}

export async function getActiveAssessment(userId) {
  const { rows } = await query(
    `SELECT * FROM assessments WHERE user_id = $1 AND status = 'in_progress'
      ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

export async function completeAssessment(id) {
  await query(`UPDATE assessments SET status = 'complete', completed_at = NOW() WHERE id = $1`, [id]);
}

// ---- answers -----------------------------------------------
export async function getAnswers(assessmentId) {
  const { rows } = await query(
    'SELECT step, question_key, question_text, answer FROM assessment_answers WHERE assessment_id = $1 ORDER BY step',
    [assessmentId]
  );
  return rows;
}

/** Answers as a { question_key: answer } map for the engine. */
export async function getAnswerMap(assessmentId) {
  const rows = await getAnswers(assessmentId);
  return Object.fromEntries(rows.map((r) => [r.question_key, r.answer]));
}

export async function saveAnswer(assessmentId, { step, questionKey, questionText, answer }) {
  await query(
    `INSERT INTO assessment_answers (assessment_id, step, question_key, question_text, answer)
          VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (assessment_id, question_key)
     DO UPDATE SET answer = EXCLUDED.answer, step = EXCLUDED.step`,
    [assessmentId, step, questionKey, questionText, answer]
  );
}

// ---- personality -------------------------------------------
export async function savePersonality(userId, assessmentId, p) {
  const { rows } = await query(
    `INSERT INTO personality_profiles
        (user_id, assessment_id, scores, strengths, weaknesses, risk_tolerance, learning_style, summary)
        VALUES ($1, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6, $7, $8)
        RETURNING *`,
    [
      userId,
      assessmentId,
      JSON.stringify(p.scores),
      JSON.stringify(p.strengths),
      JSON.stringify(p.weaknesses),
      p.riskTolerance,
      p.learningStyle,
      p.summary,
    ]
  );
  return rows[0];
}

export async function getLatestPersonality(userId) {
  const { rows } = await query(
    'SELECT * FROM personality_profiles WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
    [userId]
  );
  return rows[0] || null;
}

// ---- matches -----------------------------------------------
export async function saveMatches(userId, assessmentId, matches) {
  // Clear prior matches for this assessment, then insert fresh ranked set.
  await query('DELETE FROM career_matches WHERE assessment_id = $1', [assessmentId]);
  let rank = 1;
  for (const m of matches) {
    await query(
      `INSERT INTO career_matches
          (user_id, assessment_id, career_key, title, score, why, skills, salary, demand, growth, rank)
          VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, $10, $11)`,
      [
        userId,
        assessmentId,
        m.careerKey,
        m.title,
        m.score,
        m.why,
        JSON.stringify(m.skills),
        JSON.stringify(m.salary),
        m.demand,
        m.growth,
        rank++,
      ]
    );
  }
}

export async function getLatestMatches(userId) {
  const { rows } = await query(
    `SELECT * FROM career_matches
      WHERE assessment_id = (
        SELECT assessment_id FROM career_matches WHERE user_id = $1
        ORDER BY created_at DESC LIMIT 1
      )
      ORDER BY rank`,
    [userId]
  );
  return rows;
}
