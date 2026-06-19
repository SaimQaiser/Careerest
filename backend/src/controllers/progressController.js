import {
  getOrCreateDemoUser,
  getAllProgress,
  getProgressForCareer,
  getDashboardData,
} from '../models/progressModel.js';
import { progressForXp } from '../services/levelService.js';
import { computeAchievements } from '../services/achievementService.js';

/**
 * GET /user-progress
 * Optional query: ?careerId=  (scope to one career)
 *                 ?userId=    (defaults to demo user)
 */
export async function getUserProgress(req, res, next) {
  try {
    const userId = Number(req.query.userId) || (await getOrCreateDemoUser());

    if (req.query.careerId) {
      const careerId = Number(req.query.careerId);
      const row = await getProgressForCareer(userId, careerId);
      return res.json({ ...row, ...progressForXp(row.xp) });
    }

    const rows = await getAllProgress(userId);
    const enriched = rows.map((r) => ({ ...r, ...progressForXp(r.xp) }));
    res.json(enriched);
  } catch (err) {
    next(err);
  }
}

/** GET /dashboard — aggregates + achievements for the dashboard page. */
export async function getDashboard(req, res, next) {
  try {
    const userId = Number(req.query.userId) || (await getOrCreateDemoUser());
    const data = await getDashboardData(userId);

    const maxCareerXp = data.progress.reduce((m, p) => Math.max(m, p.xp), 0);
    const maxLevel = data.progress.reduce((m, p) => Math.max(m, p.level), 1);

    const achievements = computeAchievements({
      totalDecisions: data.totalDecisions,
      maxCareerXp,
      maxLevel,
      careersStarted: data.progress.length,
    });

    // Enrich each career's progress with the bar / level math.
    const progress = data.progress.map((p) => ({ ...p, ...progressForXp(p.xp) }));

    res.json({ ...data, progress, achievements });
  } catch (err) {
    next(err);
  }
}
