import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ChevronDown, ChevronUp, Pencil, Trash2, Calendar, Tag, Flame } from "lucide-react";
import { priorityMeta } from "../../lib/priority";
import { formatDue, isOverdue } from "../../lib/dateUtils";
import { useAppDispatch } from "../../context/AppContext";
import { vibrateLight, vibrateMedium, vibrateSuccess } from "../../lib/haptics";
import { playQuestCompleteChime, playBlip } from "../../lib/audio";

export default function TaskItem({ task, onEdit }) {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [expanded, setExpanded] = useState(false);
  const pMeta = priorityMeta(task.priority);
  const overdue = isOverdue(task.dueDate, task.status);
  const completed = task.status === "completed";
  const doneSubtasks = (task.subtasks || []).filter((s) => s.done).length;
  const totalSubtasks = (task.subtasks || []).length;

  const handleToggleTask = () => {
    if (!completed) {
      vibrateSuccess();
      playQuestCompleteChime();
    } else {
      vibrateLight();
      playBlip();
    }
    dispatch({ type: "TOGGLE_COMPLETE", payload: { id: task.id } });
  };

  const getPriorityBadgeClass = () => {
    if (task.priority === "critical") return "bg-sunset text-bone border-ink";
    if (task.priority === "high") return "bg-gold-sand text-ink border-ink";
    if (task.priority === "medium") return "bg-sky-cobalt text-bone border-ink";
    return "bg-parchment-dark text-ink border-ink";
  };

  return (
    <div
      className={`ow-quest-card--flat p-3.5 bg-bone transition-all ${
        completed ? "opacity-60 bg-parchment-light" : "hover:shadow-retro-md"
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Retro Chunky Checkbox */}
        <button
          onClick={handleToggleTask}
          aria-label={completed ? "Mark as uncompleted" : "Mark as completed"}
          className={`mt-0.5 w-6 h-6 border-2 border-ink flex items-center justify-center shrink-0 transition-transform ${
            completed
              ? "bg-pine-moss text-bone shadow-retro-sm"
              : "bg-bone hover:bg-parchment-dark shadow-retro-sm"
          }`}
        >
          {completed && <Check size={14} strokeWidth={3.5} className="text-bone" />}
        </button>

        {/* Bounty Details */}
        <div
          className="flex-1 min-w-0 cursor-pointer"
          onClick={() => totalSubtasks > 0 && setExpanded((e) => !e)}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`font-hud text-xs tracking-wider px-1.5 py-0.2 border uppercase leading-none ${getPriorityBadgeClass()}`}
            >
              {pMeta.label}
            </span>
            <p
              className={`font-pixel text-base font-semibold truncate ${
                completed ? "line-through text-ink-muted" : "text-ink"
              }`}
            >
              {task.title}
            </p>
          </div>

          {/* Metadata Row */}
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            {task.dueDate && (
              <span
                className={`font-hud text-sm flex items-center gap-1 px-1.5 py-0.5 border ${
                  overdue && !completed
                    ? "bg-sunset/15 text-sunset border-sunset font-bold"
                    : "bg-parchment-dark text-ink-soft border-ink"
                }`}
              >
                <Calendar size={11} />
                {formatDue(task.dueDate)}
              </span>
            )}

            {task.recurrence && task.recurrence !== "none" && (
              <span className="font-hud text-sm bg-pine-moss/20 text-pine-moss border border-ink px-1.5 py-0.5 uppercase font-bold">
                ⟳ {task.recurrence}
              </span>
            )}

            {task.category && (
              <span className="font-hud text-sm bg-parchment-dark text-ink-soft border border-ink px-1.5 py-0.5 flex items-center gap-1 uppercase">
                <Tag size={10} />
                {task.category}
              </span>
            )}

            {totalSubtasks > 0 && (
              <span className="font-hud text-sm bg-bone text-ink border border-ink px-1.5 py-0.5 flex items-center gap-1">
                {doneSubtasks}/{totalSubtasks} SUBTASKS
                {expanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
              </span>
            )}
          </div>

          {/* Subtasks Accordion */}
          {expanded && totalSubtasks > 0 && (
            <ul className="mt-2.5 space-y-1.5 border-t-2 border-dotted border-border-tan pt-2">
              {task.subtasks.map((s) => (
                <li key={s.id} className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      vibrateMedium();
                      dispatch({
                        type: "TOGGLE_SUBTASK",
                        payload: { taskId: task.id, subtaskId: s.id },
                      });
                    }}
                    className={`w-4 h-4 border border-ink flex items-center justify-center shrink-0 ${
                      s.done ? "bg-pine-moss text-bone" : "bg-bone"
                    }`}
                  >
                    {s.done && <Check size={10} strokeWidth={3.5} className="text-bone" />}
                  </button>
                  <span
                    className={`font-body text-xs ${
                      s.done ? "line-through text-ink-muted" : "text-ink"
                    }`}
                  >
                    {s.title}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1 shrink-0">
          {!completed && (
            <button
              onClick={() => navigate("/focus")}
              className="p-1 border border-ink bg-bone hover:bg-sunset hover:text-bone shadow-retro-sm text-sunset"
              title="Focus on this bounty"
              aria-label="Focus on this bounty"
            >
              <Flame size={13} />
            </button>
          )}
          <button
            onClick={() => onEdit(task)}
            className="p-1 border border-ink bg-bone hover:bg-parchment-dark shadow-retro-sm text-ink"
            aria-label="Edit bounty"
          >
            <Pencil size={13} />
          </button>
          <button
            onClick={() => {
              if (confirm("Abandon this bounty?")) {
                dispatch({ type: "DELETE_TASK", payload: { id: task.id } });
              }
            }}
            className="p-1 border border-ink bg-bone hover:bg-sunset hover:text-bone shadow-retro-sm text-ink"
            aria-label="Delete bounty"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
