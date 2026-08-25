export const GOAL_CATEGORIES = [
  { id: "wealth", label: "Gold & Wealth", color: "#D9A441" },
  { id: "health", label: "Vitality & Fitness", color: "#2F6E4F" },
  { id: "wisdom", label: "Wisdom & Mastery", color: "#2E5DD6" },
  { id: "quests", label: "Epic Achievements", color: "#E2522E" },
];

export const DEFAULT_GOALS = [
  {
    id: "goal-1",
    title: "Forge Citadel Emergency Vault (₹50,000)",
    category: "wealth",
    targetDate: "2026-12-31",
    currentAmount: 25000,
    targetAmount: 50000,
    unit: "₹",
    linkedModule: "finances",
    notes: "Build a safe 2-month cash reserve for unexpected guild expenses.",
    completed: false,
    createdAt: "2026-08-01",
  },
  {
    id: "goal-2",
    title: "Complete 50 Combat Training Sessions",
    category: "health",
    targetDate: "2026-10-31",
    currentAmount: 14,
    targetAmount: 50,
    unit: "sessions",
    linkedModule: "workouts",
    notes: "Consistent strength and endurance building in the training grounds.",
    completed: false,
    createdAt: "2026-08-01",
  },
  {
    id: "goal-3",
    title: "Achieve Level 10 Realm Hero",
    category: "quests",
    targetDate: "2026-11-30",
    currentAmount: 3,
    targetAmount: 10,
    unit: "levels",
    linkedModule: "none",
    notes: "Consistently fulfill daily bounties and focus rituals.",
    completed: false,
    createdAt: "2026-08-01",
  },
];

export function calculateGoalProgress(goal) {
  if (!goal) return 0;
  if (goal.completed) return 100;
  const current = Number(goal.currentAmount) || 0;
  const target = Number(goal.targetAmount) || 1;
  return Math.min(100, Math.max(0, Math.round((current / target) * 100)));
}
