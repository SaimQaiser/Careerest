import {
  MCQ_MODULES, MODULES,
  getConfig, upsertConfig,
  getQuestionsAdmin, createQuestion, createQuestionsBulk, updateQuestion, deleteQuestion,
  getCodingAdmin, createCoding, updateCoding, deleteCoding,
  getResultsForPosting,
} from '../models/prescreenModel.js';
import { getPostingById } from '../models/jobPostingModel.js';
import { parseQuestionBank } from '../services/prescreenImport.js';
import { generateQuestion as aiGenerateQuestion, MissingApiKeyError } from '../services/ai/questionGenerator.js';

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const isMcqModule = (m) => MCQ_MODULES.includes(m);
const isModule = (m) => MODULES.includes(m);

const MODULE_LABELS = {
  hr_assessment: 'HR Assessment',
  coding: 'Coding Exercise',
  technical: 'Technical Scenario',
  cognitive: 'Cognitive Ability',
};

/** Validate an MCQ question payload → { ok, error?, value? }. */
function parseMcqQuestion(body) {
  const title = str(body.title);
  const prompt = str(body.prompt);
  if (!title) return { ok: false, error: 'Question title is required.' };

  const rawOptions = Array.isArray(body.options) ? body.options : [];
  if (rawOptions.length < 2 || rawOptions.length > 5) {
    return { ok: false, error: 'A question needs between 2 and 5 options.' };
  }
  const options = [];
  for (const o of rawOptions) {
    const text = str(o.text);
    const feedback = str(o.feedback);
    const points = Number(o.points);
    if (!text) return { ok: false, error: 'Every option needs text.' };
    if (!Number.isInteger(points) || points < 0 || points > 100) {
      return { ok: false, error: 'Option points must be an integer between 0 and 100.' };
    }
    options.push({ text, points, feedback });
  }
  if (!options.some((o) => o.points > 0)) {
    return { ok: false, error: 'At least one option should award points (the correct answer).' };
  }
  return { ok: true, value: { title, prompt, options } };
}

async function ensurePosting(postingId, res) {
  const posting = await getPostingById(postingId);
  if (!posting) { res.status(404).json({ error: 'Job posting not found' }); return null; }
  return posting;
}

// ============================================================
// Overview — config + counts for every module of a posting
// ============================================================
export async function getPostingPrescreen(req, res, next) {
  try {
    const postingId = Number(req.params.postingId);
    if (!Number.isInteger(postingId)) return res.status(400).json({ error: 'Invalid posting id' });
    const posting = await ensurePosting(postingId, res);
    if (!posting) return;

    const configRows = await getConfig(postingId);
    const configByModule = Object.fromEntries(configRows.map((c) => [c.module, c]));
    const coding = await getCodingAdmin(postingId);

    const modules = {};
    for (const m of MODULES) {
      const cfg = configByModule[m] || { module: m, enabled: false, pass_score: 70, question_count: null, time_limit_seconds: null };
      let count = 0;
      if (m === 'coding') count = coding.length;
      else count = (await getQuestionsAdmin(postingId, m)).length;
      modules[m] = { label: MODULE_LABELS[m], config: cfg, count };
    }
    res.json({ posting, modules });
  } catch (err) { next(err); }
}

export async function saveConfig(req, res, next) {
  try {
    const postingId = Number(req.params.postingId);
    const module = req.params.module;
    if (!Number.isInteger(postingId)) return res.status(400).json({ error: 'Invalid posting id' });
    if (!isModule(module)) return res.status(400).json({ error: 'Unknown module' });
    const posting = await ensurePosting(postingId, res);
    if (!posting) return;

    const passScore = req.body.passScore == null ? 70 : Number(req.body.passScore);
    if (!Number.isInteger(passScore) || passScore < 0 || passScore > 100) {
      return res.status(400).json({ error: 'Pass score must be an integer between 0 and 100.' });
    }
    const questionCount = req.body.questionCount == null || req.body.questionCount === ''
      ? null : Number(req.body.questionCount);
    if (questionCount != null && (!Number.isInteger(questionCount) || questionCount < 1)) {
      return res.status(400).json({ error: 'Question count must be a positive integer or blank.' });
    }
    const timeLimitSeconds = req.body.timeLimitSeconds == null || req.body.timeLimitSeconds === ''
      ? null : Number(req.body.timeLimitSeconds);
    if (timeLimitSeconds != null && (!Number.isInteger(timeLimitSeconds) || timeLimitSeconds < 0)) {
      return res.status(400).json({ error: 'Time limit must be a non-negative integer (seconds) or blank.' });
    }

    const saved = await upsertConfig(postingId, module, {
      enabled: req.body.enabled !== false,
      passScore, questionCount, timeLimitSeconds,
    });
    res.json(saved);
  } catch (err) { next(err); }
}

