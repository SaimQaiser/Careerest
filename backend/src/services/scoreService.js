// ------------------------------------------------------------
// Role scoring (deterministic)
// ------------------------------------------------------------
// A role is a multi-question scenario. The answer score is the
// percentage of XP earned out of the best possible XP. Finishing
// quickly adds a small speed bonus, but the bonus can never lower
// a score and the pass/unlock gate is judged on the answer score
// plus bonus (speed never penalizes — see timeBonus).
// ------------------------------------------------------------

const TARGET_SECONDS_PER_QUESTION = 25; // comfortable pace
const MAX_TIME_BONUS = 10; // percentage points

/**
 * Percentage of XP earned across a role's questions.
 * @param {{ earnedXp:number, maxXp:number }[]} questions
 * @returns {number} 0-100, rounded
 */
export function answerScore(questions) {
  const totalMax = questions.reduce((sum, q) => sum + (q.maxXp || 0), 0);
  if (totalMax <= 0) return 0;
  const totalEarned = questions.reduce((sum, q) => sum + (q.earnedXp || 0), 0);
  return Math.round((totalEarned / totalMax) * 100);
}

/**
 * Speed bonus in percentage points. Finishing at or under par
 * (TARGET_SECONDS_PER_QUESTION * questionCount) earns up to
 * MAX_TIME_BONUS; going over par earns 0 (never a penalty).
 */
export function timeBonus(timeSeconds, questionCount) {
  const par = TARGET_SECONDS_PER_QUESTION * Math.max(1, questionCount);
  if (!Number.isFinite(timeSeconds) || timeSeconds <= 0) return 0;
  if (timeSeconds >= par) return 0;
  const bonus = Math.round((MAX_TIME_BONUS * (par - timeSeconds)) / par);
  return Math.max(0, Math.min(MAX_TIME_BONUS, bonus));
}

/** Final score = answer score + time bonus, capped at 100. */
export function finalScore(answer, bonus) {
  return Math.min(100, Math.max(0, Math.round(answer) + Math.round(bonus)));
}

/** Qualitative label for a final score. */
export function rating(score) {
  if (score >= 90) return 'Outstanding';
  if (score >= 80) return 'Strong';
  if (score >= 60) return 'Needs work';
  return 'Struggled';
}
