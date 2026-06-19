// ------------------------------------------------------------
// Achievements
// ------------------------------------------------------------
// Achievements are derived (not stored) so they always reflect
// current state. Each definition has an `earned(ctx)` predicate.
// ------------------------------------------------------------

const DEFINITIONS = [
  {
    code: 'first_steps',
    title: 'First Steps',
    description: 'Make your first career decision.',
    icon: 'rocket',
    earned: (ctx) => ctx.totalDecisions >= 1,
  },
  {
    code: 'getting_warmed_up',
    title: 'Getting Warmed Up',
    description: 'Answer 5 scenarios.',
    icon: 'flame',
    earned: (ctx) => ctx.totalDecisions >= 5,
  },
  {
    code: 'sharp_thinker',
    title: 'Sharp Thinker',
    description: 'Earn 200 XP in a single career.',
    icon: 'bulb',
    earned: (ctx) => ctx.maxCareerXp >= 200,
  },
  {
    code: 'level_three',
    title: 'On The Rise',
    description: 'Reach Level 3 in any career.',
    icon: 'trending',
    earned: (ctx) => ctx.maxLevel >= 3,
  },
  {
    code: 'explorer',
    title: 'Career Explorer',
    description: 'Start 3 different careers.',
    icon: 'compass',
    earned: (ctx) => ctx.careersStarted >= 3,
  },
  {
    code: 'top_performer',
    title: 'Top Performer',
    description: 'Reach Level 5 in any career.',
    icon: 'trophy',
    earned: (ctx) => ctx.maxLevel >= 5,
  },
];

/**
 * Build achievement list with earned flags.
 * @param {object} ctx
 * @param {number} ctx.totalDecisions
 * @param {number} ctx.maxCareerXp
 * @param {number} ctx.maxLevel
 * @param {number} ctx.careersStarted
 */
export function computeAchievements(ctx) {
  return DEFINITIONS.map((def) => ({
    code: def.code,
    title: def.title,
    description: def.description,
    icon: def.icon,
    earned: Boolean(def.earned(ctx)),
  }));
}
