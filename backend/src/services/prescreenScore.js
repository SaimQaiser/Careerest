// ------------------------------------------------------------
// Pre-screening scoring (deterministic)
// ------------------------------------------------------------
// MCQ modules reuse the role-scoring idea: a candidate's score is the
// percentage of points earned out of the best possible points across
// the served questions. Coding is the percentage of hidden tests passed.
// `passed` is judged against the module's configured pass_score.
// ------------------------------------------------------------

import { answerScore } from './scoreService.js';

/**
 * Grade an MCQ submission against the authoritative answer key.
 * @param {Map} scoringMap  question id -> { maxPoints, options: Map(optionId -> {points, feedback}) }
 * @param {{questionId:number, optionId:number}[]} answers
 * @returns {{ score:number, breakdown:object[] }}
 */
export function gradeMcq(scoringMap, answers) {
  const breakdown = [];
  const perQuestion = [];

  for (const [questionId, q] of scoringMap.entries()) {
    const chosen = answers.find((a) => Number(a.questionId) === questionId);
    const option = chosen ? q.options.get(Number(chosen.optionId)) : null;
    const earned = option ? option.points : 0;
    perQuestion.push({ earnedXp: earned, maxXp: q.maxPoints });
    breakdown.push({
      questionId,
      optionId: chosen?.optionId ?? null,
      earned,
      max: q.maxPoints,
      feedback: option?.feedback || '',
    });
  }

  return { score: answerScore(perQuestion), breakdown };
}

/**
 * Grade a coding submission from per-test results.
 * @param {{passed:boolean}[]} testResults
 */
export function gradeCoding(testResults) {
  if (!testResults.length) return 0;
  const passed = testResults.filter((t) => t.passed).length;
  return Math.round((passed / testResults.length) * 100);
}

/** Did the score clear the module's configured threshold? */
export function isPassing(score, passScore) {
  return score >= (Number.isFinite(passScore) ? passScore : 70);
}
