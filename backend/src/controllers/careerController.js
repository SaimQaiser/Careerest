import { getAllCareers, getCareerById, getScenariosForCareer } from '../models/careerModel.js';
import {
  getRolesForCareer,
  getRoleProgress,
  getRoleWithQuestions,
  unlockedMap,
} from '../models/roleModel.js';
import { getOrCreateDemoUser } from '../models/progressModel.js';

/** Resolve the acting user id (single-user MVP falls back to the demo user). */
async function resolveUserId(req) {
  return Number(req.query.userId) || Number(req.body?.userId) || (await getOrCreateDemoUser());
}

export async function listCareers(req, res, next) {
  try {
    const careers = await getAllCareers();
    res.json(careers);
  } catch (err) {
    next(err);
  }
}

export async function listScenarios(req, res, next) {
  try {
    const careerId = Number(req.params.id);
    if (!Number.isInteger(careerId)) {
      return res.status(400).json({ error: 'Invalid career id' });
    }

    const career = await getCareerById(careerId);
    if (!career) {
      return res.status(404).json({ error: 'Career not found' });
    }

    const scenarios = await getScenariosForCareer(careerId);
    res.json({ career, scenarios });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /careers/:id/roles
 * The role ladder for a career, decorated with this user's unlock/score state.
 */
export async function listRoles(req, res, next) {
  try {
    const careerId = Number(req.params.id);
    if (!Number.isInteger(careerId)) {
      return res.status(400).json({ error: 'Invalid career id' });
    }

    const career = await getCareerById(careerId);
    if (!career) {
      return res.status(404).json({ error: 'Career not found' });
    }

    const userId = await resolveUserId(req);
    const roles = await getRolesForCareer(careerId);
    const progress = await getRoleProgress(userId, careerId);
    const unlocked = unlockedMap(roles, progress);

    const decorated = roles.map((r) => {
      const p = progress[r.id];
      return {
        id: r.id,
        title: r.title,
        blurb: r.blurb,
        position: r.position,
        passScore: r.pass_score,
        questionCount: r.question_count,
        unlocked: unlocked[r.id],
        completed: Boolean(p?.completed),
        bestScore: p?.best_score ?? 0,
        bestAnswerScore: p?.best_answer_score ?? 0,
        bestTimeSeconds: p?.best_time_seconds ?? null,
        attempts: p?.attempts ?? 0,
      };
    });

    res.json({ career, roles: decorated });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /roles/:roleId
 * A role's questions for play. Returns 403 when the role is still locked.
 */
export async function getRole(req, res, next) {
  try {
    const roleId = Number(req.params.roleId);
    if (!Number.isInteger(roleId)) {
      return res.status(400).json({ error: 'Invalid role id' });
    }

    const data = await getRoleWithQuestions(roleId);
    if (!data) {
      return res.status(404).json({ error: 'Role not found' });
    }

    const { role, questions } = data;
    const userId = await resolveUserId(req);
    const roles = await getRolesForCareer(role.career_id);
    const progress = await getRoleProgress(userId, role.career_id);

    if (!unlockedMap(roles, progress)[role.id]) {
      return res.status(403).json({ error: 'This role is locked. Clear the previous role first.' });
    }

    const career = await getCareerById(role.career_id);
    res.json({
      career,
      role: { id: role.id, title: role.title, blurb: role.blurb, position: role.position, passScore: role.pass_score },
      questions,
    });
  } catch (err) {
    next(err);
  }
}
