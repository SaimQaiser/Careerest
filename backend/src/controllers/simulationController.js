import { getOptionWithContext } from '../models/scenarioModel.js';
import { applyDecision, getOrCreateDemoUser } from '../models/progressModel.js';
import { progressForXp } from '../services/levelService.js';
import {
  getRoleById,
  getRolesForCareer,
  getRoleProgress,
  getScoringForScenarios,
  countQuestionsInRole,
  saveRoleResult,
  unlockedMap,
  ROUND_SIZE,
} from '../models/roleModel.js';
import { answerScore, timeBonus, finalScore, rating } from '../services/scoreService.js';

/**
 * POST /simulation/answer
 * Body: { optionId, userId? }
 * Records the decision, updates XP/level, and returns feedback.
 */
export async function answerScenario(req, res, next) {
  try {
    const optionId = Number(req.body.optionId);
    if (!Number.isInteger(optionId)) {
      return res.status(400).json({ error: 'optionId is required' });
    }

    const option = await getOptionWithContext(optionId);
    if (!option) {
      return res.status(404).json({ error: 'Option not found' });
    }

    const userId = Number(req.body.userId) || (await getOrCreateDemoUser());

    const progress = await applyDecision({
      userId,
      careerId: option.career_id,
      scenarioId: option.scenario_id,
      optionId: option.option_id,
      xpReward: option.xp_reward,
    });

    const beforeXp = progress.xp - option.xp_reward;
    const leveledUp = progressForXp(beforeXp).level < progress.level;

    res.json({
      feedback: option.feedback,
      xpEarned: option.xp_reward,
      leveledUp,
      progress: progressForXp(progress.xp),
      careerId: option.career_id,
      scenarioId: option.scenario_id,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /roles/:roleId/complete
 * Body: { answers: [{ scenarioId, optionId }], timeSeconds, userId? }
 * Scores the whole role (answers + time bonus), persists the best
 * result, and reports whether the next role is now unlocked.
 */
export async function completeRole(req, res, next) {
  try {
    const roleId = Number(req.params.roleId);
    if (!Number.isInteger(roleId)) {
      return res.status(400).json({ error: 'Invalid role id' });
    }

    const role = await getRoleById(roleId);
    if (!role) {
      return res.status(404).json({ error: 'Role not found' });
    }

    const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
    const chosen = new Map(); // scenarioId -> optionId (dedupes by scenario)
    for (const a of answers) {
      const sid = Number(a?.scenarioId);
      const oid = Number(a?.optionId);
      if (Number.isInteger(sid) && Number.isInteger(oid)) chosen.set(sid, oid);
    }

    // How many questions a valid session should contain for this role.
    const poolSize = await countQuestionsInRole(roleId);
    if (poolSize === 0) {
      return res.status(400).json({ error: 'This role has no questions yet.' });
    }
    const expected = Math.min(ROUND_SIZE, poolSize);

    // Score only the submitted questions, validated against the role's pool.
    const scoring = await getScoringForScenarios(roleId, [...chosen.keys()]);
    if (chosen.size !== expected || scoring.size !== expected) {
      return res.status(400).json({ error: `Answer all ${expected} questions before submitting the role.` });
    }

    const perQuestion = [];
    for (const [scenarioId, optionId] of chosen) {
      const q = scoring.get(scenarioId);
      if (!q || !q.options.has(optionId)) {
        return res.status(400).json({ error: 'Invalid answer submitted for this role.' });
      }
      perQuestion.push({ scenarioId, earnedXp: q.options.get(optionId), maxXp: q.maxXp });
    }

    const timeSeconds = Math.max(0, Math.round(Number(req.body.timeSeconds) || 0));
    const answer = answerScore(perQuestion);
    const bonus = timeBonus(timeSeconds, perQuestion.length);
    const final = finalScore(answer, bonus);
    const passed = final >= role.pass_score;

    const userId = Number(req.body.userId) || (await getOrCreateDemoUser());
    await saveRoleResult({
      userId,
      roleId,
      finalScore: final,
      answerScore: answer,
      timeSeconds,
      passed,
    });

    // Recompute whether the next role on the ladder is now unlocked.
    const roles = await getRolesForCareer(role.career_id);
    const progress = await getRoleProgress(userId, role.career_id);
    const unlocked = unlockedMap(roles, progress);
    const next = roles.find((r) => r.position === role.position + 1) || null;

    res.json({
      answerScore: answer,
      timeBonus: bonus,
      finalScore: final,
      rating: rating(final),
      passed,
      passScore: role.pass_score,
      timeSeconds,
      perQuestion,
      nextRole: next ? { id: next.id, title: next.title, unlocked: unlocked[next.id] } : null,
    });
  } catch (err) {
    next(err);
  }
}
