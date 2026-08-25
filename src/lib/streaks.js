import { differenceInCalendarDays, parseISO } from "date-fns";

// Generic streak shape: { current: number, best: number, lastActiveDate: 'yyyy-MM-dd' | null }
export const emptyStreak = () => ({ current: 0, best: 0, lastActiveDate: null });

/**
 * Marks a streak as "hit" for a given day. Idempotent for the same day.
 * If a day is skipped entirely, the streak resets to 1 on the next hit.
 */
export function markStreakDay(streak, dayISO) {
  const s = streak || emptyStreak();
  if (s.lastActiveDate === dayISO) return s; // already counted today

  if (!s.lastActiveDate) {
    const next = { current: 1, best: Math.max(1, s.best), lastActiveDate: dayISO };
    return next;
  }

  const gap = differenceInCalendarDays(parseISO(dayISO), parseISO(s.lastActiveDate));

  if (gap === 1) {
    const current = s.current + 1;
    return { current, best: Math.max(current, s.best), lastActiveDate: dayISO };
  }
  // gap > 1 (missed day(s)), or negative gap (backdated) -> restart streak at 1
  return { current: 1, best: Math.max(1, s.best), lastActiveDate: dayISO };
}

/**
 * If today isn't the lastActiveDate and more than 1 day has passed,
 * the streak is "broken" for display purposes even before a new day is marked.
 */
export function isStreakBrokenToday(streak, todayISO) {
  if (!streak?.lastActiveDate) return false;
  if (streak.lastActiveDate === todayISO) return false;
  const gap = differenceInCalendarDays(parseISO(todayISO), parseISO(streak.lastActiveDate));
  return gap > 1;
}
