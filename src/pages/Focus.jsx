import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Flame,
  Volume2,
  VolumeX,
  RotateCcw,
  Target,
  Sparkles,
  Trash2,
  Coffee,
  Sword,
  Clock,
} from "lucide-react";
import TopBar from "../components/layout/TopBar";
import QuestCard from "../components/pixel/QuestCard";
import PixelButton from "../components/pixel/PixelButton";
import Modal from "../components/ui/Modal";
import { useAppState, useAppDispatch } from "../context/AppContext";
import { playVictoryChime, playBlip, campfireAmbience } from "../lib/audio";
import { vibrateLight, vibrateMedium, vibrateSuccess } from "../lib/haptics";
import {
  showFocusModeNotification,
  clearFocusModeNotification,
  sendLocalNotification,
} from "../lib/notifications";
import { todayISO } from "../lib/dateUtils";
import { format, parseISO } from "date-fns";

const PRESETS = [
  { label: "25 MIN", minutes: 25, type: "focus", icon: Flame, desc: "Standard Quest Sprint" },
  { label: "50 MIN", minutes: 50, type: "focus", icon: Sword, desc: "Citadel Deep Work" },
  { label: "15 MIN", minutes: 15, type: "focus", icon: Sparkles, desc: "Quick Recon Sprint" },
  { label: "5 MIN", minutes: 5, type: "break", icon: Coffee, desc: "Mana Recharge Rest" },
  { label: "15 MIN", minutes: 15, type: "break", icon: Coffee, desc: "Long Camp Rest" },
];