// ============================================================
// MCQ questions
// ============================================================
export async function listQuestions(req, res, next) {
  try {
    const postingId = Number(req.params.postingId);
    const module = req.params.module;
    if (!Number.isInteger(postingId)) return res.status(400).json({ error: 'Invalid posting id' });
    if (!isMcqModule(module)) return res.status(400).json({ error: 'Not an MCQ module' });
    const posting = await ensurePosting(postingId, res);
    if (!posting) return;
    res.json({ posting, questions: await getQuestionsAdmin(postingId, module) });
  } catch (err) { next(err); }
}

export async function addQuestion(req, res, next) {
  try {
    const postingId = Number(req.params.postingId);
    const module = req.params.module;
    if (!Number.isInteger(postingId)) return res.status(400).json({ error: 'Invalid posting id' });
    if (!isMcqModule(module)) return res.status(400).json({ error: 'Not an MCQ module' });
    const posting = await ensurePosting(postingId, res);
    if (!posting) return;
    const parsed = parseMcqQuestion(req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    const id = await createQuestion(postingId, module, parsed.value);
    res.status(201).json({ id });
  } catch (err) { next(err); }
}

export async function editQuestion(req, res, next) {
  try {
    const questionId = Number(req.params.questionId);
    if (!Number.isInteger(questionId)) return res.status(400).json({ error: 'Invalid question id' });
    const parsed = parseMcqQuestion(req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    const ok = await updateQuestion(questionId, parsed.value);
    if (!ok) return res.status(404).json({ error: 'Question not found' });
    res.json({ updated: true });
  } catch (err) { next(err); }
}

export async function removeQuestion(req, res, next) {
  try {
    const questionId = Number(req.params.questionId);
    if (!Number.isInteger(questionId)) return res.status(400).json({ error: 'Invalid question id' });
    const ok = await deleteQuestion(questionId);
    if (!ok) return res.status(404).json({ error: 'Question not found' });
    res.json({ deleted: true });
  } catch (err) { next(err); }
}

/** POST .../import  { format: 'csv'|'json', content } */
export async function importQuestions(req, res, next) {
  try {
    const postingId = Number(req.params.postingId);
    const module = req.params.module;
    if (!Number.isInteger(postingId)) return res.status(400).json({ error: 'Invalid posting id' });
    if (!isMcqModule(module)) return res.status(400).json({ error: 'Not an MCQ module' });
    const posting = await ensurePosting(postingId, res);
    if (!posting) return;

    const parsed = parseQuestionBank({ format: req.body.format, content: req.body.content });
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });

    const valid = [];
    for (const q of parsed.questions) {
      const v = parseMcqQuestion(q);
      if (!v.ok) return res.status(400).json({ error: `“${q.title || 'Untitled'}”: ${v.error}` });
      valid.push(v.value);
    }
    if (valid.length === 0) return res.status(400).json({ error: 'No valid questions found in the file.' });

    const imported = await createQuestionsBulk(postingId, module, valid);
    res.status(201).json({ imported });
  } catch (err) { next(err); }
}

