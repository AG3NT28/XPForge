import { createContext, useContext, useEffect, useReducer, useState, useRef } from "react";
import { v4 as uuid } from "uuid";
import { format, addDays } from "date-fns";
import { loadState, saveState, defaultState } from "../lib/storage";
import {
  TASK_XP,
  BONUS_XP,
  WATER_GOAL_XP,
  WORKOUT_COMPLETE_XP,
  FINANCE_LOG_XP,
  FOCUS_SESSION_XP,
  GOAL_COMPLETE_XP,
  levelFromTotalXp,
} from "../lib/xp";
import { markStreakDay } from "../lib/streaks";
import { todayISO } from "../lib/dateUtils";
import { todaysTotal } from "../lib/water";

const AppStateContext = createContext(null);
const AppDispatchContext = createContext(null);

function addXp(state, amount, reason, extra = {}) {
  if (amount <= 0) return state;
  state.xp.total += amount;
  state.xp.history.unshift({ id: uuid(), amount, reason, date: new Date().toISOString(), ...extra });
}

function getNextRecurrenceDate(dueDateISO, recurrence) {
  const base = dueDateISO ? new Date(dueDateISO) : new Date();
  if (recurrence === "daily") {
    return format(addDays(base, 1), "yyyy-MM-dd");
  }
  if (recurrence === "weekly") {
    return format(addDays(base, 7), "yyyy-MM-dd");
  }
  if (recurrence === "weekdays") {
    let next = addDays(base, 1);
    while (next.getDay() === 0 || next.getDay() === 6) {
      next = addDays(next, 1);
    }
    return format(next, "yyyy-MM-dd");
  }
  return null;
}

