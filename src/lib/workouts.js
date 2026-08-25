import { isThisWeek, isThisMonth } from "date-fns";

/** Total volume (weight x reps summed across all sets) for one session */
export function sessionVolume(session) {
  if (!session || !Array.isArray(session.exercises)) return 0;
  return session.exercises.reduce((total, ex) => {
    if (!ex || !Array.isArray(ex.sets)) return total;
    return (
      total +
      ex.sets.reduce((s, set) => s + (Number(set?.weight) || 0) * (Number(set?.reps) || 0), 0)
    );
  }, 0);
}

/** Best weight ever lifted per exercise name, across all history */
export function personalRecords(history) {
  if (!Array.isArray(history)) return [];
  const best = {};
  for (const session of history) {
    if (!session || !Array.isArray(session.exercises)) continue;
    for (const ex of session.exercises) {
      if (!ex || !ex.name || !Array.isArray(ex.sets)) continue;
      for (const set of ex.sets) {
        const w = Number(set?.weight) || 0;
        if (!best[ex.name] || w > best[ex.name].weight) {
          best[ex.name] = { weight: w, reps: Number(set?.reps) || 0, date: session.finishedAt };
        }
      }
    }
  }
  return Object.entries(best)
    .map(([name, rec]) => ({ name, ...rec }))
    .sort((a, b) => b.weight - a.weight);
}

export function workoutsThisWeek(history) {
  if (!Array.isArray(history)) return 0;
  return history.filter((s) => s?.finishedAt && isThisWeek(new Date(s.finishedAt), { weekStartsOn: 1 })).length;
}

export function workoutsThisMonth(history) {
  if (!Array.isArray(history)) return 0;
  return history.filter((s) => s?.finishedAt && isThisMonth(new Date(s.finishedAt))).length;
}

export function totalVolumeAllTime(history) {
  if (!Array.isArray(history)) return 0;
  return history.reduce((sum, s) => sum + sessionVolume(s), 0);
}

export function formatDuration(seconds) {
  const sec = Number(seconds) || 0;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export function getTodayDayName() {
  return new Date().toLocaleDateString("en-US", { weekday: "long" });
}

export function getPlansForDay(plans = [], dayName) {
  const targetDay = dayName || getTodayDayName();
  return plans.filter(
    (p) =>
      (Array.isArray(p.days) && p.days.includes(targetDay)) ||
      p.day === targetDay
  );
}
