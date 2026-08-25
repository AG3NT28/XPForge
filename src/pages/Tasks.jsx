import { useMemo, useState } from "react";
import TopBar from "../components/layout/TopBar";
import TaskItem from "../components/tasks/TaskItem";
import Modal from "../components/ui/Modal";
import TaskForm from "../components/tasks/TaskForm";
import { useAppState, useAppDispatch } from "../context/AppContext";
import { isThisMonth, isThisWeek, isThisYear, isToday, todayISO } from "../lib/dateUtils";
import { Scroll, Plus } from "lucide-react";

const SCOPES = ["Today", "Week", "Month", "Year", "All"];

export default function Tasks() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const [scope, setScope] = useState("Today");
  const [showCompleted, setShowCompleted] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [quickInput, setQuickInput] = useState("");

  const filtered = useMemo(() => {
    let list = state.tasks;
    if (scope !== "All") {
      list = list.filter((t) => {
        if (!t.dueDate) return false;
        if (scope === "Today") return isToday(t.dueDate);
        if (scope === "Week") return isThisWeek(t.dueDate);
        if (scope === "Month") return isThisMonth(t.dueDate);
        if (scope === "Year") return isThisYear(t.dueDate);
        return true;
      });
    }
    if (!showCompleted) list = list.filter((t) => t.status !== "completed");
    return [...list].sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));
  }, [state.tasks, scope, showCompleted]);

  const handleQuickSubmit = (e) => {
    e.preventDefault();
    if (!quickInput.trim()) return;
    dispatch({
      type: "ADD_TASK",
      payload: {
        title: quickInput.trim(),
        dueDate: scope === "Today" ? todayISO() : null,
        priority: "medium",
      },
    });
    setQuickInput("");
  };

  const openEdit = (task) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  return (
    <div className="pb-44 min-h-screen bg-[#F5EFE0]">
      <TopBar title="Quest Bounty Board" subtitle={`${filtered.length} active bounties posted`} />

      <div className="max-w-md mx-auto px-5 space-y-4 mt-4">
        {/* Scope Pill Switcher */}
        <div className="flex bg-parchment-dark border-2 border-ink p-1 gap-1 shadow-retro-sm overflow-x-auto no-scrollbar touch-pan-x">
          {SCOPES.map((s) => {
            const isSelected = scope === s;
            return (
              <button
                key={s}
                onClick={() => setScope(s)}
                className={`flex-1 min-w-[54px] py-1 font-hud text-sm sm:text-base uppercase border transition-all active:scale-95 ${
                  isSelected
                    ? "bg-ink text-bone border-ink font-bold shadow-retro-sm"
                    : "bg-bone text-ink border-transparent hover:border-ink"
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>

        {/* Top Quick Add Bar */}
        <form onSubmit={handleQuickSubmit} className="flex gap-2">
          <input
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            placeholder="Post a quick bounty..."
            className="flex-1 bg-bone border-2 border-ink shadow-retro-sm px-3 py-2 text-xs text-ink placeholder:text-ink-muted outline-none font-body"
          />
          <button
            type="submit"
            disabled={!quickInput.trim()}
            className="px-3.5 bg-sky-cobalt text-bone border-2 border-ink shadow-retro-sm hover:bg-sky-pressed disabled:opacity-40 font-hud text-base font-bold transition-all flex items-center gap-1 uppercase"
          >
            <Plus size={16} strokeWidth={3} />
            POST
          </button>
        </form>

        {/* Filter bar */}
        <div className="flex items-center justify-between px-1 font-hud text-base text-ink-soft">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showCompleted}
              onChange={(e) => setShowCompleted(e.target.checked)}
              className="accent-ink rounded-none cursor-pointer"
            />
            <span className="uppercase">SHOW FULFILLED BOUNTIES</span>
          </label>

          <span className="uppercase">
            [{filtered.length} IN VIEW]
          </span>
        </div>

        {/* Tasks List */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="ow-quest-card--flat p-10 text-center bg-bone">
              <Scroll size={36} className="mx-auto mb-2 opacity-50 text-ink" />
              <p className="font-pixel text-base text-ink uppercase">No active bounties in this view</p>
              <p className="font-hud text-sm text-ink-muted mt-1 uppercase">Write a bounty above or tap the + button.</p>
            </div>
          ) : (
            filtered.map((task) => (
              <TaskItem key={task.id} task={task} onEdit={openEdit} />
            ))
          )}
        </div>
      </div>

      {/* Floating Add Trigger Button */}
      <button
        onClick={() => {
          setEditingTask(null);
          setFormOpen(true);
        }}
        aria-label="New bounty"
        className="fixed bottom-24 right-5 bg-sky-cobalt text-bone border-2 border-ink rounded-none w-13 h-13 flex items-center justify-center shadow-retro-lg active:translate-x-0.5 active:translate-y-0.5 transition-all z-20"
      >
        <Plus size={26} strokeWidth={3} />
      </button>

      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        title={editingTask ? "EDIT BOUNTY" : "POST NEW BOUNTY"}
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
