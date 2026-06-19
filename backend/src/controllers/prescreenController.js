import {
  MCQ_MODULES, MODULES,
  getModuleConfig,
  getMcqForCandidate, getMcqScoring,
  getCodingForCandidate, getCodingById,
  recordAttempt, getMyAttempts,
} from '../models/prescreenModel.js';
import { getAssignmentsForUser, getAssignment, getPostingById } from '../models/jobPostingModel.js';
import { getConfig } from '../models/prescreenModel.js';
import { gradeMcq, gradeCoding, isPassing } from '../services/prescreenScore.js';
import { runCode, CodeExecutionError } from '../services/piston.js';

const isModule = (m) => MODULES.includes(m);

/**
 * The modules a candidate may take for a posting = the assignment's module
 * list (empty list means "all enabled") intersected with the modules the
 * company actually enabled. Returns a Set, or null if not assigned.
 */
async function allowedModules(userId, jobPostingId) {
  const assignment = await getAssignment(jobPostingId, userId);
  if (!assignment) return null;
  const enabled = (await getConfig(jobPostingId)).filter((c) => c.enabled).map((c) => c.module);
  const assigned = Array.isArray(assignment.modules) && assignment.modules.length
    ? assignment.modules
    : enabled; // empty assignment = all enabled
  return new Set(enabled.filter((m) => assigned.includes(m)));
}

// ------------------------------------------------------------
// GET /prescreen/postings — postings this candidate is assigned to
// ------------------------------------------------------------
export async function listPostings(req, res, next) {
  try {
    const rows = await getAssignmentsForUser(req.userId);
    const postings = [];
    for (const r of rows) {
      const allowed = await allowedModules(req.userId, r.job_posting_id);
      postings.push({
        jobPostingId: r.job_posting_id,
        title: r.title,
        department: r.department,
        status: r.status,
        modules: allowed ? [...allowed] : [],
      });
    }
    res.json({ postings });
  } catch (err) { next(err); }
}

// ------------------------------------------------------------
// GET /prescreen/postings/:postingId/module/:module — battery
// ------------------------------------------------------------
export async function getBattery(req, res, next) {
  try {
    const jobPostingId = Number(req.params.postingId);
    const module = req.params.module;
    if (!Number.isInteger(jobPostingId)) return res.status(400).json({ error: 'Invalid posting id' });
    if (!isModule(module)) return res.status(400).json({ error: 'Unknown module' });

    const posting = await getPostingById(jobPostingId);
    if (!posting) return res.status(404).json({ error: 'Job posting not found' });

    const allowed = await allowedModules(req.userId, jobPostingId);
    if (!allowed) return res.status(403).json({ error: 'You are not assigned to this job posting.' });
    if (!allowed.has(module)) return res.status(403).json({ error: 'This test was not assigned to you.' });

    const config = await getModuleConfig(jobPostingId, module);
    if (!config || !config.enabled) {
      return res.status(404).json({ error: 'This module is not available for this job posting.' });
    }

    if (module === 'coding') {
      const exercises = await getCodingForCandidate(jobPostingId);
      return res.json({ posting, module, config, exercises });
    }

    const questions = await getMcqForCandidate(jobPostingId, module, config.question_count || null);
    res.json({ posting, module, config, questions });
  } catch (err) { next(err); }
}

// ------------------------------------------------------------
// POST /prescreen/postings/:postingId/module/:module/submit  (MCQ)
// ------------------------------------------------------------
export async function submitModule(req, res, next) {
  try {
    const jobPostingId = Number(req.params.postingId);
    const module = req.params.module;
    if (!Number.isInteger(jobPostingId)) return res.status(400).json({ error: 'Invalid posting id' });
    if (!MCQ_MODULES.includes(module)) return res.status(400).json({ error: 'Not an MCQ module' });

    const allowed = await allowedModules(req.userId, jobPostingId);
    if (!allowed || !allowed.has(module)) return res.status(403).json({ error: 'This test was not assigned to you.' });

    const config = await getModuleConfig(jobPostingId, module);
    if (!config || !config.enabled) return res.status(404).json({ error: 'This module is not available.' });

    const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
    if (answers.length === 0) return res.status(400).json({ error: 'No answers submitted.' });

    const questionIds = answers.map((a) => Number(a.questionId)).filter(Number.isInteger);
    const scoring = await getMcqScoring(jobPostingId, module, questionIds);
    if (scoring.size === 0) return res.status(400).json({ error: 'Submitted questions do not belong to this module.' });

    const { score, breakdown } = gradeMcq(scoring, answers);
    const passed = isPassing(score, config.pass_score);
    const timeSeconds = Number.isInteger(req.body.timeSeconds) ? req.body.timeSeconds : null;

    await recordAttempt({ userId: req.userId, jobPostingId, module, score, passed, timeSeconds, details: breakdown });
    res.json({ score, passed, passScore: config.pass_score, breakdown });
  } catch (err) { next(err); }
}

// ------------------------------------------------------------
// POST /prescreen/coding/:exerciseId/submit  { source }
// ------------------------------------------------------------
export async function submitCoding(req, res, next) {
  try {
    const exerciseId = Number(req.params.exerciseId);
    if (!Number.isInteger(exerciseId)) return res.status(400).json({ error: 'Invalid exercise id' });
    const source = typeof req.body.source === 'string' ? req.body.source : '';
    if (!source.trim()) return res.status(400).json({ error: 'Write some code before submitting.' });

    const exercise = await getCodingById(exerciseId);
    if (!exercise) return res.status(404).json({ error: 'Exercise not found' });

    const allowed = await allowedModules(req.userId, exercise.job_posting_id);
    if (!allowed || !allowed.has('coding')) return res.status(403).json({ error: 'This test was not assigned to you.' });

    const config = await getModuleConfig(exercise.job_posting_id, 'coding');
    if (!config || !config.enabled) return res.status(404).json({ error: 'Coding is not available for this posting.' });

    const tests = Array.isArray(exercise.tests) ? exercise.tests : [];
    if (tests.length === 0) return res.status(400).json({ error: 'This exercise has no tests configured.' });

    const results = [];
    for (const t of tests) {
      const { stdout, stderr } = await runCode({
        language: exercise.language,
        source,
        stdin: String(t.input ?? ''),
      });
      const expected = String(t.expectedOutput ?? '').trim();
      const actual = String(stdout ?? '').trim();
      results.push({ passed: actual === expected, stderr: stderr || '' });
    }

    const score = gradeCoding(results);
    const passed = isPassing(score, config.pass_score);
    const summary = results.map((r, i) => ({ index: i + 1, passed: r.passed, stderr: r.stderr }));

    await recordAttempt({
      userId: req.userId, jobPostingId: exercise.job_posting_id, module: 'coding',
      score, passed, timeSeconds: null, details: { exerciseId, results: summary },
    });
    res.json({ score, passed, passScore: config.pass_score, total: results.length, results: summary });
  } catch (err) {
    if (err instanceof CodeExecutionError) return res.status(503).json({ error: err.message });
    next(err);
  }
}

// ------------------------------------------------------------
// GET /prescreen/postings/:postingId/results — candidate's own scores
// ------------------------------------------------------------
export async function myResults(req, res, next) {
  try {
    const jobPostingId = Number(req.params.postingId);
    if (!Number.isInteger(jobPostingId)) return res.status(400).json({ error: 'Invalid posting id' });
    res.json({ attempts: await getMyAttempts(req.userId, jobPostingId) });
  } catch (err) { next(err); }
}