/** POST .../generate { topic? } — AI-drafted MCQ question (review before save). */
export async function generateQuestion(req, res, next) {
  try {
    const postingId = Number(req.params.postingId);
    const module = req.params.module;
    if (!Number.isInteger(postingId)) return res.status(400).json({ error: 'Invalid posting id' });
    if (!isMcqModule(module)) return res.status(400).json({ error: 'Not an MCQ module' });
    const posting = await ensurePosting(postingId, res);
    if (!posting) return;

    const draft = await aiGenerateQuestion({
      careerTitle: posting.department || 'this company',
      roleTitle: `${posting.title} — ${MODULE_LABELS[module]} pre-screening`,
      topic: req.body?.topic,
    });
    // Map the simulation-question shape to the prescreen shape.
    res.json({
      title: draft.title || '',
      prompt: draft.description || '',
      options: (draft.options || []).map((o) => ({ text: o.text, points: o.xp ?? 0, feedback: o.feedback || '' })),
    });
  } catch (err) {
    if (err instanceof MissingApiKeyError) return res.status(503).json({ error: err.message });
    if (err?.status === 401) {
      return res.status(503).json({ error: 'The configured ANTHROPIC_API_KEY was rejected. Check the key in backend/.env.' });
    }
    next(err);
  }
}

// ============================================================
// Coding exercises
// ============================================================
function parseCoding(body) {
  const title = str(body.title);
  const prompt = str(body.prompt);
  const language = str(body.language) || 'python';
  const starterCode = typeof body.starterCode === 'string' ? body.starterCode : '';
  if (!title) return { ok: false, error: 'Exercise title is required.' };

  const rawTests = Array.isArray(body.tests) ? body.tests : [];
  if (rawTests.length === 0) return { ok: false, error: 'Add at least one test case.' };
  const tests = rawTests.map((t) => ({
    input: typeof t.input === 'string' ? t.input : String(t.input ?? ''),
    expectedOutput: typeof t.expectedOutput === 'string' ? t.expectedOutput : String(t.expectedOutput ?? ''),
  }));
  return { ok: true, value: { title, prompt, language, starterCode, tests } };
}

export async function listCoding(req, res, next) {
  try {
    const postingId = Number(req.params.postingId);
    if (!Number.isInteger(postingId)) return res.status(400).json({ error: 'Invalid posting id' });
    const posting = await ensurePosting(postingId, res);
    if (!posting) return;
    res.json({ posting, exercises: await getCodingAdmin(postingId) });
  } catch (err) { next(err); }
}

export async function addCoding(req, res, next) {
  try {
    const postingId = Number(req.params.postingId);
    if (!Number.isInteger(postingId)) return res.status(400).json({ error: 'Invalid posting id' });
    const posting = await ensurePosting(postingId, res);
    if (!posting) return;
    const parsed = parseCoding(req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    res.status(201).json(await createCoding(postingId, parsed.value));
  } catch (err) { next(err); }
}

export async function editCoding(req, res, next) {
  try {
    const exerciseId = Number(req.params.exerciseId);
    if (!Number.isInteger(exerciseId)) return res.status(400).json({ error: 'Invalid exercise id' });
    const parsed = parseCoding(req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    const row = await updateCoding(exerciseId, parsed.value);
    if (!row) return res.status(404).json({ error: 'Exercise not found' });
    res.json(row);
  } catch (err) { next(err); }
}

export async function removeCoding(req, res, next) {
  try {
    const exerciseId = Number(req.params.exerciseId);
    if (!Number.isInteger(exerciseId)) return res.status(400).json({ error: 'Invalid exercise id' });
    const ok = await deleteCoding(exerciseId);
    if (!ok) return res.status(404).json({ error: 'Exercise not found' });
    res.json({ deleted: true });
  } catch (err) { next(err); }
}

// ============================================================
// Results dashboard
// ============================================================
export async function results(req, res, next) {
  try {
    const postingId = Number(req.params.postingId);
    if (!Number.isInteger(postingId)) return res.status(400).json({ error: 'Invalid posting id' });
    const posting = await ensurePosting(postingId, res);
    if (!posting) return;
    res.json({ posting, candidates: await getResultsForPosting(postingId) });
  } catch (err) { next(err); }
}
