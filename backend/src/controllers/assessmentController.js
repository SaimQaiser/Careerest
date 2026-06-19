import {
  createAssessment,
  getAssessment,
  getActiveAssessment,
  completeAssessment,
  getAnswers,
  getAnswerMap,
  saveAnswer,
  savePersonality,
  getLatestPersonality,
  saveMatches,
  getLatestMatches,
} from '../models/assessmentModel.js';
import { getFullProfile } from '../models/profileModel.js';
import { nextQuestion, getQuestion, analyzePersonality, matchCareers } from '../services/ai/index.js';

/**
 * POST /assessment/start — resume the active run or open a new one,
 * and return the first/next question.
 */
export async function start(req, res, next) {
  try {
    let assessment = await getActiveAssessment(req.userId);
    if (!assessment) assessment = await createAssessment(req.userId);

    const answers = await getAnswerMap(assessment.id);
    const next = nextQuestion(answers);
    res.json({ assessmentId: assessment.id, answers, ...next });
  } catch (err) {
    next(err);
  }
}

/** GET /assessment/:id/next — the next adaptive question. */
export async function next(req, res, nextFn) {
  try {
    const assessment = await getAssessment(Number(req.params.id), req.userId);
    if (!assessment) return res.status(404).json({ error: 'Assessment not found' });
    const answers = await getAnswerMap(assessment.id);
    res.json({ assessmentId: assessment.id, ...nextQuestion(answers) });
  } catch (err) {
    nextFn(err);
  }
}

/**
 * POST /assessment/:id/answer { questionKey, value }
 * Records the answer and returns the following question (or done).
 */
export async function answer(req, res, nextFn) {
  try {
    const assessment = await getAssessment(Number(req.params.id), req.userId);
    if (!assessment) return res.status(404).json({ error: 'Assessment not found' });
    if (assessment.status === 'complete') {
      return res.status(409).json({ error: 'Assessment already complete' });
    }

    const { questionKey, value } = req.body;
    const question = getQuestion(questionKey);
    if (!question) return res.status(400).json({ error: 'Unknown question' });

    const option = question.options.find((o) => o.value === value);
    const answerLabel = option ? option.label : String(value ?? '');
    if (!answerLabel) return res.status(400).json({ error: 'An answer value is required' });

    // step = position of this question in the current adaptive flow
    const before = await getAnswerMap(assessment.id);
    const stepInfo = nextQuestion(before);
    await saveAnswer(assessment.id, {
      step: stepInfo.step || 1,
      questionKey,
      questionText: question.text,
      answer: value,
    });

    const answers = await getAnswerMap(assessment.id);
    res.json({ assessmentId: assessment.id, saved: { questionKey, value, label: answerLabel }, ...nextQuestion(answers) });
  } catch (err) {
    nextFn(err);
  }
}

/**
 * POST /assessment/:id/complete
 * Runs the engine: persists personality profile + career matches.
 */
export async function complete(req, res, nextFn) {
  try {
    const assessment = await getAssessment(Number(req.params.id), req.userId);
    if (!assessment) return res.status(404).json({ error: 'Assessment not found' });

    const answers = await getAnswerMap(assessment.id);
    const flow = nextQuestion(answers);
    if (!flow.done) {
      return res.status(400).json({ error: 'Assessment is not finished yet', ...flow });
    }

    const { profile, skills } = await getFullProfile(req.userId);
    const goals = Array.isArray(profile?.goals) ? profile.goals : [];

    const personality = analyzePersonality({ profile, skills, answers });
    const matches = matchCareers({ scores: personality.scores, skills, goals });

    const savedPersonality = await savePersonality(req.userId, assessment.id, personality);
    await saveMatches(req.userId, assessment.id, matches);
    await completeAssessment(assessment.id);

    res.json({ personality: savedPersonality, matches: await getLatestMatches(req.userId) });
  } catch (err) {
    nextFn(err);
  }
}

/** GET /assessment/:id — full transcript for review. */
export async function getOne(req, res, nextFn) {
  try {
    const assessment = await getAssessment(Number(req.params.id), req.userId);
    if (!assessment) return res.status(404).json({ error: 'Assessment not found' });
    const answers = await getAnswers(assessment.id);
    res.json({ assessment, answers, ...nextQuestion(await getAnswerMap(assessment.id)) });
  } catch (err) {
    nextFn(err);
  }
}

/** GET /personality — latest personality profile. */
export async function personality(req, res, nextFn) {
  try {
    res.json(await getLatestPersonality(req.userId));
  } catch (err) {
    nextFn(err);
  }
}

/** GET /matches — latest ranked career matches. */
export async function matches(req, res, nextFn) {
  try {
    res.json(await getLatestMatches(req.userId));
  } catch (err) {
    nextFn(err);
  }
}
