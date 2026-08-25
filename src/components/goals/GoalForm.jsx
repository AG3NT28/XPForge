import { useState } from "react";
import { useAppDispatch } from "../../context/AppContext";
import { GOAL_CATEGORIES } from "../../lib/goals";
import PixelButton from "../pixel/PixelButton";

export default function GoalForm({ goal, onDone }) {
  const dispatch = useAppDispatch();
  const isEdit = !!goal;

  const [title, setTitle] = useState(goal?.title || "");
  const [category, setCategory] = useState(goal?.category || "wealth");
  const [targetAmount, setTargetAmount] = useState(goal ? String(goal.targetAmount) : "100");
  const [currentAmount, setCurrentAmount] = useState(goal ? String(goal.currentAmount) : "0");
  const [unit, setUnit] = useState(goal?.unit || "steps");
  const [targetDate, setTargetDate] = useState(goal?.targetDate || "");
  const [notes, setNotes] = useState(goal?.notes || "");

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const payload = {
      title: title.trim(),
      category,
      targetAmount: parseFloat(targetAmount) || 1,
      currentAmount: parseFloat(currentAmount) || 0,
      unit: unit.trim() || "units",
      targetDate: targetDate || null,
      notes: notes.trim(),
    };

    if (isEdit) {
      dispatch({ type: "EDIT_GOAL", payload: { id: goal.id, changes: payload } });
    } else {
      dispatch({ type: "ADD_GOAL", payload });
    }
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {/* Title */}
      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [MILESTONE TITLE]
        </label>
        <input
          autoFocus
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Forge Emergency Vault (₹50,000)"
          className="w-full bg-bone border-2 border-ink shadow-retro-sm px-3 py-2 text-sm text-ink placeholder:text-ink-muted outline-none font-body"
        />
      </div>

      {/* Category */}
      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [CATEGORY]
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {GOAL_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`py-1.5 px-2 border-2 text-xs font-hud uppercase transition-all text-left flex items-center gap-1.5 ${
                category === c.id
                  ? "border-ink bg-ink text-bone font-bold shadow-retro-sm"
                  : "border-ink bg-bone text-ink hover:bg-parchment-dark"
              }`}
            >
              <span className="w-2.5 h-2.5 border border-ink" style={{ backgroundColor: c.color }} />
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Target & Current Values */}
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
            [TARGET]
          </label>
          <input
            type="number"
            step="any"
            required
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            className="w-full bg-bone border-2 border-ink shadow-retro-sm px-2 py-1.5 font-mono text-sm text-ink outline-none tabular-nums"
          />
        </div>
        <div>
          <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
            [CURRENT]
          </label>
          <input
            type="number"
            step="any"
            value={currentAmount}
            onChange={(e) => setCurrentAmount(e.target.value)}
            className="w-full bg-bone border-2 border-ink shadow-retro-sm px-2 py-1.5 font-mono text-sm text-ink outline-none tabular-nums"
          />
        </div>
        <div>
          <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
            [UNIT]
          </label>
          <input
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="₹, km, sessions"
            className="w-full bg-bone border-2 border-ink shadow-retro-sm px-2 py-1.5 text-xs text-ink outline-none uppercase font-hud"
          />
        </div>
      </div>

      {/* Target Date */}
      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [TARGET COMPLETION DATE]
        </label>
        <input
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          className="w-full bg-bone border-2 border-ink shadow-retro-sm px-2.5 py-1.5 text-xs text-ink outline-none"
        />
      </div>

      {/* Notes */}
      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [STRATEGY & NOTES]
        </label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Strategic notes and steps to reach this milestone..."
          className="w-full bg-bone border-2 border-ink shadow-retro-sm px-3 py-2 text-xs text-ink placeholder:text-ink-muted outline-none font-body"
        />
      </div>

      {/* Submit Button */}
      <PixelButton
        type="submit"
        variant="cobalt"
        hudChar="🏆"
        label={isEdit ? "SAVE MILESTONE CHANGES" : "FORGE REALM MILESTONE"}
        className="w-full mt-2"
      />
    </form>
  );
}
