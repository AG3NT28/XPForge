import { useEffect, useRef, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { formatDuration } from "../../lib/workouts";
import PixelButton from "../pixel/PixelButton";

function exercisesFromPlan(plan) {
  if (!plan) return [];
  return plan.exercises.map((ex) => ({
    id: crypto.randomUUID(),
    name: ex.name,
    restSeconds: ex.restSeconds || 90,
    sets: Array.from({ length: ex.targetSets || 1 }, () => ({
      id: crypto.randomUUID(),
      weight: ex.targetWeight || 0,
      reps: ex.targetReps || 0,
      done: false,
    })),
  }));
}

export default function SessionView({ plan, initialSession, onUpdateSession, onFinish, onCancel }) {
  const [exercises, setExercises] = useState(() => {
    if (initialSession?.exercises?.length) return initialSession.exercises;
    return exercisesFromPlan(plan);
  });
  const [newExerciseName, setNewExerciseName] = useState("");
  const [restRemaining, setRestRemaining] = useState(0);
  const startedAt = useRef(initialSession?.startedAt || new Date().toISOString());
  const tickRef = useRef(null);

  // Sync session changes back to global state for auto-save
  useEffect(() => {
    if (onUpdateSession) {
      onUpdateSession({
        id: initialSession?.id || crypto.randomUUID(),
        planId: plan?.id || initialSession?.planId || null,
        planName: plan?.name || initialSession?.planName || "Ad-hoc combat workout",
        startedAt: startedAt.current,
        exercises,
      });
    }
  }, [exercises, initialSession?.id, initialSession?.planId, initialSession?.planName, onUpdateSession, plan]);

  useEffect(() => {
    if (restRemaining <= 0) {
      clearInterval(tickRef.current);
      return;
    }
    tickRef.current = setInterval(() => {
      setRestRemaining((r) => (r <= 1 ? 0 : r - 1));
    }, 1000);
    return () => clearInterval(tickRef.current);
  }, [restRemaining]);

  const updateSet = (exId, setId, changes) => {
    setExercises((list) =>
      list.map((ex) =>
        ex.id !== exId ? ex : { ...ex, sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...changes } : s)) }
      )
    );
  };

  const toggleSetDone = (ex, set) => {
    const willBeDone = !set.done;
    updateSet(ex.id, set.id, { done: willBeDone });
    if (willBeDone) setRestRemaining(ex.restSeconds || 90);
  };

  const addSet = (exId) => {
    setExercises((list) =>
      list.map((ex) => {
        if (ex.id !== exId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [...ex.sets, { id: crypto.randomUUID(), weight: last?.weight || 0, reps: last?.reps || 0, done: false }],
        };
      })
    );
  };

  const addExercise = () => {
    if (!newExerciseName.trim()) return;
    setExercises((list) => [
      ...list,
      {
        id: crypto.randomUUID(),
        name: newExerciseName.trim(),
        restSeconds: 90,
        sets: [{ id: crypto.randomUUID(), weight: 0, reps: 0, done: false }],
      },
    ]);
    setNewExerciseName("");
  };

  const finish = () => {
    const finishedAt = new Date().toISOString();
    const durationSec = Math.round((new Date(finishedAt) - new Date(startedAt.current)) / 1000);
    onFinish({
      id: crypto.randomUUID(),
      planId: plan?.id || null,
      planName: plan?.name || "Ad-hoc combat workout",
      startedAt: startedAt.current,
      finishedAt,
      durationSec,
      exercises,
    });
  };

  return (
    <div className="space-y-4">
      {restRemaining > 0 && (
        <div className="sticky top-14 z-10 bg-gold-sand text-ink border-2 border-ink shadow-retro px-4 py-2.5 flex items-center justify-between font-hud">
          <span className="text-base font-bold uppercase">REST TIMER: {formatDuration(restRemaining)}</span>
          <button onClick={() => setRestRemaining(0)} className="text-xs uppercase underline">
            SKIP REST
          </button>
        </div>
      )}

      {exercises.map((ex) => (
        <div key={ex.id} className="ow-quest-card--flat p-3.5 bg-bone">
          <h3 className="font-pixel text-sm font-bold text-ink uppercase mb-2">{ex.name}</h3>
          <div className="space-y-1.5">
            {ex.sets.map((set, i) => (
              <div key={set.id} className="flex items-center gap-2">
                <span className="font-hud text-xs text-ink-muted w-10 uppercase">SET {i + 1}</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={set.weight}
                  onChange={(e) => updateSet(ex.id, set.id, { weight: Math.max(0, parseFloat(e.target.value) || 0) })}
                  className="w-16 bg-parchment-light border border-ink px-1.5 py-1 font-mono tracking-tight text-xs font-bold text-center text-ink outline-none tabular-nums"
                />
                <span className="font-hud text-xs text-ink-muted">KG ×</span>
                <input
                  type="number"
                  min="0"
                  value={set.reps}
                  onChange={(e) => updateSet(ex.id, set.id, { reps: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                  className="w-14 bg-parchment-light border border-ink px-1.5 py-1 font-mono tracking-tight text-xs font-bold text-center text-ink outline-none tabular-nums"
                />
                <button
                  onClick={() => toggleSetDone(ex, set)}
                  className={`ml-auto w-6 h-6 border-2 border-ink flex items-center justify-center shrink-0 ${
                    set.done ? "bg-pine-moss text-bone shadow-retro-sm" : "bg-bone"
                  }`}
                >
                  {set.done && <Check size={14} className="text-bone" strokeWidth={3.5} />}
                </button>
              </div>
            ))}
          </div>
          <button onClick={() => addSet(ex.id)} className="mt-2.5 font-hud text-xs text-ink flex items-center gap-1 uppercase hover:underline">
            <Plus size={12} /> ADD DRILL SET
          </button>
        </div>
      ))}

      <div className="flex gap-2">
        <input
          value={newExerciseName}
          onChange={(e) => setNewExerciseName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addExercise())}
          placeholder="Add another exercise drill..."
          className="flex-1 bg-bone border-2 border-ink shadow-retro-sm px-3 py-2 text-xs text-ink placeholder:text-ink-muted outline-none font-body"
        />
        <button onClick={addExercise} className="ow-retro-btn px-3 text-sm text-ink flex items-center">
          <Plus size={16} />
        </button>
      </div>

      <div className="flex gap-2 pt-2">
        <button
          onClick={() => confirm("Discard this combat session?") && onCancel()}
          className="flex-1 flex items-center justify-center gap-1.5 border-2 border-ink bg-bone text-ink py-2.5 text-xs font-hud uppercase shadow-retro-sm hover:bg-parchment-dark"
        >
          <X size={15} /> ABANDON
        </button>
        <PixelButton
          onClick={finish}
          variant="pine"
          hudChar="⚔"
          label="CONCLUDE COMBAT"
          className="flex-[2]"
        />
      </div>
    </div>
  );
}
