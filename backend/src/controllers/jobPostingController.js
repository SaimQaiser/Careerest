import {
  listPostings, getPostingById, createPosting, updatePosting, deletePosting,
  listCandidates, listAssignments, upsertAssignment, removeAssignment,
} from '../models/jobPostingModel.js';
import { MODULES } from '../models/prescreenModel.js';

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const STATUSES = ['open', 'closed'];

function parsePosting(body) {
  const title = str(body.title);
  if (!title) return { ok: false, error: 'Job posting title is required.' };
  const status = STATUSES.includes(body.status) ? body.status : 'open';
  return {
    ok: true,
    value: {
      title,
      department: str(body.department),
      location: str(body.location),
      employmentType: str(body.employmentType) || 'Full-time',
      description: str(body.description),
      status,
    },
  };
}

// ============================================================
// Postings
// ============================================================
export async function listAll(_req, res, next) {
  try {
    res.json({ postings: await listPostings() });
  } catch (err) { next(err); }
}

export async function getOne(req, res, next) {
  try {
    const id = Number(req.params.postingId);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid posting id' });
    const posting = await getPostingById(id);
    if (!posting) return res.status(404).json({ error: 'Job posting not found' });
    res.json(posting);
  } catch (err) { next(err); }
}

export async function create(req, res, next) {
  try {
    const parsed = parsePosting(req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    res.status(201).json(await createPosting({ ...parsed.value, createdBy: req.userId }));
  } catch (err) { next(err); }
}

export async function update(req, res, next) {
  try {
    const id = Number(req.params.postingId);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid posting id' });
    const parsed = parsePosting(req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    const row = await updatePosting(id, parsed.value);
    if (!row) return res.status(404).json({ error: 'Job posting not found' });
    res.json(row);
  } catch (err) { next(err); }
}

export async function remove(req, res, next) {
  try {
    const id = Number(req.params.postingId);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid posting id' });
    const ok = await deletePosting(id);
    if (!ok) return res.status(404).json({ error: 'Job posting not found' });
    res.json({ deleted: true });
  } catch (err) { next(err); }
}

// ============================================================
// Candidates + assignments
// ============================================================
export async function candidates(_req, res, next) {
  try {
    res.json({ candidates: await listCandidates() });
  } catch (err) { next(err); }
}

export async function getAssignments(req, res, next) {
  try {
    const id = Number(req.params.postingId);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid posting id' });
    const posting = await getPostingById(id);
    if (!posting) return res.status(404).json({ error: 'Job posting not found' });
    res.json({ posting, assignments: await listAssignments(id) });
  } catch (err) { next(err); }
}

export async function assign(req, res, next) {
  try {
    const id = Number(req.params.postingId);
    const userId = Number(req.body.userId);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid posting id' });
    if (!Number.isInteger(userId)) return res.status(400).json({ error: 'A candidate must be selected.' });

    const posting = await getPostingById(id);
    if (!posting) return res.status(404).json({ error: 'Job posting not found' });

    const rawModules = Array.isArray(req.body.modules) ? req.body.modules : [];
    const modules = rawModules.filter((m) => MODULES.includes(m));
    res.status(201).json(await upsertAssignment(id, userId, modules, req.userId));
  } catch (err) { next(err); }
}

export async function unassign(req, res, next) {
  try {
    const id = Number(req.params.postingId);
    const userId = Number(req.params.userId);
    if (!Number.isInteger(id) || !Number.isInteger(userId)) return res.status(400).json({ error: 'Invalid ids' });
    const ok = await removeAssignment(id, userId);
    if (!ok) return res.status(404).json({ error: 'Assignment not found' });
    res.json({ deleted: true });
  } catch (err) { next(err); }
}
