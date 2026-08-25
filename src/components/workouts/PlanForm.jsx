import { useState } from "react";
import { Plus, X, Calendar } from "lucide-react";
import { useAppDispatch } from "../../context/AppContext";
import PixelButton from "../pixel/PixelButton";

export const DAYS_OF_WEEK = [
  { full: "Monday", short: "MON" },
  { full: "Tuesday", short: "TUE" },
  { full: "Wednesday", short: "WED" },
  { full: "Thursday", short: "THU" },
  { full: "Friday", short: "FRI" },
  { full: "Saturday", short: "SAT" },
  { full: "Sunday", short: "SUN" },
];

const blankExercise = () => ({
  id: crypto.randomUUID(),
  name: "",
  targetSets: 3,
  targetReps: 10,
  targetWeight: 0,
  restSeconds: 90,
  notes: "",
});

export default function PlanForm({ plan, onDone }) {
  const dispatch = useAppDispatch();
  const [name, setName] = useState(plan?.name || "");
  const [days, setDays] = useState(plan?.days || (plan?.day ? [plan.day] : []));
  const [exercises, setExercises] = useState(plan?.exercises?.length ? plan.exercises : [blankExercise()]);

  const toggleDay = (dayFull) => {
    setDays((prev) =>
      prev.includes(dayFull) ? prev.filter((d) => d !== dayFull) : [...prev, dayFull]
    );
  };

  const updateExercise = (id, changes) =>
    setExercises((list) => list.map((ex) => (ex.id === id ? { ...ex, ...changes } : ex)));

  const removeExercise = (id) => setExercises((list) => list.filter((ex) => ex.id !== id));

  const submit = (e) => {
    e.preventDefault();
    const cleaned = exercises.filter((ex) => ex.name.trim());
    if (!name.trim() || cleaned.length === 0) return;

    dispatch({
      type: "SAVE_PLAN",
      payload: {
        plan: {
          id: plan?.id || crypto.randomUUID(),
          name: name.trim(),
          days,
          exercises: cleaned,
        },
      },
    });
    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [ROUTINE DESIGNATION / NAME]
        </label>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Upper Citadel Strength"
          className="w-full bg-bone border-2 border-ink shadow-retro-sm px-3 py-2 text-sm text-ink placeholder:text-ink-muted outline-none font-body"
        />
      </div>

      {/* Target Days of the Week Selection */}
      <div>
        <label className="font-hud text-xs tracking-wider text-ink-muted uppercase block mb-1.5 flex items-center gap-1">
          <Calendar size={13} />
          <span>SCHEDULE TRAINING DAYS (OPTIONAL)</span>
        </label>
        <div className="grid grid-cols-7 gap-1">
          {DAYS_OF_WEEK.map((d) => {
            const isSelected = days.includes(d.full);
            return (
              <button
                type="button"
                key={d.full}
                onClick={() => toggleDay(d.full)}
                className={`py-1.5 text-center font-hud text-[11px] font-bold uppercase border-2 transition-all active:scale-95 ${
                  isSelected
                    ? "bg-pine-moss text-bone border-ink shadow-retro-sm"
                    : "bg-bone text-ink border-ink/30 hover:border-ink hover:bg-parchment-light"
                }`}
                title={d.full}
              >
                {d.short}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [EXERCISE DRILLS ({exercises.length})]
        </label>
        {exercises.map((ex, i) => (
          <div key={ex.id} className="bg-bone border-2 border-ink shadow-retro-sm p-3 space-y-2">
            <div className="flex items-center gap-2">
              <input
                value={ex.name}
                onChange={(e) => updateExercise(ex.id, { name: e.target.value })}
                placeholder={`Drill ${i + 1} Name`}
                className="flex-1 bg-parchment-light border border-ink px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted outline-none font-body"
              />
              <button
                type="button"
                onClick={() => removeExercise(ex.id)}
                className="p-1 border border-ink hover:bg-sunset hover:text-bone text-ink"
              >
                <X size={14} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <NumberField label="SETS" value={ex.targetSets} onChange={(v) => updateExercise(ex.id, { targetSets: v })} />
              <NumberField label="REPS" value={ex.targetReps} onChange={(v) => updateExercise(ex.id, { targetReps: v })} />
              <NumberField label="WEIGHT (KG)" value={ex.targetWeight} onChange={(v) => updateExercise(ex.id, { targetWeight: v })} />
            </div>
            <input
              value={ex.notes}
              onChange={(e) => updateExercise(ex.id, { notes: e.target.value })}
              placeholder="Drill technique notes (optional)"
              className="w-full bg-parchment-light border border-ink px-2.5 py-1 text-xs text-ink placeholder:text-ink-muted outline-none"
            />
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setExercises((list) => [...list, blankExercise()])}
        className="w-full flex items-center justify-center gap-1.5 border-2 border-dashed border-ink bg-bone py-2 font-hud text-base text-ink uppercase hover:bg-parchment-light shadow-retro-sm"
      >
        <Plus size={15} /> ADD COMBAT DRILL
      </button>

      <PixelButton
        type="submit"
        variant="pine"
        hudChar="⚔"
        label={plan ? "SAVE ROUTINE CHANGES" : "FORGE ROUTINE SCROLL"}
        className="w-full mt-2"
      />
    </form>
  );
}

function NumberField({ label, value, onChange }) {
  return (
    <div>
      <label className="font-hud text-xs text-ink-muted uppercase block mb-0.5">{label}</label>
      <input
        type="number"
        inputMode="decimal"
        min="0"
        value={value}
        onChange={(e) => onChange(Math.max(0, parseFloat(e.target.value) || 0))}
        className="w-full bg-parchment-light border border-ink px-2 py-1 font-mono tracking-tight text-xs font-bold text-ink text-center outline-none tabular-nums"
      />
    </div>
  );
}
