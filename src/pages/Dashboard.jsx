import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import TopBar from "../components/layout/TopBar";
import QuestCard from "../components/pixel/QuestCard";
import DailyQuestChecklist from "../components/pixel/DailyQuestChecklist";
import Modal from "../components/ui/Modal";
import TaskForm from "../components/tasks/TaskForm";
import { useAppState, useAppDispatch, useLevel } from "../context/AppContext";
import { isToday, formatDateLong, todayISO } from "../lib/dateUtils";
import { todaysTotal } from "../lib/water";
import { getMonthlySummary, formatCurrencyCompact } from "../lib/finance";
import {
  Droplet,
  Sword,
  Coins,
  Flame,
  ChevronRight,
  Plus,
  Scroll,
  Sparkles,
  Target,
  Check,
  Settings as SettingsIcon,
} from "lucide-react";
import { calculateGoalProgress } from "../lib/goals";
import BackupReminderBanner from "../components/layout/BackupReminderBanner";

export default function Dashboard() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const { level, xpIntoLevel, xpForNext } = useLevel();
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  // Goals calculations
  const activeGoals = (state.goals || []).filter((g) => !g.completed && calculateGoalProgress(g) < 100);
  const featuredGoal = activeGoals[0] || (state.goals || [])[0] || null;
  const featuredGoalPct = featuredGoal ? calculateGoalProgress(featuredGoal) : 0;

  // Tasks calculations
  const todaysTasks = useMemo(
    () => state.tasks.filter((t) => t.dueDate && isToday(t.dueDate)),
    [state.tasks]
  );
  const completedToday = todaysTasks.filter((t) => t.status === "completed").length;

  // Water calculations
  const waterTarget = state.water?.target || 3000;
  const waterTotal = todaysTotal(state.water?.log || []);
  const waterPct = Math.min(100, Math.round((waterTotal / waterTarget) * 100));

  // Focus calculations
  const todayDateStr = todayISO();
  const focusTodayMinutes = useMemo(() => {
    return (state.focus?.history || [])
      .filter((s) => s.finishedAt && s.finishedAt.slice(0, 10) === todayDateStr && s.mode === "focus")
      .reduce((sum, s) => sum + (Number(s.durationMin) || 0), 0);
  }, [state.focus?.history, todayDateStr]);
  const focusTargetMinutes = state.focus?.targetMinutes || 60;
  const focusPct = Math.min(100, Math.round((focusTodayMinutes / focusTargetMinutes) * 100));

  // Workout calculations
  const workedOutToday =
    state.streaks?.workout?.lastActiveDate === todayDateStr ||
    (state.workouts?.history || []).some(
      (h) => h.finishedAt && h.finishedAt.slice(0, 10) === todayDateStr
    );

  // Finance calculations
  const currentMonthISO = todayDateStr.slice(0, 7);
  const finSummary = useMemo(
    () => getMonthlySummary(state.finances?.transactions || [], currentMonthISO),
    [state.finances?.transactions, currentMonthISO]
  );
  const finCurrency = "₹";
  const finBudget = state.finances?.monthlyBudget || 0;
  const budgetPct =
    finBudget > 0 ? Math.min(100, Math.round((finSummary.totalExpense / finBudget) * 100)) : 0;

  // Quick 1-tap add water
  const quickAddWater = (ml, e) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch({ type: "ADD_WATER_ENTRY", payload: { amountMl: ml } });
  };

  const openEdit = (task) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  const xpProgressPct = Math.min(100, Math.round((xpIntoLevel / xpForNext) * 100));

  return (
    <div className="pb-44 min-h-screen bg-[#F5EFE0]">
      {/* Top Bar Header */}
      <TopBar
        title="Realm Headquarters"
        subtitle={formatDateLong(new Date().toISOString())}
        right={
          <div className="flex items-center gap-1.5">
            <Link
              to="/review"
              aria-label="Realm Chronicle"
              className="ow-retro-btn p-2 text-ink flex items-center justify-center"
              title="Weekly & Monthly Chronicle"
            >
              <Scroll size={18} />
            </Link>
            <Link
              to="/settings"
              aria-label="Realm Settings"
              className="ow-retro-btn p-2 text-ink flex items-center justify-center"
              title="Settings & Cloud Sync"
            >
              <SettingsIcon size={18} />
            </Link>
          </div>
        }
      />

      <div className="max-w-md mx-auto px-5 space-y-4 mt-4">
        {/* Auto-Backup Reminder Banner */}
        <BackupReminderBanner />
        {/* Master Hero: 16-Bit Quest Card */}
        <QuestCard
          badge={`RANK ${level} GUILDMASTER`}
          kicker="DAILY DISCIPLINE LOG"
          title={`LEVEL ${level} ADVENTURER`}
          copy="The realm thrives upon your consistency. Complete daily bounties, draw from the well of life, and maintain combat readiness."
          imageSrc="/images/realm-hq.jpg"
          stampLeft={`STREAK: ${state.streaks?.dailyTask?.current || 0} DAYS`}
          stampRight={`${state.xp?.total || 0} TOTAL XP`}
        >
          {/* 16-Bit XP Stamina Bar */}
          <div className="mb-3 mt-1">
            <div className="flex items-center justify-between font-hud text-base mb-1 uppercase">
              <span className="text-ink-soft">XP STAMINA TO LEVEL {level + 1}</span>
              <span className="text-sky-cobalt font-bold font-mono tracking-tight tabular-nums">
                {xpIntoLevel} / {xpForNext} XP ({xpProgressPct}%)
              </span>
            </div>
            <div className="w-full h-4 bg-parchment-dark border-2 border-ink p-0.5">
              <div
                className="h-full bg-sky-cobalt border-r border-ink transition-all duration-300"
                style={{ width: `${xpProgressPct}%` }}
              />
            </div>
          </div>
        </QuestCard>

        {/* 2-Column Bento Activity Stations */}
        <div className="grid grid-cols-2 gap-3">
          {/* Station 1: The Well of Life (Water) */}
          <Link
            to="/water"
            className="ow-quest-card--flat p-3.5 flex flex-col justify-between block group hover:shadow-retro-md transition-all bg-bone"
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-hud text-sm tracking-wider text-potion-cyan uppercase font-bold flex items-center gap-1">
                  <Droplet size={14} className="text-potion-cyan" />
                  THE WELL
                </span>
                <ChevronRight size={14} className="text-ink-muted group-hover:text-ink" />
              </div>
              <div className="font-mono tracking-tight text-lg font-bold text-ink tabular-nums">
                {waterTotal.toLocaleString("en-IN")} <span className="text-xs font-hud text-ink-muted font-normal">/ {waterTarget.toLocaleString("en-IN")} ML</span>
              </div>
              <div className="w-full h-2.5 bg-parchment-dark border border-ink p-0.2 mt-1">
                <div
                  className="h-full bg-potion-cyan transition-all"
                  style={{ width: `${waterPct}%` }}
                />
              </div>
            </div>

            {/* Quick Potion Draught Buttons */}
            <div className="flex gap-1.5 mt-3 pt-2 border-t border-border-tan">
              <button
                onClick={(e) => quickAddWater(250, e)}
                className="flex-1 py-1 bg-bone border border-ink shadow-retro-sm hover:bg-parchment-dark font-hud text-xs text-ink font-bold text-center"
              >
                +250ML
              </button>
              <button
                onClick={(e) => quickAddWater(500, e)}
                className="flex-1 py-1 bg-bone border border-ink shadow-retro-sm hover:bg-parchment-dark font-hud text-xs text-ink font-bold text-center"
              >
                +500ML
              </button>
            </div>
          </Link>

          {/* Station 2: Focus Sanctuary (Deep Work) */}
          <Link
            to="/focus"
            className="ow-quest-card--flat p-3.5 flex flex-col justify-between block group hover:shadow-retro-md transition-all bg-bone"
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-hud text-sm tracking-wider text-sunset uppercase font-bold flex items-center gap-1">
                  <Flame size={14} className="text-sunset" />
                  FOCUS RITUAL
                </span>
                <ChevronRight size={14} className="text-ink-muted group-hover:text-ink" />
              </div>
              <div className="font-mono tracking-tight text-lg font-bold text-ink tabular-nums">
                {focusTodayMinutes} <span className="text-xs font-hud text-ink-muted font-normal">/ {focusTargetMinutes} MIN</span>
              </div>
              <div className="w-full h-2.5 bg-parchment-dark border border-ink p-0.2 mt-1">
                <div
                  className="h-full bg-sunset transition-all"
                  style={{ width: `${focusPct}%` }}
                />
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-border-tan">
              <span className="block text-center py-1 bg-sunset text-bone border border-ink shadow-retro-sm font-hud text-xs font-bold uppercase">
                ENTER SANCTUARY →
              </span>
            </div>
          </Link>

          {/* Station 3: Training Grounds (Workouts) */}
          <Link
            to="/workouts"
            className="ow-quest-card--flat p-3.5 flex flex-col justify-between block group hover:shadow-retro-md transition-all bg-bone"
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-hud text-sm tracking-wider text-pine-moss uppercase font-bold flex items-center gap-1">
                  <Sword size={14} className="text-pine-moss" />
                  TRAINING
                </span>
                <ChevronRight size={14} className="text-ink-muted group-hover:text-ink" />
              </div>
              <div className="font-pixel text-xl font-bold text-ink">
                {workedOutToday ? "COMPLETED ✓" : "READY"}
              </div>
              <div className="font-hud text-xs text-ink-muted mt-1 uppercase font-mono tracking-tight tabular-nums">
                STREAK: {state.streaks?.workout?.current || 0} SESSIONS
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-border-tan">
              <span className="block text-center py-1 bg-pine-moss text-bone border border-ink shadow-retro-sm font-hud text-xs font-bold uppercase">
                {workedOutToday ? "VIEW RECORD" : "ENTER ARENA →"}
              </span>
            </div>
          </Link>

          {/* Station 4: Realm Milestones & Goals */}
          <Link
            to="/goals"
            className="ow-quest-card--flat p-3.5 flex flex-col justify-between block group hover:shadow-retro-md transition-all bg-bone"
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-hud text-sm tracking-wider text-sky-cobalt uppercase font-bold flex items-center gap-1">
                  <Target size={14} className="text-sky-cobalt" />
                  REALM GOALS
                </span>
                <ChevronRight size={14} className="text-ink-muted group-hover:text-ink" />
              </div>
              <div className="font-mono tracking-tight text-lg font-bold text-ink tabular-nums">
                {featuredGoal ? (
                  <>
                    {featuredGoalPct}% <span className="text-xs font-hud text-ink-muted font-normal">[{featuredGoal.currentAmount}/{featuredGoal.targetAmount} {featuredGoal.unit}]</span>
                  </>
                ) : (
                  <span>0 TARGETS</span>
                )}
              </div>
              <div className="w-full h-2.5 bg-parchment-dark border border-ink p-0.2 mt-1">
                <div
                  className="h-full bg-sky-cobalt transition-all"
                  style={{ width: `${featuredGoalPct}%` }}
                />
              </div>
              {featuredGoal && (
                <div className="font-pixel text-xs text-ink-muted truncate mt-1">
                  {featuredGoal.title}
                </div>
              )}
            </div>

            <div className="mt-3 pt-2 border-t border-border-tan">
              <span className="block text-center py-1 bg-sky-cobalt text-bone border border-ink shadow-retro-sm font-hud text-xs font-bold uppercase">
                {activeGoals.length > 0 ? `${activeGoals.length} ACTIVE GOALS →` : "FORGE GOAL →"}
              </span>
            </div>
          </Link>
        </div>

        {/* Station 3: Merchant's Vault (Finances) */}
        <Link
          to="/finances"
          className="ow-quest-card--flat p-3.5 flex items-center justify-between gap-3 block group hover:shadow-retro-md transition-all bg-bone"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-sunset/15 border-2 border-ink flex items-center justify-center text-sunset shrink-0 shadow-retro-sm">
              <Coins size={20} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="font-hud text-xs text-ink-soft uppercase flex items-center gap-1 font-bold">
                MERCHANT'S LEDGER ({todayDateStr.slice(0, 7)})
              </div>
              <div className="font-mono tracking-tight text-sm font-bold text-ink leading-tight tabular-nums mt-0.5">
                <span className="text-pine-moss">+{formatCurrencyCompact(finSummary.totalIncome, finCurrency)}</span>
                <span className="text-ink-muted mx-1">/</span>
                <span className="text-sunset">-{formatCurrencyCompact(finSummary.totalExpense, finCurrency)}</span>
                {finBudget > 0 && (
                  <span className="font-hud text-xs font-normal text-ink-muted ml-1">
                    (CAP {formatCurrencyCompact(finBudget, finCurrency)})
                  </span>
                )}
              </div>
              {finBudget > 0 && (
                <div className="w-36 h-2 bg-parchment-dark border border-ink mt-1">
                  <div
                    className={`h-full ${finSummary.totalExpense > finBudget ? "bg-sunset" : "bg-gold-sand"}`}
                    style={{ width: `${budgetPct}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="ow-stamp font-hud text-xs border-ink bg-bone">
              {finSummary.totalIncome > 0 ? (
                <span className={finSummary.netBalance >= 0 ? "text-pine-moss font-bold" : "text-sunset font-bold"}>
                  {finSummary.netBalance >= 0 ? "+" : ""}{formatCurrencyCompact(finSummary.netBalance, finCurrency)} NET
                </span>
              ) : finBudget > 0 ? (
                finSummary.totalExpense > finBudget ? (
                  <span className="text-sunset font-bold">OVER CAP</span>
                ) : (
                  `${formatCurrencyCompact(finBudget - finSummary.totalExpense, finCurrency)} LEFT`
                )
              ) : (
                `${finSummary.transactionCount} TXNS`
              )}
            </span>
          </div>
        </Link>



        {/* Bounty Board: Today's Daily Quests */}
        <div className="pt-2">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="font-hud text-base text-ink-muted uppercase">
              STATUS: {completedToday}/{todaysTasks.length} FULFILLED
            </span>

            <button
              onClick={() => {
                setEditingTask(null);
                setFormOpen(true);
              }}
              className="ow-retro-btn px-2.5 py-1 text-xs text-ink font-bold flex items-center gap-1"
            >
              <Plus size={14} strokeWidth={3} />
              NEW BOUNTY
            </button>
          </div>

          <DailyQuestChecklist
            tasks={todaysTasks}
            legend="DAILY QUEST BOUNTIES"
            onEdit={openEdit}
          />
        </div>
      </div>

      {/* Task Form Modal */}
      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        title={editingTask ? "EDIT BOUNTY SCROLL" : "POST NEW BOUNTY"}
      >
        <TaskForm
          task={editingTask}
          onDone={() => {
            setFormOpen(false);
            setEditingTask(null);
          }}
        />
      </Modal>
    </div>
  );
}
