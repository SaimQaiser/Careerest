import { query } from '../database/db.js';

export async function getProfile(userId) {
  const { rows } = await query('SELECT * FROM profiles WHERE user_id = $1', [userId]);
  return rows[0] || null;
}

/**
 * Upsert profile fields. Only the provided keys are written; omitted
 * keys keep their existing value via COALESCE.
 */
export async function upsertProfile(userId, { age, country, education, situation, goals, onboardingComplete }) {
  const { rows } = await query(
    `INSERT INTO profiles (user_id, age, country, education, situation, goals, onboarding_complete, updated_at)
          VALUES ($1, $2, $3, $4, $5, COALESCE($6::jsonb, '[]'::jsonb), COALESCE($7, FALSE), NOW())
     ON CONFLICT (user_id) DO UPDATE SET
          age                 = COALESCE($2, profiles.age),
          country             = COALESCE($3, profiles.country),
          education           = COALESCE($4, profiles.education),
          situation           = COALESCE($5, profiles.situation),
          goals               = COALESCE($6::jsonb, profiles.goals),
          onboarding_complete = COALESCE($7, profiles.onboarding_complete),
          updated_at          = NOW()
       RETURNING *`,
    [
      userId,
      age ?? null,
      country ?? null,
      education ?? null,
      situation ?? null,
      goals != null ? JSON.stringify(goals) : null,
      onboardingComplete ?? null,
    ]
  );
  return rows[0];
}

export async function getSkills(userId) {
  const { rows } = await query(
    'SELECT skill, rating FROM user_skills WHERE user_id = $1 ORDER BY skill',
    [userId]
  );
  return rows;
}

/** Replace the user's skill ratings with the supplied set. */
export async function setSkills(userId, skills = []) {
  await query('DELETE FROM user_skills WHERE user_id = $1', [userId]);
  for (const { skill, rating } of skills) {
    if (!skill) continue;
    const r = Math.max(1, Math.min(10, Number(rating) || 1));
    await query(
      `INSERT INTO user_skills (user_id, skill, rating) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, skill) DO UPDATE SET rating = EXCLUDED.rating`,
      [userId, skill, r]
    );
  }
  return getSkills(userId);
}

/** Everything the portal needs about a user in one shot. */
export async function getFullProfile(userId) {
  const [profile, skills] = await Promise.all([getProfile(userId), getSkills(userId)]);
  return { profile, skills };
}
