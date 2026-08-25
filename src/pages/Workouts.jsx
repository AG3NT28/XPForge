import { useMemo, useState, useEffect, useCallback } from "react";
import TopBar from "../components/layout/TopBar";
import QuestCard from "../components/pixel/QuestCard";
import PixelButton from "../components/pixel/PixelButton";
import PlanCard from "../components/workouts/PlanCard";
import PlanForm from "../components/workouts/PlanForm";
import SessionView from "../components/workouts/SessionView";
import HistoryItem from "../components/workouts/HistoryItem";
import Modal from "../components/ui/Modal";
import { useAppState, useAppDispatch } from "../context/AppContext";
import { workoutsThisWeek, totalVolumeAllTime, personalRecords, getTodayDayName } from "../lib/workouts";
import { Sword, Plus, Award } from "lucide-react";

const TABS = ["ROUTINES", "CHRONICLE"];

export default function Workouts() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const [tab, setTab] = useState("ROUTINES");
  const [formOpen, setFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [activePlan, setActivePlan] = useState(null);

  const history = state.workouts?.history;
  const activeSession = state.workouts?.activeSession;
  const streak = state.streaks?.workout || { current: 0, best: 0 };
  const prs = useMemo(() => personalRecords(history || []), [history]);

  const [sessionActive, setSessionActive] = useState(() => !!activeSession);

  // Resume active session on reload if present
  useEffect(() => {
    if (activeSession && !sessionActive) {
      setSessionActive(true);
      if (activeSession.planName) {
        setActivePlan({ id: activeSession.planId, name: activeSession.planName });
      }
    }
  }, [activeSession, sessionActive]);

  const startSession = (plan) => {
    const todayDay = getTodayDayName();
    const effectivePlan =
      plan ||
      (state.workouts?.plans || []).find(
        (p) => (p.days || []).includes(todayDay) || p.day === todayDay
      ) ||
      null;

    const session = {
      id: crypto.randomUUID(),
      planId: effectivePlan?.id || null,
      planName: effectivePlan?.name || "Live Combat Session",
      startedAt: new Date().toISOString(),
      exercises: effectivePlan?.exercises?.length
        ? effectivePlan.exercises.map((ex) => ({
            id: crypto.randomUUID(),
            name: ex.name,
            restSeconds: ex.restSeconds || 90,
            sets: Array.from({ length: ex.targetSets || 1 }, () => ({
              id: crypto.randomUUID(),
              weight: ex.targetWeight || 0,
              reps: ex.targetReps || 0,
              done: false,
            })),
          }))
        : [],
    };
    dispatch({ type: "START_WORKOUT_SESSION", payload: { session } });
    setActivePlan(effectivePlan || null);
    setSessionActive(true);
  };

  const updateSession = useCallback(
    (session) => {
      dispatch({ type: "UPDATE_WORKOUT_SESSION", payload: { session } });
    },
    [dispatch]
  );

  const cancelSession = () => {
    dispatch({ type: "CANCEL_WORKOUT_SESSION" });
    setSessionActive(false);
    setActivePlan(null);
  };

  const finishSession = (session) => {
    dispatch({ type: "FINISH_WORKOUT", payload: { session } });
    setSessionActive(false);
    setActivePlan(null);
    setTab("CHRONICLE");
  };

  if (sessionActive || activeSession) {
    return (
      <div className="pb-44 min-h-screen bg-[#F5EFE0]">
        <TopBar title={activeSession?.planName || activePlan?.name || "Live Combat Session"} subtitle="Training in progress • Auto-saved" />
        <div className="max-w-md mx-auto px-5 mt-4">
          <SessionView
            plan={activePlan}
            initialSession={activeSession}
            onUpdateSession={updateSession}
            onFinish={finishSession}
            onCancel={cancelSession}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="pb-44 min-h-screen bg-[#F5EFE0]">
      <TopBar title="Training Grounds" subtitle="Combat routines & physical prowess" />

      <div className="max-w-md mx-auto px-5 space-y-4 mt-4">
        {/* Main Training Quest Card */}
        <QuestCard
          badge="TRAINING ARENA"
          kicker="WARRIOR'S BARRACKS"
          title="Physical Conditioning"
          copy="Hone your strength through deliberate resistance training. Record your lifts and forge new guild personal records."
          imageSrc="/images/Training.png"
          stampLeft={`STREAK: ${streak.current} SESSIONS`}
          stampRight={`${totalVolumeAllTime(history).toLocaleString()} KG LIFETIME`}
        >
          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t-2 border-dotted border-border-tan">
            <div className="bg-parchment-light border border-ink p-2 text-center">
              <span className="font-hud text-xs text-ink-muted block uppercase">THIS WEEK</span>
              <span className="font-pixel text-lg font-bold text-pine-moss">{workoutsThisWeek(history)}</span>
            </div>
            <div className="bg-parchment-light border border-ink p-2 text-center">
              <span className="font-hud text-xs text-ink-muted block uppercase">STREAK</span>
              <span className="font-pixel text-lg font-bold text-sunset">{streak.current}D</span>
            </div>
            <div className="bg-parchment-light border border-ink p-2 text-center">
              <span className="font-hud text-xs text-ink-muted block uppercase">VOLUME</span>
              <span className="font-pixel text-base font-bold text-sky-cobalt">{totalVolumeAllTime(history).toLocaleString()}KG</span>
            </div>
          </div>
        </QuestCard>

        {/* Enter Combat Arena Hero Button */}
        <PixelButton
          onClick={() => startSession(null)}
          variant="pine"
          hudChar="⚔"
          label="ENTER COMBAT ARENA"
          className="w-full"
        />

        {/* Segmented Switcher */}
        <div className="flex bg-parchment-dark border-2 border-ink p-1 gap-1 shadow-retro-sm">
          {TABS.map((t) => {
            const isSelected = tab === t;
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-1 font-hud text-base uppercase border transition-all ${
                  isSelected
                    ? "bg-ink text-bone border-ink font-bold shadow-retro-sm"
                    : "bg-bone text-ink border-transparent hover:border-ink"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>

        {/* Routines View */}
        {tab === "ROUTINES" && (
          <div className="space-y-3">
            {(state.workouts?.plans || []).length === 0 && (
              <div className="ow-quest-card--flat p-8 text-center bg-bone">
                <Sword size={36} className="mx-auto mb-2 opacity-50 text-ink" />
                <p className="font-pixel text-base text-ink uppercase">No routines forged yet</p>
                <p className="font-hud text-sm text-ink-muted mt-1 uppercase">Forge a combat routine using the button below.</p>
              </div>
            )}
            {(state.workouts?.plans || []).map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                onStart={startSession}
                onEdit={(p) => {
                  setEditingPlan(p);
                  setFormOpen(true);
                }}
              />
            ))}

            <button
              onClick={() => {
                setEditingPlan(null);
                setFormOpen(true);
              }}
              className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-ink bg-bone p-3 font-hud text-base font-bold text-ink uppercase hover:bg-parchment-light shadow-retro-sm"
            >
              <Plus size={16} /> FORGE NEW ROUTINE
            </button>
          </div>
        )}

        {/* History View */}
        {tab === "CHRONICLE" && (
          <div className="space-y-3">
            {history.length === 0 && (
              <div className="ow-quest-card--flat p-8 text-center bg-bone">
                <p className="font-pixel text-base text-ink uppercase">No combat logs recorded yet</p>
                <p className="font-hud text-sm text-ink-muted mt-1 uppercase">Complete a training session to chronicle history.</p>
              </div>
            )}
            {history.map((session) => (
              <HistoryItem key={session.id} session={session} />
            ))}

            {prs.length > 0 && (
              <div className="pt-2">
                <h2 className="font-hud text-base uppercase tracking-wider text-ink font-bold mb-2 px-1 flex items-center gap-1.5">
                  <Award size={16} className="text-gold-sand" />
                  [GUILD PERSONAL RECORDS (PRS)]
                </h2>
                <div className="ow-quest-card--flat p-3 bg-bone space-y-1.5">
                  {prs.slice(0, 5).map((pr) => (
                    <div key={pr.name} className="flex justify-between items-center text-xs font-body border-b border-dotted border-border-tan pb-1">
                      <span className="font-semibold text-ink uppercase">{pr.name}</span>
                      <span className="font-pixel text-sm font-bold text-pine-moss">
                        {pr.weight} KG × {pr.reps} REPS
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingPlan ? "EDIT COMBAT ROUTINE" : "FORGE NEW ROUTINE"}
      >
        <PlanForm plan={editingPlan} onDone={() => setFormOpen(false)} />
      </Modal>
    </div>
  );
}
