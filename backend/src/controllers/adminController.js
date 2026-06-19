import {
  createCareer, updateCareer, deleteCareer,
  createRole, updateRole, deleteRole, getRoleRow,
  getAdminOverview, getQuestionsAdmin,
  createQuestion, updateQuestion, deleteQuestion,
} from '../models/adminModel.js';
import { getCareerById } from '../models/careerModel.js';
import { generateQuestion as aiGenerateQuestion, MissingApiKeyError } from '../services/ai/questionGenerator.js';

const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

const str = (v) => (typeof v === 'string' ? v.trim() : '');

/** Validate a question payload. Returns { ok, error?, value? }. */
function parseQuestion(body) {
  const title = str(body.title);
  const description = str(body.description);
  if (!title || !description) return { ok: false, error: 'Question title and description are required.' };

  const rawOptions = Array.isArray(body.options) ? body.options : [];
  if (rawOptions.length < 2 || rawOptions.length > 5) {
    return { ok: false, error: 'A question needs between 2 and 5 options.' };
  }
  const options = [];
  for (const o of rawOptions) {
    const text = str(o.text);
    const feedback = str(o.feedback);
    const xp = Number(o.xp);
    if (!text || !feedback) return { ok: false, error: 'Every option needs text and feedback.' };
    if (!Number.isInteger(xp) || xp < 0 || xp > 100) {
      return { ok: false, error: 'Option XP must be an integer between 0 and 100.' };
    }
    options.push({ text, xp, feedback });
  }
  if (!options.some((o) => o.xp > 0)) {
    return { ok: false, error: 'At least one option should award XP (the strong answer).' };
  }
  return { ok: true, value: { title, description, options } };
}

// ============================================================
// Overview
// ============================================================
export async function overview(_req, res, next) {
  try {
    res.json({ careers: await getAdminOverview() });
  } catch (err) { next(err); }
}

// ============================================================
// Careers
// ============================================================
export async function addCareer(req, res, next) {
  try {
    const title = str(req.body.title);
    const description = str(req.body.description);
    const difficulty = DIFFICULTIES.includes(req.body.difficulty) ? req.body.difficulty : 'Beginner';
    if (!title || !description) return res.status(400).json({ error: 'Title and description are required.' });
    res.status(201).json(await createCareer({ title, description, difficulty }));
  } catch (err) { next(err); }
}

export async function editCareer(req, res, next) {
  try {
    const id = Number(req.params.id);
    const title = str(req.body.title);
    const description = str(req.body.description);
    const difficulty = DIFFICULTIES.includes(req.body.difficulty) ? req.body.difficulty : 'Beginner';
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid career id' });
    if (!title || !description) return res.status(400).json({ error: 'Title and description are required.' });
    const row = await updateCareer(id, { title, description, difficulty });
    if (!row) return res.status(404).json({ error: 'Career not found' });
    res.json(row);
  } catch (err) { next(err); }
}

export async function removeCareer(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid career id' });
    const ok = await deleteCareer(id);
    if (!ok) return res.status(404).json({ error: 'Career not found' });
    res.json({ deleted: true });
  } catch (err) { next(err); }
}

// ============================================================
// Roles
// ============================================================
export async function addRole(req, res, next) {
  try {
    const careerId = Number(req.params.careerId);
    const title = str(req.body.title);
    const blurb = str(req.body.blurb);
    const passScore = req.body.passScore == null ? 80 : Number(req.body.passScore);
    if (!Number.isInteger(careerId)) return res.status(400).json({ error: 'Invalid career id' });
    if (!title || !blurb) return res.status(400).json({ error: 'Role title and blurb are required.' });
    if (!Number.isInteger(passScore) || passScore < 0 || passScore > 100) {
      return res.status(400).json({ error: 'Pass score must be an integer between 0 and 100.' });
    }
    res.status(201).json(await createRole(careerId, { title, blurb, passScore }));
  } catch (err) { next(err); }
}

export async function editRole(req, res, next) {
  try {
    const roleId = Number(req.params.roleId);
    const title = str(req.body.title);
    const blurb = str(req.body.blurb);
    const passScore = req.body.passScore == null ? 80 : Number(req.body.passScore);
    if (!Number.isInteger(roleId)) return res.status(400).json({ error: 'Invalid role id' });
    if (!title || !blurb) return res.status(400).json({ error: 'Role title and blurb are required.' });
    if (!Number.isInteger(passScore) || passScore < 0 || passScore > 100) {
      return res.status(400).json({ error: 'Pass score must be an integer between 0 and 100.' });
    }
    const row = await updateRole(roleId, { title, blurb, passScore });
    if (!row) return res.status(404).json({ error: 'Role not found' });
    res.json(row);
  } catch (err) { next(err); }
}

export async function removeRole(req, res, next) {
  try {
    const roleId = Number(req.params.roleId);
    if (!Number.isInteger(roleId)) return res.status(400).json({ error: 'Invalid role id' });
    const ok = await deleteRole(roleId);
    if (!ok) return res.status(404).json({ error: 'Role not found' });
    res.json({ deleted: true });
  } catch (err) { next(err); }
}

// ============================================================
// Questions
// ============================================================
export async function listQuestions(req, res, next) {
  try {
    const roleId = Number(req.params.roleId);
    if (!Number.isInteger(roleId)) return res.status(400).json({ error: 'Invalid role id' });
    const role = await getRoleRow(roleId);
    if (!role) return res.status(404).json({ error: 'Role not found' });
    res.json({ role, questions: await getQuestionsAdmin(roleId) });
  } catch (err) { next(err); }
}

export async function addQuestion(req, res, next) {
  try {
    const roleId = Number(req.params.roleId);
    if (!Number.isInteger(roleId)) return res.status(400).json({ error: 'Invalid role id' });
    const role = await getRoleRow(roleId);
    if (!role) return res.status(404).json({ error: 'Role not found' });
    const parsed = parseQuestion(req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    const id = await createQuestion(roleId, role.career_id, parsed.value);
    res.status(201).json({ id });
  } catch (err) { next(err); }
}

export async function editQuestion(req, res, next) {
  try {
    const questionId = Number(req.params.questionId);
    if (!Number.isInteger(questionId)) return res.status(400).json({ error: 'Invalid question id' });
    const parsed = parseQuestion(req.body);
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

/**
 * POST /admin/roles/:roleId/generate  { topic? }
 * Returns an AI-drafted question (for review) in the question-form shape.
 */
export async function generateQuestion(req, res, next) {
  try {
    const roleId = Number(req.params.roleId);
    if (!Number.isInteger(roleId)) return res.status(400).json({ error: 'Invalid role id' });
    const role = await getRoleRow(roleId);
    if (!role) return res.status(404).json({ error: 'Role not found' });
    const career = await getCareerById(role.career_id);

    const draft = await aiGenerateQuestion({
      careerTitle: career?.title || 'this career',
      roleTitle: role.title,
      topic: req.body?.topic,
    });
    res.json(draft);
  } catch (err) {
    if (err instanceof MissingApiKeyError) {
      return res.status(503).json({ error: err.message });
    }
    if (err?.status === 401) {
      return res.status(503).json({ error: 'The configured ANTHROPIC_API_KEY was rejected. Check the key in backend/.env.' });
    }
    next(err);
  }
}
