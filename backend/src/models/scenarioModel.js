import { query } from '../database/db.js';

/** Fetch a single option together with its parent scenario + career. */
export async function getOptionWithContext(optionId) {
  const { rows } = await query(
    `SELECT o.id          AS option_id,
            o.option_text,
            o.xp_reward,
            o.feedback,
            s.id          AS scenario_id,
            s.title       AS scenario_title,
            c.id          AS career_id,
            c.title       AS career_title
       FROM scenario_options o
       JOIN scenarios s ON s.id = o.scenario_id
       JOIN careers   c ON c.id = s.career_id
      WHERE o.id = $1`,
    [optionId]
  );
  return rows[0] || null;
}
