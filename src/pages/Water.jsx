import { useMemo, useState } from "react";
import TopBar from "../components/layout/TopBar";
import QuestCard from "../components/pixel/QuestCard";
import PixelButton from "../components/pixel/PixelButton";
import Modal from "../components/ui/Modal";
import { useAppState, useAppDispatch } from "../context/AppContext";
import { todaysEntries, todaysTotal, last7Days } from "../lib/water";
import { Trash2, Settings2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { vibrateMedium } from "../lib/haptics";
import { playBlip } from "../lib/audio";

const QUICK_CONTAINERS = [
  { amount: 250, label: "POTION VIAL", icon: "🧪" },
  { amount: 500, label: "ELIXIR FLASK", icon: "💧" },
  { amount: 750, label: "MANA TANKARD", icon: "🏺" },
];

const TARGET_PRESETS = [2000, 2500, 3000, 3500, 4000];

export default function Water() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const [customAmount, setCustomAmount] = useState("");
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [targetDraft, setTargetDraft] = useState(String(state.water?.target || 3000));

  const target = state.water?.target || 3000;
  const total = useMemo(() => todaysTotal(state.water?.log || []), [state.water?.log]);
  const entries = useMemo(() => todaysEntries(state.water?.log || []), [state.water?.log]);
  const week = useMemo(() => last7Days(state.water?.log || []), [state.water?.log]);
  const pct = Math.min(100, Math.round((total / target) * 100));
  const streak = state.streaks?.waterGoal || { current: 0, best: 0 };
  const maxWeek = Math.max(target, ...week.map((d) => d.total), 1);

  const addAmount = (ml) => {
    vibrateMedium();
    playBlip();
    dispatch({ type: "ADD_WATER_ENTRY", payload: { amountMl: ml } });
  };

  const submitCustom = (e) => {
    e.preventDefault();
    const ml = Number(customAmount);
    if (ml > 0) addAmount(ml);
    setCustomAmount("");
  };

  const openTargetModal = () => {
    setTargetDraft(String(target));
    setTargetModalOpen(true);
  };

  const saveTarget = (e) => {
    if (e) e.preventDefault();
    const t = Number(targetDraft);
    if (t > 0) dispatch({ type: "SET_WATER_TARGET", payload: { target: t } });
    setTargetModalOpen(false);
  };

  return (
    <div className="pb-44 min-h-screen bg-[#F5EFE0]">
      <TopBar
        title="The Well of Life"
        subtitle="Daily hydration & elixir reserves"
        right={
          <button
            onClick={openTargetModal}
            className="ow-retro-btn p-2 text-ink flex items-center justify-center"
            aria-label="Edit daily target"
          >
            <Settings2 size={18} />
          </button>
        }
      />

      <div className="max-w-md mx-auto px-5 space-y-4 mt-4">
        {/* Main Hydro Quest Card */}
        <QuestCard
          badge={`THE WELL • ${pct}% HYDRATED`}
          kicker="ANCIENT ELIXIR SPRINGS"
          title="Daily Hydration Draught"
          copy="Drink deeply from the restorative waters to maintain maximum guild endurance and mana flow."
          imageSrc="/images/Water.png"
          stampLeft={`STREAK: ${streak.current} DAYS (BEST: ${streak.best}D)`}
          stampRight={pct >= 100 ? "GOAL ACHIEVED ✓" : `${target - total}ML REMAINING`}
        >
          {/* 16-Bit Stepped Water Level Bar */}
          <div className="mb-2 mt-1">
            <div className="flex items-center justify-between font-hud text-base mb-1 uppercase">
              <span className="text-ink-soft">RESERVOIR CAPACITY</span>
              <span className="text-potion-cyan font-bold font-mono tracking-tight text-lg tabular-nums">
                {total.toLocaleString("en-IN")} / {target.toLocaleString("en-IN")} ML
              </span>
            </div>
            <div className="w-full h-5 bg-parchment-dark border-2 border-ink p-0.5 flex">
              <div
                className="h-full bg-potion-cyan border-r border-ink transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </QuestCard>

        {/* Quick Draught Container Cards */}
        <div>
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="font-hud text-base uppercase tracking-wider text-ink font-bold">
              [POTION FLASKS & CONTAINERS]
            </h2>
            <button
              onClick={openTargetModal}
              className="font-hud text-xs text-sky-cobalt underline uppercase"
            >
              Adjust Target ({target.toLocaleString("en-IN")}ml)
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {QUICK_CONTAINERS.map((c) => (
              <button
                key={c.amount}
                onClick={() => addAmount(c.amount)}
                className="ow-quest-card--flat p-3 flex flex-col items-center gap-1 active:translate-x-0.5 active:translate-y-0.5 transition-all text-center bg-bone group hover:shadow-retro-md"
              >
                <span className="text-2xl">{c.icon}</span>
                <span className="font-mono tracking-tight text-base font-bold text-potion-cyan tabular-nums">+{c.amount}ML</span>
                <span className="font-hud text-xs text-ink-muted uppercase">{c.label}</span>
              </button>
            ))}
          </div>

          {/* Custom ml form */}
          <form onSubmit={submitCustom} className="flex gap-2 mt-2.5">
            <input
              type="number"
              inputMode="numeric"
              min="1"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              placeholder="Custom draught volume (ml)..."
              className="flex-1 bg-bone border-2 border-ink shadow-retro-sm px-3 py-2 text-xs text-ink placeholder:text-ink-muted outline-none font-body"
            />
            <button
              type="submit"
              disabled={!customAmount}
              className="px-4 bg-potion-cyan text-bone border-2 border-ink shadow-retro-sm hover:opacity-90 font-hud text-base font-bold transition-all disabled:opacity-40 uppercase"
            >
              DRINK
            </button>
          </form>
        </div>

        {/* 7-Day Pixel Stepped Chart */}
        <div className="ow-quest-card--flat p-4 bg-bone">
          <div className="flex items-center justify-between mb-2 border-b-2 border-dotted border-border-tan pb-1.5">
            <h2 className="font-hud text-base uppercase tracking-wider text-ink font-bold">
              [7-DAY SPRINGS LOG]
            </h2>
            <span className="font-hud text-xs text-ink-muted uppercase">
              TARGET: {target}ML / DAY
            </span>
          </div>

          <div className="flex items-end justify-between gap-2 h-24 pt-2">
            {week.map((d) => {
              const heightPct = Math.max(10, (d.total / maxWeek) * 100);
              const isGoalMet = d.total >= target;
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <div
                    className={`w-full border-2 border-ink transition-all ${
                      isGoalMet ? "bg-potion-cyan shadow-retro-sm" : "bg-parchment-dark"
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`${d.total} ml`}
                  />
                  <span className="font-hud text-xs text-ink uppercase">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Today's Log List */}
        <div>
          <h2 className="font-hud text-base uppercase tracking-wider text-ink font-bold mb-2 px-1">
            [TODAY'S DRAUGHTS ({entries.length})]
          </h2>
          <div className="space-y-2">
            {entries.length === 0 ? (
              <div className="ow-quest-card--flat p-6 text-center bg-bone">
                <p className="font-pixel text-sm text-ink uppercase">No draughts recorded today</p>
                <p className="font-hud text-xs text-ink-muted mt-1 uppercase">Drink from the flasks above to log water.</p>
              </div>
            ) : (
              [...entries].reverse().map((e) => (
                <div
                  key={e.id}
                  className="ow-quest-card--flat px-3 py-2 flex items-center justify-between bg-bone"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm">💧</span>
                    <span className="font-mono tracking-tight text-sm text-ink font-bold tabular-nums">
                      +{Number(e.amountMl || 0).toLocaleString("en-IN")} ML
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-hud text-xs text-ink-muted">
                      {e.time ? format(parseISO(e.time), "h:mm a") : ""}
                    </span>
                    <button
                      onClick={() => dispatch({ type: "DELETE_WATER_ENTRY", payload: { id: e.id } })}
                      className="p-1 border border-ink hover:bg-sunset hover:text-bone shadow-retro-sm text-ink"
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

      {/* Target Intake Modal */}
      <Modal
        open={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        title="ADJUST SPRINGS CAPACITY"
      >
        <form onSubmit={saveTarget} className="space-y-4">
          <div>
            <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
              [PRESET CAPACITY VOLUMES]
            </label>
            <div className="grid grid-cols-3 gap-2">
              {TARGET_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setTargetDraft(String(p))}
                  className={`py-1.5 px-2 text-center font-hud text-base border-2 uppercase transition-all ${
                    Number(targetDraft) === p
                      ? "bg-ink text-bone border-ink shadow-retro-sm font-bold"
                      : "bg-bone text-ink border-ink hover:bg-parchment-dark"
                  }`}
                >
                  {p.toLocaleString()} ML
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
              [TARGET DAILY CONSUMPTION (ML/DAY)]
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="100"
              step="50"
              required
              value={targetDraft}
              onChange={(e) => setTargetDraft(e.target.value)}
              className="w-full bg-bone border-2 border-ink shadow-retro-sm px-3 py-2 font-pixel text-xl font-bold text-ink outline-none"
            />
          </div>

          <PixelButton
            type="submit"
            variant="cyan"
            hudChar="💧"
            label="CONFIRM SPRINGS CAPACITY"
            className="w-full mt-2"
          />
        </form>
      </Modal>
    </div>
  );
}
