import { useState, useEffect } from "react";
import { CheckCircle2, Pencil, Trash2, Plus, Minus, Target, Calendar } from "lucide-react";
import { calculateGoalProgress, GOAL_CATEGORIES } from "../../lib/goals";

export default function GoalCard({ goal, onUpdateProgress, onEdit, onDelete }) {
  const [quickInput, setQuickInput] = useState(false);
  const [amountVal, setAmountVal] = useState(String(goal.currentAmount || 0));

  useEffect(() => {
    setAmountVal(String(goal.currentAmount || 0));
  }, [goal.currentAmount]);

  const progress = calculateGoalProgress(goal);
  const isCompleted = goal.completed || progress >= 100;
  const categoryMeta = GOAL_CATEGORIES.find((c) => c.id === goal.category) || GOAL_CATEGORIES[0];

  const handleStep = (delta) => {
    const nextVal = Math.max(0, (Number(goal.currentAmount) || 0) + delta);
    onUpdateProgress(goal.id, nextVal);
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const num = parseFloat(amountVal);
    if (!isNaN(num)) {
      onUpdateProgress(goal.id, num);
      setQuickInput(false);
    }
  };

  return (
    <div
      className={`ow-quest-card--flat p-4 bg-bone transition-all ${
        isCompleted ? "bg-parchment-light border-ink" : "hover:shadow-retro-md"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {/* Header Badges */}
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span
              className="font-hud text-xs border border-ink px-1.5 py-0.2 uppercase text-bone font-bold"
              style={{ backgroundColor: categoryMeta.color }}
            >
              {categoryMeta.label}
            </span>
            {goal.targetDate && (
              <span className="font-hud text-xs text-ink-muted uppercase flex items-center gap-1">
                <Calendar size={10} />
                DUE {goal.targetDate}
              </span>
            )}
            {isCompleted && (
              <span className="font-hud text-xs bg-pine-moss text-bone px-1.5 py-0.2 border border-ink uppercase font-bold">
                ✓ CONQUERED
              </span>
            )}
          </div>

          {/* Goal Title */}
          <h3 className={`font-pixel text-base font-bold ${isCompleted ? "line-through text-ink-muted" : "text-ink"}`}>
            {goal.title}
          </h3>

          {goal.notes && (
            <p className="font-body text-xs text-ink-soft mt-0.5 line-clamp-2">{goal.notes}</p>
          )}

          {/* 16-Bit Goal Progress Bar */}
          <div className="mt-3">
            <div className="flex items-center justify-between font-hud text-xs uppercase mb-1">
              <span className="text-ink-soft">MILESTONE PROGRESS</span>
              <span className="font-mono tracking-tight font-bold text-ink tabular-nums">
                {goal.currentAmount} / {goal.targetAmount} {goal.unit} ({progress}%)
              </span>
            </div>
            <div className="w-full h-4 bg-parchment-dark border-2 border-ink p-0.5 flex">
              <div
                className={`h-full border-r border-ink transition-all duration-300 ${
                  isCompleted ? "bg-pine-moss" : "bg-sky-cobalt"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Quick Increment / Input Row */}
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <button
              onClick={() => handleStep(-1)}
              className="py-1 px-2.5 border border-ink bg-bone hover:bg-parchment-dark shadow-retro-sm font-hud text-xs text-ink uppercase flex items-center gap-1"
              aria-label="Decrease progress"
            >
              <Minus size={12} />
              <span>-1</span>
            </button>
            <button
              onClick={() => handleStep(1)}
              className="py-1 px-2.5 border border-ink bg-bone hover:bg-parchment-dark shadow-retro-sm font-hud text-xs text-ink uppercase flex items-center gap-1 font-bold"
              aria-label="Increase progress"
            >
              <Plus size={12} />
              <span>+1</span>
            </button>

            {quickInput ? (
              <form onSubmit={handleCustomSubmit} className="flex items-center gap-1">
                <input
                  type="number"
                  step="any"
                  value={amountVal}
                  onChange={(e) => setAmountVal(e.target.value)}
                  className="w-20 bg-bone border border-ink px-1.5 py-0.5 font-mono text-xs text-ink outline-none"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 bg-ink text-bone font-hud text-xs uppercase border border-ink"
                >
                  SET
                </button>
                <button
                  type="button"
                  onClick={() => setQuickInput(false)}
                  className="px-1.5 py-0.5 bg-bone text-ink font-hud text-xs border border-ink"
                >
                  ✕
                </button>
              </form>
            ) : (
              <button
                onClick={() => {
                  setAmountVal(String(goal.currentAmount || 0));
                  setQuickInput(true);
                }}
                className="py-1 px-2 border border-ink bg-parchment-light hover:bg-parchment-dark shadow-retro-sm font-hud text-xs text-ink uppercase"
              >
                EDIT VALUE
              </button>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col items-end gap-2 shrink-0">
          <div className="flex items-center gap-1">
            <button
              onClick={() => onEdit(goal)}
              className="p-1 border border-ink bg-bone hover:bg-parchment-dark shadow-retro-sm text-ink"
              aria-label="Edit goal"
            >
              <Pencil size={12} />
            </button>
            <button
              onClick={() => {
                if (confirm(`Abandon milestone "${goal.title}"?`)) {
                  onDelete(goal.id);
                }
              }}
              className="p-1 border border-ink bg-bone hover:bg-sunset hover:text-bone shadow-retro-sm text-ink"
              aria-label="Delete goal"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
