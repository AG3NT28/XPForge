import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  format,
  isWithinInterval,
  parseISO,
} from "date-fns";

export function getReviewSummary(state, periodType = "week", baseDate = new Date()) {
  const isWeek = periodType === "week";
  const interval = {
    start: isWeek ? startOfWeek(baseDate, { weekStartsOn: 1 }) : startOfMonth(baseDate),
    end: isWeek ? endOfWeek(baseDate, { weekStartsOn: 1 }) : endOfMonth(baseDate),
  };

  const periodLabel = isWeek
    ? `${format(interval.start, "MMM d")} - ${format(interval.end, "MMM d, yyyy")}`
    : format(baseDate, "MMMM yyyy");

  // XP in period
  const xpHistory = (state.xp?.history || []).filter((item) => {
    try {
      const d = parseISO(item.date);
      return isWithinInterval(d, interval);
    } catch {
      return false;
    }
  });
  const xpGained = xpHistory.reduce((acc, x) => acc + (Number(x.amount) || 0), 0);

  // Tasks in period
  const tasks = state.tasks || [];
  const completedTasks = tasks.filter((t) => {
    if (t.status !== "completed" || !t.completedAt) return false;
    try {
      return isWithinInterval(parseISO(t.completedAt), interval);
    } catch {
      return false;
    }
  });

  // Water in period
  const waterLogs = (state.water?.history || []).filter((w) => {
    try {
      return isWithinInterval(parseISO(w.date), interval);
    } catch {
      return false;
    }
  });
  const totalWaterMl = waterLogs.reduce((acc, w) => acc + (Number(w.amountMl) || 0), 0);

  // Workouts in period
  const workoutHistory = (state.workouts?.history || []).filter((w) => {
    try {
      return isWithinInterval(parseISO(w.startedAt), interval);
    } catch {
      return false;
    }
  });
  const workoutDurationSec = workoutHistory.reduce((acc, w) => acc + (Number(w.durationSec) || 0), 0);

  // Focus sessions in period
  const focusSessions = (state.focus?.history || []).filter((f) => {
    try {
      return isWithinInterval(parseISO(f.startedAt), interval);
    } catch {
      return false;
    }
  });
  const focusMinutes = focusSessions.reduce((acc, f) => acc + (Number(f.durationMin) || 0), 0);

  // Finances in period
  const transactions = (state.finances?.transactions || []).filter((t) => {
    try {
      return isWithinInterval(parseISO(t.date), interval);
    } catch {
      return false;
    }
  });
  let totalIncome = 0;
  let totalExpense = 0;
  for (const t of transactions) {
    const amt = Math.abs(Number(t.amount) || 0);
    if (t.type === "income") {
      totalIncome += amt;
    } else {
      totalExpense += amt;
    }
  }
  const netBalance = totalIncome - totalExpense;

  return {
    periodLabel,
    xpGained,
    xpEntriesCount: xpHistory.length,
    completedTasksCount: completedTasks.length,
    waterLogsCount: waterLogs.length,
    totalWaterMl,
    workoutsCount: workoutHistory.length,
    workoutDurationSec,
    focusSessionsCount: focusSessions.length,
    focusMinutes,
    totalIncome,
    totalExpense,
    netBalance,
    transactionCount: transactions.length,
  };
}
