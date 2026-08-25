import { useAppDispatch } from "../../context/AppContext";
import { Pencil } from "lucide-react";

export default function DailyQuestChecklist({
  tasks = [],
  legend = "DAILY QUEST BOUNTIES",
  onEdit,
}) {
  const dispatch = useAppDispatch();

  if (tasks.length === 0) {
    return (
      <fieldset className="ow-quest-check">
        <legend className="ow-quest-check__legend">{legend}</legend>
        <div className="text-center py-6">
          <p className="font-pixel text-sm text-ink uppercase">All daily bounties completed!</p>
          <p className="font-hud text-xs text-ink-muted mt-1 uppercase">Post a new bounty to continue advancing.</p>
        </div>
      </fieldset>
    );
  }

  return (
    <fieldset className="ow-quest-check">
      <legend className="ow-quest-check__legend">{legend}</legend>

      <div className="space-y-0.5">
        {tasks.map((task) => {
          const completed = task.status === "completed";
          const xpAmount = task.priority === "critical" ? 30 : task.priority === "high" ? 20 : 10;

          return (
            <label key={task.id} className="ow-quest-check__row group">
              {/* 16-Bit Custom Checkbox with L-shape white tick */}
              <input
                type="checkbox"
                checked={completed}
                onChange={() =>
                  dispatch({ type: "TOGGLE_COMPLETE", payload: { id: task.id } })
                }
              />

              {/* Task Title / Copy */}
              <div className="min-w-0 pr-2">
                <span className="ow-quest-check__copy block font-body font-medium truncate">
                  {task.title}
                </span>
                {task.category && (
                  <span className="font-hud text-xs text-ink-muted uppercase">
                    [{task.category}]
                  </span>
                )}
              </div>

              {/* XP Stamp & Actions */}
              <div className="flex items-center gap-2">
                <span className="ow-quest-check__xp font-hud">
                  +{xpAmount} XP
                </span>

                {onEdit && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onEdit(task);
                    }}
                    className="p-1 border border-ink bg-bone hover:bg-parchment-dark shadow-retro-sm text-ink opacity-60 group-hover:opacity-100 transition-opacity"
                    title="Edit task"
                  >
                    <Pencil size={11} />
                  </button>
                )}
              </div>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
