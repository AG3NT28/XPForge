import { useState, useMemo } from "react";
import { useAppState, useAppDispatch } from "../context/AppContext";
import { Plus, Target, Award, CheckCircle } from "lucide-react";
import TopBar from "../components/layout/TopBar";
import QuestCard from "../components/pixel/QuestCard";
import PixelButton from "../components/pixel/PixelButton";
import GoalCard from "../components/goals/GoalCard";
import GoalForm from "../components/goals/GoalForm";
import Modal from "../components/ui/Modal";
import { calculateGoalProgress } from "../lib/goals";

const TABS = ["ACTIVE", "CONQUERED", "ALL"];

export default function Goals() {
  const state = useAppState();
  const dispatch = useAppDispatch();

  const [tab, setTab] = useState("ACTIVE");
  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);

  const goals = state.goals || [];
  const totalGoals = goals.length;
  const conqueredCount = goals.filter((g) => g.completed || calculateGoalProgress(g) >= 100).length;

  const avgProgress = useMemo(() => {
    if (!totalGoals) return 0;
    const sum = goals.reduce((acc, g) => acc + calculateGoalProgress(g), 0);
    return Math.round(sum / totalGoals);
  }, [goals, totalGoals]);

  const filteredGoals = useMemo(() => {
    if (tab === "ACTIVE") {
      return goals.filter((g) => !g.completed && calculateGoalProgress(g) < 100);
    }
    if (tab === "CONQUERED") {
      return goals.filter((g) => g.completed || calculateGoalProgress(g) >= 100);
    }
    return goals;
  }, [goals, tab]);

  const handleUpdateProgress = (id, currentAmount) => {
    dispatch({ type: "UPDATE_GOAL_PROGRESS", payload: { id, currentAmount } });
  };

  const handleEdit = (goal) => {
    setEditingGoal(goal);
    setFormOpen(true);
  };

  const handleDelete = (id) => {
    dispatch({ type: "DELETE_GOAL", payload: { id } });
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setEditingGoal(null);
  };

  return (
    <div className="pb-44 min-h-screen bg-[#F5EFE0]">
      <TopBar
        title="Realm Milestones"
        subtitle="Long-term epic achievements"
        right={
          <button
            onClick={() => {
              setEditingGoal(null);
              setFormOpen(true);
            }}
            aria-label="New Milestone"
            className="ow-retro-btn p-2 text-ink flex items-center justify-center"
          >
            <Plus size={18} />
          </button>
        }
      />

      <div className="max-w-md mx-auto px-5 space-y-4 mt-4">
        {/* Main Milestones Quest Card */}
        <QuestCard
          badge={`MILESTONES • ${conqueredCount}/${totalGoals} CONQUERED`}
          kicker="LONG-TERM VISION & GLORY"
          title="Grand Citadel Milestones"
          copy="Epic undertakings that span seasons. Advance step by step toward monumental glory."
          imageSrc="/images/Goals.jpg"
          stampLeft={`AVG PROGRESS: ${avgProgress}%`}
          stampRight={`+50 XP PER MILESTONE`}
        >
          {/* Milestone Overview Progress Bar */}
          <div className="mb-2 mt-1">
            <div className="flex items-center justify-between font-hud text-base mb-1 uppercase">
              <span className="text-ink-soft">CITADEL CONQUEST PROGRESS</span>
              <span className="text-sky-cobalt font-bold font-mono tracking-tight text-lg tabular-nums">
                {avgProgress}% AVERAGE
              </span>
            </div>
            <div className="w-full h-4 bg-parchment-dark border-2 border-ink p-0.5 flex">
              <div
                className="h-full bg-sky-cobalt border-r border-ink transition-all duration-300"
                style={{ width: `${avgProgress}%` }}
              />
            </div>
          </div>
        </QuestCard>

        {/* Tab Switcher */}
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
                {t} {t === "ACTIVE" && `(${totalGoals - conqueredCount})`}
              </button>
            );
          })}
        </div>

        {/* Goals List */}
        <div className="space-y-3">
          {filteredGoals.length > 0 ? (
            filteredGoals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onUpdateProgress={handleUpdateProgress}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))
          ) : (
            <div className="ow-quest-card--flat p-6 text-center bg-bone">
              <p className="font-hud text-base text-ink-muted uppercase">
                [NO MILESTONES FOUND IN THIS VAULT]
              </p>
            </div>
          )}
        </div>

        {/* Action Button */}
        <PixelButton
          onClick={() => {
            setEditingGoal(null);
            setFormOpen(true);
          }}
          variant="cobalt"
          hudChar="+"
          label="FORGE NEW REALM MILESTONE"
          className="w-full"
        />
      </div>

      {/* Goal Form Modal */}
      <Modal
        open={formOpen}
        onClose={handleCloseForm}
        title={editingGoal ? "EDIT REALM MILESTONE" : "FORGE NEW REALM MILESTONE"}
      >
        <GoalForm goal={editingGoal} onDone={handleCloseForm} />
      </Modal>
    </div>
  );
}