function reducer(state, action) {
  switch (action.type) {
    case "ADD_TASK": {
      const task = {
        id: uuid(),
        title: action.payload.title,
        description: action.payload.description || "",
        status: "todo",
        priority: action.payload.priority || "medium",
        dueDate: action.payload.dueDate || null,
        category: action.payload.category || "",
        subtasks: [],
        notes: "",
        recurrence: action.payload.recurrence || null,
        createdAt: new Date().toISOString(),
        completedAt: null,
      };
      return { ...state, tasks: [task, ...state.tasks] };
    }

    case "EDIT_TASK": {
      const tasks = state.tasks.map((t) =>
        t.id === action.payload.id ? { ...t, ...action.payload.changes } : t
      );
      return { ...state, tasks };
    }

    case "DELETE_TASK": {
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.payload.id) };
    }

    case "TOGGLE_COMPLETE": {
      const next = structuredClone(state);
      const task = next.tasks.find((t) => t.id === action.payload.id);
      if (!task) return state;

      const wasCompleted = task.status === "completed";
      task.status = wasCompleted ? "todo" : "completed";
      task.completedAt = wasCompleted ? null : new Date().toISOString();

      if (!wasCompleted) {
        const amount = TASK_XP[task.priority] ?? TASK_XP.medium;
        addXp(next, amount, "Task completed", { taskId: task.id });
        next.streaks.dailyTask = markStreakDay(next.streaks.dailyTask, todayISO());

        // Auto-generate next recurrence if set
        if (task.recurrence && task.recurrence !== "none") {
          const nextDueDate = getNextRecurrenceDate(task.dueDate, task.recurrence);
          if (nextDueDate) {
            next.tasks.push({
              id: uuid(),
              title: task.title,
              description: task.description || "",
              priority: task.priority || "medium",
              status: "todo",
              dueDate: nextDueDate,
              category: task.category || "",
              subtasks: (task.subtasks || []).map((s) => ({ ...s, id: uuid(), done: false })),
              notes: task.notes || "",
              recurrence: task.recurrence,
              createdAt: new Date().toISOString(),
              completedAt: null,
            });
          }
        }

        // Bonus: all of today's due tasks now complete
        const dueToday = next.tasks.filter((t) => t.dueDate && t.dueDate.slice(0, 10) === todayISO());
        if (dueToday.length > 0 && dueToday.every((t) => t.status === "completed")) {
          addXp(next, BONUS_XP.allDailyTasksComplete, "All daily tasks complete");
        }
      }
      return next;
    }

    case "ADD_SUBTASK": {
      const tasks = state.tasks.map((t) => {
        if (t.id !== action.payload.taskId) return t;
        return {
          ...t,
          subtasks: [...t.subtasks, { id: uuid(), title: action.payload.title, done: false }],
        };
      });
      return { ...state, tasks };
    }

    case "TOGGLE_SUBTASK": {
      const tasks = state.tasks.map((t) => {
        if (t.id !== action.payload.taskId) return t;
        return {
          ...t,
          subtasks: t.subtasks.map((s) =>
            s.id === action.payload.subtaskId ? { ...s, done: !s.done } : s
          ),
        };
      });
      return { ...state, tasks };
    }

    case "IMPORT_STATE":
      return action.payload;

    // ---- Water ----
    case "ADD_WATER_ENTRY": {
      const next = structuredClone(state);
      const before = todaysTotal(next.water.log);
      next.water.log.push({
        id: uuid(),
        date: todayISO(),
        amountMl: action.payload.amountMl,
        time: new Date().toISOString(),
      });
      const after = todaysTotal(next.water.log);

      if (before < next.water.target && after >= next.water.target) {
        addXp(next, WATER_GOAL_XP, "Hit water goal");
        next.streaks.waterGoal = markStreakDay(next.streaks.waterGoal, todayISO());
      }
      return next;
    }

    case "DELETE_WATER_ENTRY": {
      return {
        ...state,
        water: { ...state.water, log: state.water.log.filter((e) => e.id !== action.payload.id) },
      };
    }

    case "SET_WATER_TARGET": {
      return { ...state, water: { ...state.water, target: action.payload.target } };
    }

    // ---- Workouts ----
    case "SAVE_PLAN": {
      const { plan } = action.payload;
      const exists = state.workouts.plans.some((p) => p.id === plan.id);
      const plans = exists
        ? state.workouts.plans.map((p) => (p.id === plan.id ? plan : p))
        : [...state.workouts.plans, plan];
      return { ...state, workouts: { ...state.workouts, plans } };
    }

    case "DELETE_PLAN": {
      return {
        ...state,
        workouts: { ...state.workouts, plans: state.workouts.plans.filter((p) => p.id !== action.payload.id) },
      };
    }

    case "START_WORKOUT_SESSION": {
      return {
        ...state,
        workouts: {
          ...state.workouts,
          activeSession: action.payload.session,
        },
      };
    }

    case "UPDATE_WORKOUT_SESSION": {
      return {
        ...state,
        workouts: {
          ...state.workouts,
          activeSession: action.payload.session,
        },
      };
    }

    case "CANCEL_WORKOUT_SESSION": {
      return {
        ...state,
        workouts: {
          ...state.workouts,
          activeSession: null,
        },
      };
    }

    case "FINISH_WORKOUT": {
      const next = structuredClone(state);
      const session = action.payload.session;
      next.workouts.history.unshift(session);
      next.workouts.activeSession = null;

      const amount = WORKOUT_COMPLETE_XP;
      addXp(next, amount, "Workout completed", { workoutId: session.id });
      next.streaks.workout = markStreakDay(next.streaks.workout, todayISO());
      return next;
    }

    case "DELETE_WORKOUT_HISTORY": {
      return {
        ...state,
        workouts: {
          ...state.workouts,
          history: state.workouts.history.filter((h) => h.id !== action.payload.id),
        },
      };
    }

    // ---- Finances ----
    case "ADD_TRANSACTION": {
      const next = structuredClone(state);
      const transaction = {
        id: uuid(),
        type: action.payload.type || "expense", // "expense" | "income"
        amount: Math.abs(Number(action.payload.amount) || 0),
        category: action.payload.category || "Other",
        date: action.payload.date || todayISO(),
        note: action.payload.note ? action.payload.note.trim() : "",
        paymentMethod: action.payload.paymentMethod || "Card",
        createdAt: new Date().toISOString(),
      };
      next.finances.transactions.unshift(transaction);

      addXp(next, FINANCE_LOG_XP, "Logged financial transaction", { txId: transaction.id });
      next.streaks.financeLogged = markStreakDay(next.streaks.financeLogged, todayISO());
      return next;
    }

    case "EDIT_TRANSACTION": {
      const transactions = state.finances.transactions.map((t) =>
        t.id === action.payload.id ? { ...t, ...action.payload.changes, amount: Math.abs(Number(action.payload.changes.amount ?? t.amount)) } : t
      );
      return {
        ...state,
        finances: {
          ...state.finances,
          transactions,
        },
      };
    }

    case "DELETE_TRANSACTION": {
      return {
        ...state,
        finances: {
          ...state.finances,
          transactions: state.finances.transactions.filter((t) => t.id !== action.payload.id),
        },
      };
    }

    case "SET_FINANCE_SETTINGS": {
      return {
        ...state,
        finances: {
          ...state.finances,
          ...(action.payload.currency ? { currency: action.payload.currency } : {}),
          ...(action.payload.monthlyBudget !== undefined ? { monthlyBudget: Number(action.payload.monthlyBudget) } : {}),
          ...(action.payload.categoryBudgets ? { categoryBudgets: action.payload.categoryBudgets } : {}),
        },
      };
    }

    case "SET_CATEGORY_BUDGET": {
      return {
        ...state,
        finances: {
          ...state.finances,
          categoryBudgets: {
            ...state.finances.categoryBudgets,
            [action.payload.category]: Number(action.payload.budget),
          },
        },
      };
    }

    // ---- Focus / Deep Work ----
    case "COMPLETE_FOCUS_SESSION": {
      const next = structuredClone(state);
      const session = {
        id: uuid(),
        durationMin: Number(action.payload.durationMin) || 0,
        taskId: action.payload.taskId || null,
        taskTitle: action.payload.taskTitle || "",
        mode: action.payload.mode || "focus",
        startedAt: action.payload.startedAt || new Date().toISOString(),
        finishedAt: new Date().toISOString(),
      };

      if (!next.focus) {
        next.focus = { targetMinutes: 60, history: [] };
      }
      next.focus.history = [session, ...(next.focus.history || [])];

      // Award Focus XP
      if (session.mode === "focus" && session.durationMin > 0) {
        const xp = FOCUS_SESSION_XP(session.durationMin);
        addXp(next, xp, `Completed ${session.durationMin}m focus session`, { focusId: session.id });
        next.streaks.focus = markStreakDay(next.streaks.focus, todayISO());
      }

      // Auto-complete associated task if requested
      if (action.payload.completeTask && session.taskId) {
        const task = next.tasks.find((t) => t.id === session.taskId);
        if (task && task.status !== "completed") {
          task.status = "completed";
          task.completedAt = new Date().toISOString();
          const taskXp = TASK_XP[task.priority] ?? TASK_XP.medium;
          addXp(next, taskXp, "Task completed via focus session", { taskId: task.id });
          next.streaks.dailyTask = markStreakDay(next.streaks.dailyTask, todayISO());
        }
      }

      return next;
    }

    case "SET_FOCUS_TARGET": {
      return {
        ...state,
        focus: {
          ...(state.focus || { history: [] }),
          targetMinutes: Math.max(10, Number(action.payload.targetMinutes) || 60),
        },
      };
    }

    case "DELETE_FOCUS_SESSION": {
      return {
        ...state,
        focus: {
          ...(state.focus || {}),
          history: (state.focus?.history || []).filter((s) => s.id !== action.payload.id),
        },
      };
    }

    // ---- Milestones & Goals ----
    case "ADD_GOAL": {
      const goal = {
        id: uuid(),
        title: action.payload.title,
        category: action.payload.category || "quests",
        targetDate: action.payload.targetDate || null,
        currentAmount: Number(action.payload.currentAmount) || 0,
        targetAmount: Number(action.payload.targetAmount) || 1,
        unit: action.payload.unit || "steps",
        linkedModule: action.payload.linkedModule || "none",
        notes: action.payload.notes || "",
        completed: false,
        createdAt: todayISO(),
      };
      return {
        ...state,
        goals: [...(state.goals || []), goal],
      };
    }

    case "UPDATE_GOAL_PROGRESS": {
      const next = structuredClone(state);
      const goal = (next.goals || []).find((g) => g.id === action.payload.id);
      if (!goal) return state;

      const wasCompleted = goal.completed;
      goal.currentAmount = Math.max(0, Number(action.payload.currentAmount) || 0);

      if (!wasCompleted && goal.currentAmount >= goal.targetAmount) {
        goal.completed = true;
        goal.completedAt = new Date().toISOString();
        addXp(next, GOAL_COMPLETE_XP, `Milestone Achieved: ${goal.title}`, { goalId: goal.id });
      } else if (goal.currentAmount < goal.targetAmount) {
        goal.completed = false;
        goal.completedAt = null;
      }
      return next;
    }

    case "EDIT_GOAL": {
      const goals = (state.goals || []).map((g) =>
        g.id === action.payload.id ? { ...g, ...action.payload.changes } : g
      );
      return { ...state, goals };
    }

    case "DELETE_GOAL": {
      return {
        ...state,
        goals: (state.goals || []).filter((g) => g.id !== action.payload.id),
      };
    }

    // ---- Settings & State Hydration ----
    case "EDIT_SETTINGS": {
      return {
        ...state,
        settings: {
          ...(state.settings || {}),
          ...action.payload,
        },
      };
    }

    case "HYDRATE":
    case "IMPORT_STATE": {
      return action.payload;
    }

    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, defaultState);
  const [isHydrated, setIsHydrated] = useState(false);
  const latestStateRef = useRef(state);
  const saveTimerRef = useRef(null);

  latestStateRef.current = state;

  // 1. Asynchronously load state from IndexedDB on mount
  useEffect(() => {
    let active = true;
    loadState().then((loaded) => {
      if (active) {
        dispatch({ type: "HYDRATE", payload: loaded });
        setIsHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // 2. Debounce persistence writes by 400ms to avoid hammering storage
  useEffect(() => {
    if (!isHydrated) return;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      saveState(state);
      saveTimerRef.current = null;
    }, 400);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [state, isHydrated]);

  // 3. Flush pending writes on page unload / app minimization
  useEffect(() => {
    const flush = () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
        saveState(latestStateRef.current);
      }
    };

    window.addEventListener("beforeunload", flush);
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        flush();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", handleVisibility);
      flush();
    };
  }, []);

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-[#F5EFE0] flex flex-col items-center justify-center p-6 text-center select-none font-hud">
        <div className="w-12 h-12 bg-bone border-4 border-ink shadow-retro-md flex items-center justify-center text-sunset text-xl animate-pulse mb-3">
          ⚔️
        </div>
        <h2 className="font-pixel text-lg text-ink font-bold tracking-wider uppercase">
          AWAKENING REALM...
        </h2>
        <p className="text-xs text-ink-muted mt-1 uppercase">
          Restoring Citadel Archives
        </p>
      </div>
    );
  }

  return (
    <AppStateContext.Provider value={state}>
      <AppDispatchContext.Provider value={dispatch}>{children}</AppDispatchContext.Provider>
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used within AppProvider");
  return ctx;
}

export function useAppDispatch() {
  const ctx = useContext(AppDispatchContext);
  if (!ctx) throw new Error("useAppDispatch must be used within AppProvider");
  return ctx;
}

export function useLevel() {
  const state = useAppState();
  return levelFromTotalXp(state.xp.total);
}
