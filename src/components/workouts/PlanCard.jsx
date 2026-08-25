import { Play, Pencil, Trash2, Calendar, Sparkles } from "lucide-react";
import { useAppDispatch } from "../../context/AppContext";

export default function PlanCard({ plan, onStart, onEdit }) {
  const dispatch = useAppDispatch();
  const currentDayName = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const isScheduledForToday = (plan.days || []).includes(currentDayName) || plan.day === currentDayName;

  return (
    <div className={`ow-quest-card--flat p-4 bg-bone ${isScheduledForToday ? "border-2 border-pine-moss shadow-retro-md" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h3 className="font-pixel text-base font-bold text-ink uppercase tracking-tight truncate">
              {plan.name}
            </h3>
            {isScheduledForToday && (
              <span className="px-1.5 py-0.5 bg-pine-moss text-bone font-hud text-[9px] uppercase font-bold border border-ink flex items-center gap-0.5 shadow-retro-sm">
                <Sparkles size={10} /> TODAY'S ROUTINE
              </span>
            )}
          </div>

          {plan.days && plan.days.length > 0 && (
            <div className="flex items-center gap-1 font-hud text-[11px] text-sky-cobalt uppercase font-bold mb-1">
              <Calendar size={12} />
              <span>{plan.days.map((d) => d.slice(0, 3)).join(", ")}</span>
            </div>
          )}

          <p className="font-hud text-xs text-ink-muted uppercase">
            {plan.exercises.map((e) => e.name).join(" • ")}
          </p>
        </div>

        <div className="flex gap-1 shrink-0">
          <button
            onClick={() => onEdit(plan)}
            className="p-1 border border-ink bg-bone hover:bg-parchment-dark shadow-retro-sm text-ink"
            aria-label="Edit routine"
          >
            <Pencil size={13} />
          </button>
          <button
            onClick={() => {
              if (confirm(`Delete "${plan.name}"?`)) {
                dispatch({ type: "DELETE_PLAN", payload: { id: plan.id } });
              }
            }}
            className="p-1 border border-ink bg-bone hover:bg-sunset hover:text-bone shadow-retro-sm text-ink"
            aria-label="Delete routine"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      <button
        onClick={() => onStart(plan)}
        className="w-full mt-3 flex items-center justify-center gap-2 bg-pine-moss text-bone border-2 border-ink shadow-retro-sm font-hud text-base py-2 uppercase font-bold active:translate-x-0.5 active:translate-y-0.5 transition-transform"
      >
        <Play size={14} fill="currentColor" /> START ROUTINE SESSION
      </button>
    </div>
  );
}
