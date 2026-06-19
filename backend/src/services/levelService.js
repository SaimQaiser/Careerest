// ------------------------------------------------------------
// XP / Level system
// ------------------------------------------------------------
// Thresholds are the cumulative XP required to *reach* a level.
//   Level 1: 0      Level 2: 100     Level 3: 250
//   Level 4: 500    Level 5: 1000
// Beyond level 5 each level costs an extra 1000 XP.
// ------------------------------------------------------------

export const LEVEL_THRESHOLDS = [0, 100, 250, 500, 1000];
const MAX_DEFINED_LEVEL = LEVEL_THRESHOLDS.length; // 5

/** Cumulative XP required to reach a given level (1-based). */
export function xpForLevel(level) {
  if (level <= MAX_DEFINED_LEVEL) {
    return LEVEL_THRESHOLDS[level - 1];
  }
  // Linear extension past the defined table.
  return LEVEL_THRESHOLDS[MAX_DEFINED_LEVEL - 1] + (level - MAX_DEFINED_LEVEL) * 1000;
}

/** The level a given total XP places the user at. */
export function levelForXp(xp) {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) {
    level += 1;
  }
  return level;
}

/**
 * Full progress snapshot for a given XP total — everything the
 * frontend needs to render the progress bar and labels.
 */
export function progressForXp(xp) {
  const level = levelForXp(xp);
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const span = nextLevelXp - currentLevelXp;
  const intoLevel = xp - currentLevelXp;
  const percentToNextLevel = span > 0 ? Math.min(100, Math.round((intoLevel / span) * 100)) : 100;

  return {
    xp,
    level,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel: intoLevel,
    xpToNextLevel: Math.max(0, nextLevelXp - xp),
    percentToNextLevel,
  };
}
