import { Play, Pencil, Trash2 } from "lucide-react";
import { useAppDispatch } from "../../context/AppContext";

export default function PlanCard({ plan, onStart, onEdit }) {
  const dispatch = useAppDispatch();

  return (
    <div className="ow-quest-card--flat p-4 bg-bone">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-pixel text-base font-bold text-ink uppercase tracking-tight">
            {plan.name}
          </h3>
          <p className="font-hud text-xs text-ink-muted mt-1 uppercase">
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
