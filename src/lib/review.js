import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  format,
  isWithinInterval,
  parseISO,
  differenceInCalendarDays,
} from "date-fns";
import { sessionVolume } from "./workouts";

export function getReviewSummary(state, periodType = "week", baseDate = new Date()) {
  const isWeek = periodType === "week";
  const interval = {
    start: isWeek ? startOfWeek(baseDate, { weekStartsOn: 1 }) : startOfMonth(baseDate),
    end: isWeek ? endOfWeek(baseDate, { weekStartsOn: 1 }) : endOfMonth(baseDate),
  };

  const periodLabel = isWeek
    ? `${format(interval.start, "MMM d")} - ${format(interval.end, "MMM d, yyyy")}`
    : format(baseDate, "MMMM yyyy");

  const daysInPeriod = Math.max(1, differenceInCalendarDays(interval.end, interval.start) + 1);

  // 1. XP in period
  const xpHistory = (state.xp?.history || []).filter((item) => {
    try {
      const d = parseISO(item.date);
      return isWithinInterval(d, interval);
    } catch {
      return false;
    }
  });
  const xpGained = xpHistory.reduce((acc, x) => acc + (Number(x.amount) || 0), 0);

  // 2. Tasks in period
  const tasks = state.tasks || [];
  const completedTasks = tasks.filter((t) => {
    if (t.status !== "completed" || !t.completedAt) return false;
    try {
      return isWithinInterval(parseISO(t.completedAt), interval);
    } catch {
      return false;
    }
  });
  const periodTasks = tasks.filter((t) => {
    if (!t.dueDate) return false;
    try {
      return isWithinInterval(parseISO(t.dueDate), interval);
    } catch {
      return false;
    }
  });

  // 3. Water in period (checking both log and history)
  const rawWater = [...(state.water?.log || []), ...(state.water?.history || [])];
  const waterLogs = rawWater.filter((w) => {
    try {
      const d = parseISO(w.time || w.date);
      return isWithinInterval(d, interval);
    } catch {
      return false;
    }
  });
  const totalWaterMl = waterLogs.reduce((acc, w) => acc + (Number(w.amountMl) || 0), 0);
  const waterDailyTarget = Number(state.water?.target) || 3000;
  const expectedPeriodWaterMl = waterDailyTarget * daysInPeriod;

  // Group water by date to check daily target fulfillment
  const waterByDay = {};
  for (const w of waterLogs) {
    const dayKey = (w.date || w.time || "").slice(0, 10);
    if (dayKey) {
      waterByDay[dayKey] = (waterByDay[dayKey] || 0) + (Number(w.amountMl) || 0);
    }
  }
  const waterTargetDaysMet = Object.values(waterByDay).filter((total) => total >= waterDailyTarget).length;

  // 4. Workouts in period
  const workoutHistory = (state.workouts?.history || []).filter((w) => {
    try {
      return isWithinInterval(parseISO(w.startedAt || w.finishedAt), interval);
    } catch {
      return false;
    }
  });
  const workoutDurationSec = workoutHistory.reduce((acc, w) => acc + (Number(w.durationSec) || 0), 0);
  const totalWorkoutVolumeKg = workoutHistory.reduce((acc, w) => acc + sessionVolume(w), 0);
  const targetWorkoutSessions = isWeek ? 3 : 12;

  // 5. Focus sessions in period
  const focusSessions = (state.focus?.history || []).filter((f) => {
    try {
      return isWithinInterval(parseISO(f.startedAt || f.finishedAt), interval);
    } catch {
      return false;
    }
  });
  const focusMinutes = focusSessions.reduce((acc, f) => acc + (Number(f.durationMin) || 0), 0);
  const dailyFocusTarget = Number(state.focus?.targetMinutes) || 60;
  const expectedPeriodFocusMinutes = dailyFocusTarget * (isWeek ? 5 : 20); // 5 focus days/week expected

  // Group focus by day to check daily focus target fulfillment
  const focusByDay = {};
  for (const f of focusSessions) {
    const dayKey = (f.startedAt || f.finishedAt || "").slice(0, 10);
    if (dayKey) {
      focusByDay[dayKey] = (focusByDay[dayKey] || 0) + (Number(f.durationMin) || 0);
    }
  }
  const focusTargetDaysMet = Object.values(focusByDay).filter((min) => min >= dailyFocusTarget).length;

  // 6. Finances in period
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
  const monthlyBudget = Number(state.finances?.monthlyBudget) || 25000;
  const periodBudget = isWeek ? Math.round(monthlyBudget / 4.33) : monthlyBudget;
  const currency = state.finances?.currency || "₹";

  // Goal Fulfillment Breakdown
  const goals = [
    {
      id: "quests",
      title: "Daily Quest Bounties",
      target: `${periodTasks.length || completedTasks.length || 5} Bounties`,
      actual: `${completedTasks.length} Completed`,
      progressPct: periodTasks.length > 0
        ? Math.min(100, Math.round((completedTasks.length / periodTasks.length) * 100))
        : completedTasks.length > 0 ? 100 : 0,
      achieved: completedTasks.length >= Math.max(1, periodTasks.length),
      unit: "Bounties",
    },
    {
      id: "water",
      title: "The Well (Hydration)",
      target: `${(expectedPeriodWaterMl / 1000).toFixed(0)}L (${waterDailyTarget}ml/day)`,
      actual: `${(totalWaterMl / 1000).toFixed(1)}L (${waterTargetDaysMet} Days Met)`,
      progressPct: Math.min(100, Math.round((totalWaterMl / expectedPeriodWaterMl) * 100)),
      achieved: totalWaterMl >= expectedPeriodWaterMl || waterTargetDaysMet >= (isWeek ? 5 : 20),
      unit: "Liters",
    },
    {
      id: "focus",
      title: "Concentration Rituals",
      target: `${expectedPeriodFocusMinutes} Min (${dailyFocusTarget}m/day)`,
      actual: `${focusMinutes} Min (${focusTargetDaysMet} Days Met)`,
      progressPct: Math.min(100, Math.round((focusMinutes / expectedPeriodFocusMinutes) * 100)),
      achieved: focusMinutes >= expectedPeriodFocusMinutes || focusTargetDaysMet >= (isWeek ? 4 : 16),
      unit: "Minutes",
    },
    {
      id: "training",
      title: "Combat Readiness",
      target: `${targetWorkoutSessions} Combat Sessions`,
      actual: `${workoutHistory.length} Sessions (${totalWorkoutVolumeKg.toLocaleString()}kg Lifted)`,
      progressPct: Math.min(100, Math.round((workoutHistory.length / targetWorkoutSessions) * 100)),
      achieved: workoutHistory.length >= targetWorkoutSessions,
      unit: "Sessions",
    },
    {
      id: "treasury",
      title: "Treasury Budget Cap",
      target: `≤ ${currency}${periodBudget.toLocaleString()}`,
      actual: `${currency}${totalExpense.toLocaleString()} Spent`,
      progressPct: Math.min(100, Math.round((totalExpense / periodBudget) * 100)),
      achieved: totalExpense <= periodBudget,
      unit: "Spend",
    },
  ];

  const goalsAchievedCount = goals.filter((g) => g.achieved).length;

  return {
    periodLabel,
    daysInPeriod,
    xpGained,
    xpEntriesCount: xpHistory.length,
    completedTasksCount: completedTasks.length,
    completedTasks,
    periodTasksCount: periodTasks.length,
    waterLogsCount: waterLogs.length,
    totalWaterMl,
    waterTargetDaysMet,
    waterDailyTarget,
    workoutsCount: workoutHistory.length,
    workoutHistory,
    workoutDurationSec,
    totalWorkoutVolumeKg,
    focusSessionsCount: focusSessions.length,
    focusSessions,
    focusMinutes,
    focusTargetDaysMet,
    totalIncome,
    totalExpense,
    netBalance,
    monthlyBudget,
    periodBudget,
    currency,
    transactionCount: transactions.length,
    goals,
    goalsAchievedCount,
  };
}
