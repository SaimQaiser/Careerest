import { query } from '../database/db.js';

export async function getAllCareers() {
  const { rows } = await query(
    `SELECT c.id, c.title, c.description, c.difficulty,
            COUNT(s.id)::int AS scenario_count
       FROM careers c
       LEFT JOIN scenarios s ON s.career_id = c.id
      GROUP BY c.id
      ORDER BY c.id`
  );
  return rows;
}

export async function getCareerById(careerId) {
  const { rows } = await query(
    'SELECT id, title, description, difficulty FROM careers WHERE id = $1',
    [careerId]
  );
  return rows[0] || null;
}

/**
 * All scenarios for a career, each with its options nested.
 * Options omit feedback so it is only revealed after answering.
 */
export async function getScenariosForCareer(careerId) {
  const { rows: scenarios } = await query(
    `SELECT id, career_id, title, description, position
       FROM scenarios
      WHERE career_id = $1
      ORDER BY position, id`,
    [careerId]
  );

  if (scenarios.length === 0) return [];

  const ids = scenarios.map((s) => s.id);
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

  return scenarios.map((s) => ({ ...s, options: optionsByScenario[s.id] || [] }));
}