export default function Focus() {
  const state = useAppState();
  const dispatch = useAppDispatch();

  const focusData = state.focus || { targetMinutes: 60, history: [] };
  const streak = state.streaks?.focus || { current: 0, best: 0 };
  const activeTasks = useMemo(
    () => (state.tasks || []).filter((t) => t.status !== "completed"),
    [state.tasks]
  );

  // Timer State
  const [selectedMinutes, setSelectedMinutes] = useState(25);
  const [mode, setMode] = useState("focus"); // "focus" | "break"
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [secondsRemaining, setSecondsRemaining] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [autoCompleteTask, setAutoCompleteTask] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [targetMinutesInput, setTargetMinutesInput] = useState(
    String(focusData.targetMinutes || 60)
  );

  const sessionStartTime = useRef(null);

  // Today's focus history stats
  const todayDateStr = todayISO();
  const todaySessions = useMemo(() => {
    return (focusData.history || []).filter(
      (s) => s.finishedAt && s.finishedAt.slice(0, 10) === todayDateStr
    );
  }, [focusData.history, todayDateStr]);

  const todayFocusMinutes = useMemo(() => {
    return todaySessions
      .filter((s) => s.mode === "focus")
      .reduce((sum, s) => sum + (Number(s.durationMin) || 0), 0);
  }, [todaySessions]);

  const targetMinutes = focusData.targetMinutes || 60;
  const targetPct = Math.min(100, Math.round((todayFocusMinutes / targetMinutes) * 100));

  const handleSessionComplete = useCallback(() => {
    setIsActive(false);
    clearFocusModeNotification();
    vibrateSuccess();
    playVictoryChime();

    const task = activeTasks.find((t) => t.id === selectedTaskId);

    // Send high-priority notification to phone
    sendLocalNotification(
      mode === "focus" ? "🏆 Focus Ritual Mastered!" : "☕ Rest Sanctuary Concluded!",
      {
        body: task?.title
          ? `Completed ${selectedMinutes}m focus on "${task.title}". Return to claim glory!`
          : `Your ${selectedMinutes}m concentration ritual is complete.`,
        tag: "focus-complete",
      }
    );

    dispatch({
      type: "COMPLETE_FOCUS_SESSION",
      payload: {
        durationMin: selectedMinutes,
        taskId: selectedTaskId || null,
        taskTitle: task?.title || "",
        mode,
        startedAt: sessionStartTime.current || new Date().toISOString(),
        completeTask: autoCompleteTask && !!selectedTaskId,
      },
    });

    setSecondsRemaining(totalSeconds);
    sessionStartTime.current = null;
  }, [
    activeTasks,
    autoCompleteTask,
    dispatch,
    mode,
    selectedMinutes,
    selectedTaskId,
    totalSeconds,
  ]);

  // Sync with Phone Notification Panel during active Focus Mode
  const tenSecondStep = Math.floor(secondsRemaining / 10);
  useEffect(() => {
    if (isActive) {
      const task = activeTasks.find((t) => t.id === selectedTaskId);
      showFocusModeNotification({
        durationMin: selectedMinutes,
        taskTitle: task?.title || "",
        mode,
        secondsRemaining,
      });
    } else {
      clearFocusModeNotification();
    }
  }, [isActive, mode, selectedMinutes, selectedTaskId, activeTasks, tenSecondStep, secondsRemaining]);

  // Timer interval countdown
  useEffect(() => {
    let interval = null;
    if (isActive) {
      interval = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            setTimeout(() => handleSessionComplete(), 0);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isActive, handleSessionComplete]);

  // Ambient sound handling
  useEffect(() => {
    if (isActive && soundEnabled && mode === "focus") {
      campfireAmbience.start();
    } else {
      campfireAmbience.stop();
    }
    return () => campfireAmbience.stop();
  }, [isActive, soundEnabled, mode]);

  const handleSelectPreset = (preset) => {
    if (isActive) return;
    vibrateLight();
    playBlip();
    setSelectedMinutes(preset.minutes);
    setMode(preset.type);
    setTotalSeconds(preset.minutes * 60);
    setSecondsRemaining(preset.minutes * 60);
  };

  const handleToggleTimer = () => {
    vibrateMedium();
    playBlip();
    if (!isActive) {
      if (secondsRemaining === totalSeconds) {
        sessionStartTime.current = new Date().toISOString();
      }
      setIsActive(true);
    } else {
      setIsActive(false);
    }
  };

  const handleReset = () => {
    vibrateLight();
    playBlip();
    setIsActive(false);
    clearFocusModeNotification();
    setSecondsRemaining(totalSeconds);
    sessionStartTime.current = null;
  };

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const timerPct =
    totalSeconds > 0
      ? Math.min(100, Math.round(((totalSeconds - secondsRemaining) / totalSeconds) * 100))
      : 0;

  const saveTarget = (e) => {
    e.preventDefault();
    const val = Math.max(10, parseInt(targetMinutesInput, 10) || 60);
    dispatch({ type: "SET_FOCUS_TARGET", payload: { targetMinutes: val } });
    setTargetModalOpen(false);
  };

  return (
    <div className="pb-44 min-h-screen bg-[#F5EFE0]">
      <TopBar
        title="Focus Sanctuary"
        subtitle="Deep Work & Concentration Chamber"
        right={
          <button
            onClick={() => setTargetModalOpen(true)}
            className="p-1.5 border-2 border-ink bg-bone hover:bg-parchment-dark shadow-retro-sm text-ink"
            aria-label="Adjust focus target"
          >
            <Target size={18} />
          </button>
        }
      />

      <div className="max-w-md mx-auto px-5 space-y-4 mt-4">
        {/* Main Focus Quest Card */}
        <QuestCard
          badge={`SANCTUARY • ${isActive ? "ACTIVE RITUAL" : mode === "break" ? "MANA REST" : "IDLE"}`}
          kicker="HYPERFOCUS SANCTUARY"
          title="Concentration Chamber"
          copy="Ignite the inner hearth, banish all realm distractions, and channel intense discipline toward your active quests."
          imageSrc="/images/Focus Mode.png"
          artVariant={mode === "break" ? "day" : "night"}
          stampLeft={`STREAK: ${streak.current} DAYS (BEST: ${streak.best}D)`}
          stampRight={`+${Math.max(10, Math.round(selectedMinutes * 1.2))} XP ON COMPLETION`}
        >
          {/* Daily Focus Goal Bar */}
          <div className="mb-2 mt-1">
            <div className="flex items-center justify-between font-hud text-base mb-1 uppercase">
              <span className="text-ink-soft">DAILY CONCENTRATION GOAL</span>
              <span className="text-sky-cobalt font-bold font-mono tracking-tight text-lg tabular-nums">
                {todayFocusMinutes} / {targetMinutes} MIN ({targetPct}%)
              </span>
            </div>
            <div className="w-full h-4 bg-parchment-dark border-2 border-ink p-0.5 flex">
              <div
                className="h-full bg-sky-cobalt border-r border-ink transition-all duration-300"
                style={{ width: `${targetPct}%` }}
              />
            </div>
          </div>
        </QuestCard>

        {/* 16-Bit Focus Hearth & Countdown Centerpiece */}
        <div className="ow-quest-card--flat p-5 bg-bone border-2 border-ink shadow-retro-md text-center space-y-4">
          {/* Animated 16-Bit Hearth Status */}
          <div className="flex items-center justify-between border-b-2 border-dotted border-border-tan pb-2">
            <div className="flex items-center gap-2">
              <span
                className={`w-3 h-3 border border-ink ${
                  isActive
                    ? "bg-sunset animate-pulse shadow-retro-sm"
                    : mode === "break"
                    ? "bg-potion-cyan"
                    : "bg-parchment-dark"
                }`}
              />
              <span className="font-hud text-sm text-ink uppercase font-bold tracking-wider">
                {mode === "focus" ? "⚔️ FOCUS RITUAL" : "☕ MANA RECHARGE"}
              </span>
            </div>

            {/* Hearth Ambience Toggle */}
            <button
              onClick={() => {
                playBlip();
                setSoundEnabled((s) => !s);
              }}
              className={`px-2 py-0.5 border border-ink font-hud text-xs uppercase flex items-center gap-1 shadow-retro-sm transition-all ${
                soundEnabled
                  ? "bg-sunset text-bone font-bold"
                  : "bg-bone text-ink hover:bg-parchment-dark"
              }`}
            >
              {soundEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
              <span>{soundEnabled ? "HEARTH SOUND ON" : "HEARTH SOUND OFF"}</span>
            </button>
          </div>

          {/* Large Monospace Timer Display */}
          <div className="py-2">
            <div className="font-mono font-bold tracking-tight text-6xl text-ink tabular-nums leading-none drop-shadow-sm">
              {formatTimer(secondsRemaining)}
            </div>

            {/* Bound Task Display */}
            {selectedTaskId ? (
              <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-parchment-light border-2 border-ink font-hud text-xs text-ink uppercase shadow-retro-sm">
                <span className="text-sky-cobalt font-bold">QUEST:</span>
                <span className="font-semibold truncate max-w-[220px]">
                  {activeTasks.find((t) => t.id === selectedTaskId)?.title || "Active Bounty"}
                </span>
              </div>
            ) : (
              <p className="font-hud text-xs text-ink-muted mt-2 uppercase tracking-wide">
                [NO SPECIFIC BOUNTY BOUND • GENERAL SANCTUARY FOCUS]
              </p>
            )}
          </div>

          {/* 16-Bit Retro Loading / Essence Charging Bar */}
          <div className="space-y-1.5 text-left pt-1">
            <div className="flex items-center justify-between font-hud text-xs uppercase text-ink-soft">
              <span className="flex items-center gap-1.5 font-bold">
                {isActive ? (
                  <>
                    <span className="inline-block w-2 h-2 bg-sunset animate-ping" />
                    <span className="text-sunset">CHARGING FOCUS ESSENCE...</span>
                  </>
                ) : secondsRemaining !== totalSeconds ? (
                  <span className="text-sky-cobalt">ESSENCE CHARGE PAUSED</span>
                ) : (
                  <span>ESSENCE READY • STANDBY</span>
                )}
              </span>
              <span className="font-mono tracking-tight font-bold text-ink tabular-nums">
                {timerPct}% [{formatTimer(totalSeconds - secondsRemaining)} / {formatTimer(totalSeconds)}]
              </span>
            </div>

            {/* Segmented Loading Bar Container */}
            <div className="relative w-full h-6 bg-parchment-dark border-2 border-ink p-0.5 shadow-inner overflow-hidden flex items-center">
              {/* Animated Progress Fill with Pixel Stripes */}
              <div
                className={`h-full border-r-2 border-ink transition-all duration-300 relative ${
                  mode === "focus" ? "bg-sunset" : "bg-potion-cyan"
                } ${isActive ? "pixel-loading-stripes" : ""}`}
                style={{ width: `${timerPct}%` }}
              >
                {/* Leading edge pixel highlight */}
                {timerPct > 0 && timerPct < 100 && (
                  <div className="absolute top-0 right-0 bottom-0 w-1.5 bg-bone animate-pulse" />
                )}
              </div>

              {/* 10-Segment Overlay Ticks */}
              <div className="absolute inset-0 pointer-events-none grid grid-cols-10 divide-x-2 divide-ink/20 h-full">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="h-full" />
                ))}
              </div>
            </div>

            {/* Micro HUD Readout Ticks */}
            <div className="flex items-center justify-between font-hud text-xs text-ink-muted uppercase px-0.5">
              <span>0% (00:00)</span>
              <span className="font-bold font-mono tracking-tight text-ink tabular-nums">
                {timerPct >= 100 ? "✓ 100% COMPLETE" : `⚡ ${timerPct}% FOCUSED`}
              </span>
              <span>100% ({formatTimer(totalSeconds)})</span>
            </div>
          </div>

          {/* Main Action Buttons */}
          <div className="flex items-center gap-2 pt-1">
            <PixelButton
              onClick={handleToggleTimer}
              variant={isActive ? "sunset" : mode === "focus" ? "cobalt" : "cyan"}
              hudChar={isActive ? "⏸" : "▶"}
              label={isActive ? "PAUSE RITUAL" : "IGNITE FOCUS"}
              className="flex-1"
            />

            {(isActive || secondsRemaining !== totalSeconds) && (
              <button
                onClick={handleReset}
                className="py-3.5 px-4 bg-bone border-2 border-ink shadow-retro hover:bg-parchment-dark text-ink font-hud text-base font-bold uppercase transition-all flex items-center gap-1"
                aria-label="Reset timer"
              >
                <RotateCcw size={16} />
                <span>RESET</span>
              </button>
            )}
          </div>
        </div>

        {/* Preset Duration Selector */}
        <div>
          <h2 className="font-hud text-base uppercase tracking-wider text-ink font-bold mb-2 px-1">
            [RITUAL PRESETS & DURATION]
          </h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {PRESETS.map((p, idx) => {
              const isSelected = selectedMinutes === p.minutes && mode === p.type;
              return (
                <button
                  key={`${p.minutes}-${p.type}-${idx}`}
                  disabled={isActive}
                  onClick={() => handleSelectPreset(p)}
                  className={`p-2 border-2 flex flex-col items-center justify-center transition-all ${
                    isSelected
                      ? "bg-ink text-bone border-ink shadow-retro font-bold"
                      : "bg-bone text-ink border-ink hover:bg-parchment-light shadow-retro-sm disabled:opacity-50"
                  }`}
                >
                  <p.icon size={16} className="mb-1" />
                  <span className="font-mono text-xs font-bold tabular-nums">{p.label}</span>
                  <span className="font-hud text-[10px] text-ink-muted uppercase mt-0.5 truncate max-w-full">
                    {p.type === "focus" ? "FOCUS" : "REST"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bind Quest to Focus Session */}
        <div className="ow-quest-card--flat p-4 bg-bone space-y-3">
          <div className="flex items-center justify-between border-b-2 border-dotted border-border-tan pb-1.5">
            <h2 className="font-hud text-base uppercase tracking-wider text-ink font-bold">
              [BIND BOUNTY TO FOCUS CHAMBER]
            </h2>
            <span className="font-hud text-xs text-ink-muted uppercase">
              {activeTasks.length} OPEN
            </span>
          </div>

          <div>
            <select
              value={selectedTaskId}
              disabled={isActive}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full bg-bone border-2 border-ink shadow-retro-sm px-3 py-2 text-xs text-ink outline-none font-body disabled:opacity-50 cursor-pointer"
            >
              <option value="">-- No specific bounty (General Focus) --</option>
              {activeTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.priority.toUpperCase()}] {t.title} {t.category ? `(${t.category})` : ""}
                </option>
              ))}
            </select>
          </div>

          {selectedTaskId && (
            <label className="flex items-center gap-2 cursor-pointer select-none font-hud text-sm text-ink uppercase">
              <input
                type="checkbox"
                checked={autoCompleteTask}
                onChange={(e) => setAutoCompleteTask(e.target.checked)}
                className="accent-ink rounded-none cursor-pointer"
              />
              <span>AUTO-COMPLETE QUEST WHEN FOCUS SPRINT CONCLUDES</span>
            </label>
          )}
        </div>

        {/* Today's Focus Chronology */}
        <div>
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="font-hud text-base uppercase tracking-wider text-ink font-bold">
              [TODAY'S CONCENTRATION LOG ({todaySessions.length})]
            </h2>
            <span className="font-hud text-xs text-ink-muted uppercase font-mono tabular-nums">
              {todayFocusMinutes} MIN LOGGED
            </span>
          </div>

          <div className="space-y-2">
            {todaySessions.length === 0 ? (
              <div className="ow-quest-card--flat p-6 text-center bg-bone">
                <Clock size={28} className="mx-auto mb-1.5 opacity-40 text-ink" />
                <p className="font-pixel text-sm text-ink uppercase">No focus rituals logged today</p>
                <p className="font-hud text-xs text-ink-muted mt-1 uppercase">
                  Ignite your first focus sprint above to forge XP and streak momentum.
                </p>
              </div>
            ) : (
              todaySessions.map((s) => (
                <div
                  key={s.id}
                  className="ow-quest-card--flat p-3 flex items-center justify-between bg-bone"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 border-2 border-ink flex items-center justify-center shrink-0 shadow-retro-sm ${
                        s.mode === "focus" ? "bg-sunset text-bone" : "bg-potion-cyan text-bone"
                      }`}
                    >
                      {s.mode === "focus" ? <Flame size={16} /> : <Coffee size={16} />}
                    </div>

                    <div className="min-w-0">
                      <div className="font-mono text-sm font-bold text-ink tabular-nums leading-tight">
                        +{s.durationMin} MIN {s.mode === "focus" ? "FOCUS" : "REST"}
                      </div>
                      <div className="font-hud text-xs text-ink-muted uppercase truncate mt-0.5">
                        {s.taskTitle ? `QUEST: ${s.taskTitle}` : "GENERAL SANCTUARY FOCUS"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-hud text-xs text-ink-soft">
                      {s.finishedAt ? format(parseISO(s.finishedAt), "h:mm a") : ""}
                    </span>

                    <button
                      onClick={() =>
                        confirm("Delete this focus chronicle entry?") &&
                        dispatch({ type: "DELETE_FOCUS_SESSION", payload: { id: s.id } })
                      }
                      className="p-1 border border-ink bg-bone hover:bg-sunset hover:text-bone shadow-retro-sm text-ink"
                      aria-label="Delete entry"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Target Modal */}
      <Modal
        open={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        title="ADJUST DAILY FOCUS TARGET"
      >
        <form onSubmit={saveTarget} className="space-y-4">
          <div>
            <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
              [TARGET FOCUS MINUTES / DAY]
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="10"
              step="5"
              required
              value={targetMinutesInput}
              onChange={(e) => setTargetMinutesInput(e.target.value)}
              className="w-full bg-bone border-2 border-ink shadow-retro-sm px-3 py-2 font-mono text-xl font-bold text-ink outline-none tabular-nums"
            />
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[30, 60, 90, 120].map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => setTargetMinutesInput(String(min))}
                className={`py-1.5 px-2 text-center font-hud text-sm border-2 uppercase transition-all ${
                  Number(targetMinutesInput) === min
                    ? "bg-ink text-bone border-ink shadow-retro-sm font-bold"
                    : "bg-bone text-ink border-ink hover:bg-parchment-dark"
                }`}
              >
                {min} MIN
              </button>
            ))}
          </div>

          <PixelButton
            type="submit"
            variant="cobalt"
            hudChar="⚡"
            label="CONFIRM FOCUS TARGET"
            className="w-full mt-2"
          />
        </form>
      </Modal>
    </div>
  );
}
