import { getFullProfile, upsertProfile, setSkills } from '../models/profileModel.js';
import { findUserById, updateUserName } from '../models/userModel.js';

const SITUATIONS = ['student', 'employed', 'unemployed', 'freelancer'];

/** GET /onboarding — current profile + skills + user. */
export async function getOnboarding(req, res, next) {
  try {
    const [data, user] = await Promise.all([getFullProfile(req.userId), findUserById(req.userId)]);
    res.json({ ...data, user });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /onboarding — save any subset of the wizard.
 * Body: { age, country, education, situation, skills[], goals[], complete }
 */
export async function saveOnboarding(req, res, next) {
  try {
    const { name, age, country, education, situation, skills, goals, complete } = req.body;

    if (situation && !SITUATIONS.includes(situation)) {
      return res.status(400).json({ error: `situation must be one of ${SITUATIONS.join(', ')}` });
    }

    let user;
    if (typeof name === 'string' && name.trim()) {
      user = await updateUserName(req.userId, name.trim());
    }

    const profile = await upsertProfile(req.userId, {
      age: age != null ? Number(age) : undefined,
      country,
      education,
      situation,
      goals: Array.isArray(goals) ? goals : undefined,
      onboardingComplete: complete === true ? true : undefined,
    });

    let savedSkills;
    if (Array.isArray(skills)) {
      savedSkills = await setSkills(req.userId, skills);
    }

    const data = savedSkills ? { profile, skills: savedSkills } : await getFullProfile(req.userId);
    res.json({ ...data, ...(user ? { user } : {}) });
  } catch (err) {
    next(err);
  }
}
