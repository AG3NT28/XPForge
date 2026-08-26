import { useEffect, useRef, useState, useMemo } from "react";
import { Check, Plus, X, Calendar, ChevronDown, ChevronUp } from "lucide-react";
import { formatDuration, getTodayDayName, DAYS_OF_WEEK } from "../../lib/workouts";
import { useAppState } from "../../context/AppContext";
import PixelButton from "../pixel/PixelButton";
import { vibrateLight, vibrateMedium, vibrateSuccess } from "../../lib/haptics";
import { playBlip, playVictoryChime } from "../../lib/audio";

function exercisesFromPlan(plan) {
  if (!plan) return [];
  return (plan.exercises || []).map((ex) => ({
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
  const state = useAppState();
  const allPlans = state.workouts?.plans;
  const todayDayName = getTodayDayName();

  const [currentPlan, setCurrentPlan] = useState(() => {
    if (plan) return plan;
    if (initialSession?.planId) {
      return allPlans.find((p) => p.id === initialSession.planId) || null;
    }
    // If no plan specified, look for today's routine
    const todayMatch = allPlans.find(
      (p) => (p.days || []).includes(todayDayName) || p.day === todayDayName
    );
    return todayMatch || null;
  });

  const [exercises, setExercises] = useState(() => {
    if (initialSession?.exercises?.length) return initialSession.exercises;
    if (plan) return exercisesFromPlan(plan);
    const todayMatch = allPlans.find(
      (p) => (p.days || []).includes(todayDayName) || p.day === todayDayName
    );
    if (todayMatch) return exercisesFromPlan(todayMatch);
    return [];
  });

  const [selectedDayFilter, setSelectedDayFilter] = useState("TODAY");
  const [showRoutinesDrawer, setShowRoutinesDrawer] = useState(true);
  const [newExerciseName, setNewExerciseName] = useState("");
  const [restRemaining, setRestRemaining] = useState(0);
  const startedAt = useRef(initialSession?.startedAt || new Date().toISOString());
  const tickRef = useRef(null);

  // Filter routines by selected day
  const filteredPlans = useMemo(() => {
    const plans = allPlans || [];
    if (selectedDayFilter === "TODAY") {
      return plans.filter(
        (p) => (p.days || []).includes(todayDayName) || p.day === todayDayName
      );
    }
    if (selectedDayFilter === "ALL") {
      return plans;
    }
    return plans.filter(
      (p) => (p.days || []).includes(selectedDayFilter) || p.day === selectedDayFilter
    );
  }, [allPlans, selectedDayFilter, todayDayName]);

  // Sync session changes back to global state for auto-save
  useEffect(() => {
    if (onUpdateSession) {
      onUpdateSession({
        id: initialSession?.id || crypto.randomUUID(),
        planId: currentPlan?.id || initialSession?.planId || null,
        planName: currentPlan?.name || initialSession?.planName || "Combat Training",
        startedAt: startedAt.current,
        exercises,
      });
    }
  }, [exercises, initialSession?.id, initialSession?.planId, initialSession?.planName, onUpdateSession, currentPlan]);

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

  const loadPlanIntoSession = (p) => {
    if (exercises.some((e) => e.sets?.some((s) => s.done))) {
      if (!confirm(`Switch to routine "${p.name}"? Progress on existing completed sets will be replaced.`)) {
        return;
      }
    }
    setCurrentPlan(p);
    setExercises(exercisesFromPlan(p));
  };

  const updateSet = (exId, setId, changes) => {
    setExercises((list) =>
      list.map((ex) =>
        ex.id !== exId ? ex : { ...ex, sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...changes } : s)) }
      )
    );
  };

  const toggleSetDone = (ex, set) => {
    const willBeDone = !set.done;
    if (willBeDone) {
      vibrateMedium();
      playBlip();
      setRestRemaining(ex.restSeconds || 90);
    } else {
      vibrateLight();
    }
    updateSet(ex.id, set.id, { done: willBeDone });
  };

  const addSet = (exId) => {
    vibrateLight();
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
    vibrateLight();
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
    vibrateSuccess();
    playVictoryChime();
    const finishedAt = new Date().toISOString();
    const durationSec = Math.round((new Date(finishedAt) - new Date(startedAt.current)) / 1000);
    onFinish({
      id: crypto.randomUUID(),
      planId: currentPlan?.id || null,
      planName: currentPlan?.name || "Combat Training",
      startedAt: startedAt.current,
      finishedAt,
      durationSec,
      exercises,
    });
  };

  return (
    <div className="space-y-4">
      {/* Day-Based Routine Session Drawer */}
      <div className="ow-quest-card--flat p-3.5 bg-bone space-y-2.5">
        <div className="flex items-center justify-between border-b border-border-tan pb-2">
          <div className="flex items-center gap-1.5 font-hud text-xs font-bold text-ink uppercase tracking-wider">
            <Calendar size={14} className="text-pine-moss" />
            <span>DAY ROUTINES • {todayDayName.toUpperCase()}</span>
          </div>

          <button
            onClick={() => setShowRoutinesDrawer((prev) => !prev)}
            className="flex items-center gap-1 font-hud text-xs text-sky-cobalt uppercase font-bold hover:underline"
          >
            <span>{showRoutinesDrawer ? "HIDE ROUTINES" : "BROWSE ROUTINES"}</span>
            {showRoutinesDrawer ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>

        {showRoutinesDrawer && (
          <div className="space-y-2.5">
            {/* Day Selector Pills */}
            <div className="flex gap-1 overflow-x-auto no-scrollbar pb-0.5">
              <button
                onClick={() => setSelectedDayFilter("TODAY")}
                className={`px-2 py-1 font-hud text-[11px] font-bold uppercase border shrink-0 transition-all ${
                  selectedDayFilter === "TODAY"
                    ? "bg-pine-moss text-bone border-ink shadow-retro-sm"
                    : "bg-parchment-light text-ink border-ink/40"
                }`}
              >
                ⭐ TODAY ({todayDayName.slice(0, 3)})
              </button>

              {DAYS_OF_WEEK.map((day) => (
                <button
                  key={day}
                  onClick={() => setSelectedDayFilter(day)}
                  className={`px-2 py-1 font-hud text-[11px] font-bold uppercase border shrink-0 transition-all ${
                    selectedDayFilter === day
                      ? "bg-ink text-bone border-ink shadow-retro-sm"
                      : "bg-parchment-light text-ink border-ink/40"
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}

              <button
                onClick={() => setSelectedDayFilter("ALL")}
                className={`px-2 py-1 font-hud text-[11px] font-bold uppercase border shrink-0 transition-all ${
                  selectedDayFilter === "ALL"
                    ? "bg-ink text-bone border-ink shadow-retro-sm"
                    : "bg-parchment-light text-ink border-ink/40"
                }`}
              >
                ALL
              </button>
            </div>

            {/* Routine Session List for Selected Day */}
            <div className="space-y-1.5">
              {filteredPlans.length === 0 ? (
                <div className="p-2.5 bg-parchment-light border border-ink text-center font-hud text-xs text-ink-muted uppercase">
                  No routines scheduled for {selectedDayFilter === "TODAY" ? `Today (${todayDayName})` : selectedDayFilter}
                </div>
              ) : (
                filteredPlans.map((p) => {
                  const isCurrent = currentPlan?.id === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`p-2 border-2 flex items-center justify-between gap-2 transition-all ${
                        isCurrent
                          ? "bg-pine-moss/10 border-pine-moss shadow-retro-sm"
                          : "bg-parchment-light border-ink"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-pixel text-xs font-bold text-ink uppercase truncate">
                          <span>{p.name}</span>
                          {isCurrent && (
                            <span className="px-1 py-0.2 bg-pine-moss text-bone font-hud text-[8px] uppercase font-bold">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <div className="font-hud text-[10px] text-ink-muted uppercase truncate">
                          {p.exercises?.length || 0} DRILLS • {(p.days || []).map((d) => d.slice(0, 3)).join(", ") || "ANY DAY"}
                        </div>
                      </div>

                      <button
                        onClick={() => loadPlanIntoSession(p)}
                        className={`px-2.5 py-1 font-hud text-xs font-bold uppercase border shadow-retro-sm shrink-0 active:scale-95 transition-transform ${
                          isCurrent
                            ? "bg-pine-moss text-bone border-ink"
                            : "bg-bone text-ink border-ink hover:bg-parchment-dark"
                        }`}
                      >
                        {isCurrent ? "✓ LOADED" : "LOAD DRILLS →"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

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
                  inputMode="decimal"
                  min="0"
                  step="0.5"
                  value={set.weight}
                  onChange={(e) => updateSet(ex.id, set.id, { weight: Math.max(0, parseFloat(e.target.value) || 0) })}
                  className="w-16 bg-parchment-light border border-ink px-1.5 py-1.5 font-mono tracking-tight text-xs font-bold text-center text-ink outline-none tabular-nums"
                />
                <span className="font-hud text-xs text-ink-muted">KG ×</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={set.reps}
                  onChange={(e) => updateSet(ex.id, set.id, { reps: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                  className="w-14 bg-parchment-light border border-ink px-1.5 py-1.5 font-mono tracking-tight text-xs font-bold text-center text-ink outline-none tabular-nums"
                />
                <button
                  onClick={() => toggleSetDone(ex, set)}
                  className={`ml-auto w-8 h-8 sm:w-7 sm:h-7 border-2 border-ink flex items-center justify-center shrink-0 active:scale-90 transition-transform ${
                    set.done ? "bg-pine-moss text-bone shadow-retro-sm" : "bg-bone hover:bg-parchment-light"
                  }`}
                  aria-label={set.done ? "Mark set incomplete" : "Complete set"}
                >
                  {set.done && <Check size={16} className="text-bone" strokeWidth={3.5} />}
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
