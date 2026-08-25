// XP awarded per task priority (spec section 7)
export const TASK_XP = {
  low: 5,
  medium: 10,
  high: 20,
  critical: 25,
};

export const BONUS_XP = {
  allDailyTasksComplete: 50,
};

export const WATER_GOAL_XP = 15;
export const WORKOUT_COMPLETE_XP = 30;
export const FINANCE_LOG_XP = 5;
export const FOCUS_SESSION_XP = (minutes) => Math.max(10, Math.round((Number(minutes) || 0) * 1.2));
export const GOAL_COMPLETE_XP = 50;

// Level progression: XP needed to go from level n -> n+1 grows by 50 each level.
// Matches spec examples: L1->L2 = 100, L2->L3 = 150 (cum 250), L3->L4 = 200 (cum 450)
export function xpNeededForLevel(level) {
  return 50 * level + 50;
}

export function levelFromTotalXp(totalXp) {
  let level = 1;
  let remaining = totalXp;
  while (remaining >= xpNeededForLevel(level)) {
    remaining -= xpNeededForLevel(level);
    level += 1;
  }
  return { level, xpIntoLevel: remaining, xpForNext: xpNeededForLevel(level) };
}
