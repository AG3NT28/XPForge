import { format, subDays } from "date-fns";
import { todayISO } from "./dateUtils";

export function todaysEntries(log) {
  if (!Array.isArray(log)) return [];
  const today = todayISO();
  return log.filter((e) => e?.date === today);
}

export function totalForDate(log, dateISO) {
  if (!Array.isArray(log)) return 0;
  return log
    .filter((e) => e?.date === dateISO)
    .reduce((sum, e) => sum + (Number(e?.amountMl) || 0), 0);
}

export function todaysTotal(log) {
  return totalForDate(log, todayISO());
}

/** Last 7 days (oldest -> newest) as [{ date, label, total }] */
export function last7Days(log) {
  const safeLog = Array.isArray(log) ? log : [];
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = subDays(new Date(), i);
    const dateISO = format(d, "yyyy-MM-dd");
    days.push({
      date: dateISO,
      label: format(d, "EEEEE"), // single-letter day
      total: totalForDate(safeLog, dateISO),
    });
  }
  return days;
}
