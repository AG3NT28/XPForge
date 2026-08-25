import { useState, useMemo } from "react";
import { useAppState } from "../context/AppContext";
import { ChevronLeft, ChevronRight, Scroll, Sparkles, Trophy, Flame, Droplet, Dumbbell, Coins, CheckSquare } from "lucide-react";
import { addWeeks, subWeeks, addMonths, subMonths } from "date-fns";
import TopBar from "../components/layout/TopBar";
import QuestCard from "../components/pixel/QuestCard";
import { getReviewSummary } from "../lib/review";
import { formatCurrencyCompact } from "../lib/finance";
import { formatDuration } from "../lib/workouts";

export default function Review() {
  const state = useAppState();
  const [periodType, setPeriodType] = useState("week"); // "week" | "month"
  const [baseDate, setBaseDate] = useState(new Date());

  const prevPeriod = () => {
    setBaseDate((d) => (periodType === "week" ? subWeeks(d, 1) : subMonths(d, 1)));
  };

  const nextPeriod = () => {
    setBaseDate((d) => (periodType === "week" ? addWeeks(d, 1) : addMonths(d, 1)));
  };

  const resetCurrent = () => setBaseDate(new Date());

  const summary = useMemo(
    () => getReviewSummary(state, periodType, baseDate),
    [state, periodType, baseDate]
  );

  return (
    <div className="pb-44 min-h-screen bg-[#F5EFE0]">
      <TopBar
        title="Realm Chronicle"
        subtitle={
          <div className="flex items-center gap-2 mt-0.5 font-hud">
            <button
              onClick={prevPeriod}
              className="p-1.5 hover:bg-parchment-dark border border-ink text-ink leading-none active:scale-90 transition-transform"
              aria-label="Previous period"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="font-hud text-sm font-bold text-ink uppercase">
              {summary.periodLabel}
            </span>
            <button
              onClick={nextPeriod}
              className="p-1.5 hover:bg-parchment-dark border border-ink text-ink leading-none active:scale-90 transition-transform"
              aria-label="Next period"
            >
              <ChevronRight size={14} />
            </button>
            <button
              onClick={resetCurrent}
              className="text-xs bg-ink text-bone px-1.5 py-0.5 border border-ink leading-none ml-1 uppercase font-bold active:scale-95 transition-transform"
            >
              CURRENT
            </button>
          </div>
        }
      />

      <div className="max-w-md mx-auto px-5 space-y-4 mt-4">
        {/* Period Switcher */}
        <div className="flex bg-parchment-dark border-2 border-ink p-1 gap-1 shadow-retro-sm">
          <button
            onClick={() => setPeriodType("week")}
            className={`flex-1 py-1 font-hud text-base uppercase border transition-all ${
              periodType === "week"
                ? "bg-ink text-bone border-ink font-bold shadow-retro-sm"
                : "bg-bone text-ink border-transparent hover:border-ink"
            }`}
          >
            WEEKLY RECAP
          </button>
          <button
            onClick={() => setPeriodType("month")}
            className={`flex-1 py-1 font-hud text-base uppercase border transition-all ${
              periodType === "month"
                ? "bg-ink text-bone border-ink font-bold shadow-retro-sm"
                : "bg-bone text-ink border-transparent hover:border-ink"
            }`}
          >
            MONTHLY CHRONICLE
          </button>
        </div>

        {/* Hero Quest Card */}
        <QuestCard
          hideArt
          badge={`CHRONICLE • ${summary.periodLabel.toUpperCase()}`}
          kicker="VALOR & REPUTATION SUMMARY"
          title="Hero's Guild Chronicle"
          copy="A comprehensive audit of victories, hydration, combat prowess, focus, and treasury balance."
          stampLeft={`+${summary.xpGained} XP HARVESTED`}
          stampRight={`${summary.completedTasksCount} BOUNTIES CONQUERED`}
        >
          <div className="mb-2 mt-1">
            <div className="flex items-center justify-between font-hud text-base mb-1 uppercase">
              <span className="text-ink-soft">HARVESTED EXPERIENCE</span>
              <span className="text-gold-sand font-bold font-mono tracking-tight text-lg tabular-nums">
                +{summary.xpGained} XP
              </span>
            </div>
            <div className="w-full h-4 bg-parchment-dark border-2 border-ink p-0.5 flex">
              <div
                className="h-full bg-gold-sand border-r border-ink transition-all duration-300"
                style={{ width: `${Math.min(100, Math.round((summary.xpGained / 250) * 100))}%` }}
              />
            </div>
          </div>
        </QuestCard>

        {/* Module Performance Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Quests */}
          <div className="ow-quest-card--flat p-3 bg-bone space-y-1">
            <div className="flex items-center gap-1.5 font-hud text-xs text-ink-soft uppercase font-bold">
              <CheckSquare size={13} className="text-sky-cobalt" />
              <span>BOUNTIES FULFILLED</span>
            </div>
            <div className="font-mono tracking-tight text-xl font-bold text-ink tabular-nums">
              {summary.completedTasksCount} <span className="font-hud text-xs font-normal text-ink-muted">QUESTS</span>
            </div>
          </div>

          {/* Focus */}
          <div className="ow-quest-card--flat p-3 bg-bone space-y-1">
            <div className="flex items-center gap-1.5 font-hud text-xs text-ink-soft uppercase font-bold">
              <Flame size={13} className="text-sunset" />
              <span>CONCENTRATION</span>
            </div>
            <div className="font-mono tracking-tight text-xl font-bold text-sunset tabular-nums">
              {summary.focusMinutes} <span className="font-hud text-xs font-normal text-ink-muted">MINUTES</span>
            </div>
            <div className="font-hud text-[11px] text-ink-muted uppercase">
              {summary.focusSessionsCount} Ritual Sessions
            </div>
          </div>

          {/* Hydration */}
          <div className="ow-quest-card--flat p-3 bg-bone space-y-1">
            <div className="flex items-center gap-1.5 font-hud text-xs text-ink-soft uppercase font-bold">
              <Droplet size={13} className="text-potion-cyan" />
              <span>THE WELL (WATER)</span>
            </div>
            <div className="font-mono tracking-tight text-xl font-bold text-sky-cobalt tabular-nums">
              {(summary.totalWaterMl / 1000).toFixed(1)} <span className="font-hud text-xs font-normal text-ink-muted">LITERS</span>
            </div>
            <div className="font-hud text-[11px] text-ink-muted uppercase">
              {summary.waterLogsCount} Draughts Logged
            </div>
          </div>

          {/* Combat / Workouts */}
          <div className="ow-quest-card--flat p-3 bg-bone space-y-1">
            <div className="flex items-center gap-1.5 font-hud text-xs text-ink-soft uppercase font-bold">
              <Dumbbell size={13} className="text-pine-moss" />
              <span>COMBAT TRAINING</span>
            </div>
            <div className="font-mono tracking-tight text-xl font-bold text-pine-moss tabular-nums">
              {summary.workoutsCount} <span className="font-hud text-xs font-normal text-ink-muted">SESSIONS</span>
            </div>
            <div className="font-hud text-[11px] text-ink-muted uppercase">
              {formatDuration(summary.workoutDurationSec)} Time
            </div>
          </div>
        </div>

        {/* Financial Treasury Audit Card */}
        <div className="ow-quest-card--flat p-4 bg-bone space-y-2">
          <div className="flex items-center justify-between border-b-2 border-dotted border-border-tan pb-1.5 font-hud text-xs text-ink-soft uppercase font-bold">
            <span className="flex items-center gap-1.5">
              <Coins size={14} className="text-gold-sand" />
              <span>MERCHANT'S TREASURY AUDIT</span>
            </span>
            <span>{summary.transactionCount} TRANSACTIONS</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center pt-1">
            <div>
              <span className="font-hud text-[11px] text-ink-muted block uppercase">TOTAL INFLOW</span>
              <span className="font-mono tracking-tight text-sm font-bold text-pine-moss tabular-nums">
                +{formatCurrencyCompact(summary.totalIncome, summary.currency || "₹")}
              </span>
            </div>
            <div>
              <span className="font-hud text-[11px] text-ink-muted block uppercase">TOTAL OUTFLOW</span>
              <span className="font-mono tracking-tight text-sm font-bold text-sunset tabular-nums">
                -{formatCurrencyCompact(summary.totalExpense, summary.currency || "₹")}
              </span>
            </div>
            <div>
              <span className="font-hud text-[11px] text-ink-muted block uppercase">NET BALANCE</span>
              <span className={`font-mono tracking-tight text-sm font-bold tabular-nums ${
                summary.netBalance >= 0 ? "text-pine-moss" : "text-sunset"
              }`}>
                {summary.netBalance >= 0 ? "+" : ""}{formatCurrencyCompact(summary.netBalance, summary.currency || "₹")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
