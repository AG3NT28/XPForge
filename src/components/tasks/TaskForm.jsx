import { useState } from "react";
import { useAppDispatch } from "../../context/AppContext";
import { PRIORITIES } from "../../lib/priority";
import { Plus, X } from "lucide-react";
import PixelButton from "../pixel/PixelButton";

export default function TaskForm({ task, onDone }) {
  const dispatch = useAppDispatch();
  const isEdit = !!task;

  const [title, setTitle] = useState(task?.title || "");
  const [description, setDescription] = useState(task?.description || "");
  const [priority, setPriority] = useState(task?.priority || "medium");
  const [dueDate, setDueDate] = useState(task?.dueDate ? task.dueDate.slice(0, 10) : "");
  const [recurrence, setRecurrence] = useState(task?.recurrence || "none");
  const [category, setCategory] = useState(task?.category || "");
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [subtasks, setSubtasks] = useState(task?.subtasks || []);

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const payload = {
      title: title.trim(),
      description: description.trim(),
      priority,
      dueDate: dueDate ? dueDate : null,
      recurrence: recurrence !== "none" ? recurrence : null,
      category: category.trim(),
    };

    if (isEdit) {
      dispatch({ type: "EDIT_TASK", payload: { id: task.id, changes: { ...payload, subtasks } } });
    } else {
      dispatch({ type: "ADD_TASK", payload });
    }
    onDone();
  };

  const addSubtaskDraft = () => {
    if (!subtaskDraft.trim()) return;
    setSubtasks((s) => [...s, { id: crypto.randomUUID(), title: subtaskDraft.trim(), done: false }]);
    setSubtaskDraft("");
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [BOUNTY TITLE]
        </label>
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What quest needs doing?"
          className="w-full bg-bone border-2 border-ink shadow-retro-sm px-3 py-2 text-sm text-ink placeholder:text-ink-muted outline-none font-body"
        />
      </div>

      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [OBJECTIVE DETAILS / NOTES]
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="Optional quest chronicle notes..."
          className="w-full bg-bone border-2 border-ink shadow-retro-sm px-3 py-2 text-sm text-ink placeholder:text-ink-muted outline-none font-body resize-none"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
            [DEADLINE]
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full bg-bone border-2 border-ink shadow-retro-sm px-2 py-1.5 text-xs text-ink outline-none [color-scheme:light]"
          />
        </div>
        <div>
          <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
            [CADENCE]
          </label>
          <select
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value)}
            className="w-full bg-bone border-2 border-ink shadow-retro-sm px-2 py-1.5 text-xs text-ink outline-none uppercase font-hud"
          >
            <option value="none">One-time</option>
            <option value="daily">Daily Quest</option>
            <option value="weekdays">Weekdays</option>
            <option value="weekly">Weekly</option>
          </select>
        </div>
        <div>
          <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
            [CATEGORY]
          </label>
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="e.g. Citadel"
            className="w-full bg-bone border-2 border-ink shadow-retro-sm px-2 py-1.5 text-xs text-ink placeholder:text-ink-muted outline-none"
          />
        </div>
      </div>

      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [PRIORITY RATING]
        </label>
        <div className="grid grid-cols-4 gap-2">
          {PRIORITIES.map((p) => {
            const isSelected = priority === p.value;
            return (
              <button
                type="button"
                key={p.value}
                onClick={() => setPriority(p.value)}
                className={`py-1.5 px-1 font-hud text-base border-2 uppercase transition-all ${
                  isSelected
                    ? "bg-ink text-bone border-ink shadow-retro-sm"
                    : "bg-bone text-ink border-ink hover:bg-parchment-dark"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [SUBTASKS & MILESTONES]
        </label>
        <div className="space-y-1.5">
          {subtasks.map((s) => (
            <div key={s.id} className="flex items-center justify-between bg-parchment-light border border-ink px-2.5 py-1">
              <span className="font-body text-xs text-ink">{s.title}</span>
              <button
                type="button"
                onClick={() => setSubtasks((arr) => arr.filter((x) => x.id !== s.id))}
                className="text-sunset hover:opacity-80 p-0.5"
              >
                <X size={13} />
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <input
              value={subtaskDraft}
              onChange={(e) => setSubtaskDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSubtaskDraft();
                }
              }}
              placeholder="Add checklist milestone"
              className="flex-1 bg-bone border-2 border-ink shadow-retro-sm px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted outline-none"
            />
            <button
              type="button"
              onClick={addSubtaskDraft}
              className="ow-retro-btn px-3 py-1 text-sm text-ink flex items-center"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
      </div>

      <PixelButton
        type="submit"
        variant="cobalt"
        hudChar="📜"
        label={isEdit ? "SAVE BOUNTY CHANGES" : "ISSUE QUEST BOUNTY"}
        className="w-full mt-2"
      />
    </form>
  );
}
