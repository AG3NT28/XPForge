import { get, set } from "idb-keyval";

export const STORAGE_KEY = "lifeos:data";
export const CURRENT_SCHEMA_VERSION = 2;
export const BACKUP_REMINDER_DAYS = 14;
export const BACKUP_REMINDER_SNOOZE_DAYS = 3;

/**
 * Default clean initial state for XPForge / Life OS
 */
export function defaultState() {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    tasks: [],
    water: {
      target: 3000, // ml
      log: [], // { id, date: 'yyyy-MM-dd', amountMl, time: ISOString }
    },
    workouts: {
      plans: [], // { id, name, exercises: [...] }
      history: [], // { id, planId, planName, startedAt, finishedAt, durationSec, exercises: [...] }
      activeSession: null, // { id, planId, planName, startedAt, exercises: [...] }
    },
    finances: {
      currency: "₹",
      monthlyBudget: 25000,
      categoryBudgets: {
        "Food & Dining": 5000,
        "Groceries": 5000,
        "Housing & Rent": 10000,
        "Transport": 2000,
        "Utilities & Bills": 2000,
        "Entertainment": 1500,
        "Shopping": 1500,
        "Health & Fitness": 1000,
        "Education": 1000,
        "Personal & Other": 1000,
      },
      transactions: [], // { id, type: 'expense'|'income', amount: number, category: string, date: 'yyyy-MM-dd', note: string, paymentMethod: string, createdAt: string }
    },
    focus: {
      targetMinutes: 60, // daily target in minutes
      history: [], // { id, durationMin, taskId, taskTitle, startedAt, finishedAt, mode }
    },
    goals: [
      {
        id: "goal-1",
        title: "Forge Citadel Emergency Vault (₹50,000)",
        category: "wealth",
        targetDate: "2026-12-31",
        currentAmount: 25000,
        targetAmount: 50000,
        unit: "₹",
        linkedModule: "finances",
        notes: "Build a safe 2-month cash reserve for unexpected guild expenses.",
        completed: false,
        createdAt: "2026-08-01",
      },
      {
        id: "goal-2",
        title: "Complete 50 Combat Training Sessions",
        category: "health",
        targetDate: "2026-10-31",
        currentAmount: 14,
        targetAmount: 50,
        unit: "sessions",
        linkedModule: "workouts",
        notes: "Consistent strength and endurance building in the training grounds.",
        completed: false,
        createdAt: "2026-08-01",
      },
    ],
    xp: {
      total: 0,
      history: [], // { id, amount, reason, taskId?, date (ISO) }
    },
    streaks: {
      dailyTask: { current: 0, best: 0, lastActiveDate: null },
      waterGoal: { current: 0, best: 0, lastActiveDate: null },
      workout: { current: 0, best: 0, lastActiveDate: null },
      financeLogged: { current: 0, best: 0, lastActiveDate: null },
      focus: { current: 0, best: 0, lastActiveDate: null },
    },
    settings: {
      displayName: "",
      theme: "dark",
      lastBackupAt: null,
      dismissedBackupReminderAt: null,
      lastSyncedAt: null,
      syncedUserId: null,
    },
  };
}

/**
 * Numbered Migration Chain
 * Each migration takes state at version N and transforms it to N+1
 */
export const migrations = {
  // Step 1 -> 2: Standardizes settings metadata & ensures schemaVersion
  1: (state) => {
    const defaults = defaultState();
    const next = { ...state };
    next.schemaVersion = 2;
    next.water = { ...defaults.water, ...(next.water || {}) };
    next.workouts = { ...defaults.workouts, ...(next.workouts || {}) };
    next.finances = {
      ...defaults.finances,
      ...(next.finances || {}),
      currency: "₹",
      categoryBudgets: {
        ...defaults.finances.categoryBudgets,
        ...((next.finances && next.finances.categoryBudgets) || {}),
      },
    };
    next.focus = { ...defaults.focus, ...(next.focus || {}) };
    next.goals = Array.isArray(next.goals) ? next.goals : defaults.goals;
    next.xp = { ...defaults.xp, ...(next.xp || {}) };
    next.streaks = { ...defaults.streaks, ...(next.streaks || {}) };
    next.settings = { ...defaults.settings, ...(next.settings || {}) };
    return next;
  },
};

/**
 * Executes the sequential migration chain on arbitrary state
 */
export function migrate(state) {
  if (!state || typeof state !== "object") return defaultState();
  const defaults = defaultState();
  let current = { ...state };

  let version = Number(current.schemaVersion) || 1;

  while (version < CURRENT_SCHEMA_VERSION) {
    if (typeof migrations[version] === "function") {
      current = migrations[version](current);
      version = current.schemaVersion || version + 1;
    } else {
      version++;
    }
  }

  current.schemaVersion = CURRENT_SCHEMA_VERSION;

  // Final structural safety check & defaults deep merge
  return {
    ...defaults,
    ...current,
    water: { ...defaults.water, ...(current.water || {}) },
    workouts: { ...defaults.workouts, ...(current.workouts || {}) },
    finances: {
      ...defaults.finances,
      ...(current.finances || {}),
      currency: "₹",
      categoryBudgets: {
        ...defaults.finances.categoryBudgets,
        ...((current.finances && current.finances.categoryBudgets) || {}),
      },
    },
    focus: { ...defaults.focus, ...(current.focus || {}) },
    goals: Array.isArray(current.goals) ? current.goals : defaults.goals,
    tasks: Array.isArray(current.tasks) ? current.tasks : defaults.tasks,
    xp: { ...defaults.xp, ...(current.xp || {}) },
    streaks: { ...defaults.streaks, ...(current.streaks || {}) },
    settings: { ...defaults.settings, ...(current.settings || {}) },
  };
}

/**
 * Validates arbitrary state object against schema constraints
 */
export function validateState(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { valid: false, error: "Root data must be a valid JSON object." };
  }

  const v = Number(data.schemaVersion) || 1;
  if (v > CURRENT_SCHEMA_VERSION) {
    return {
      valid: false,
      error: `Backup was created with a newer app version (v${v}). Please update XPForge before importing.`,
    };
  }

  if (data.tasks !== undefined && !Array.isArray(data.tasks)) {
    return { valid: false, error: "The 'tasks' field must be an array." };
  }
  if (data.water !== undefined && (typeof data.water !== "object" || Array.isArray(data.water))) {
    return { valid: false, error: "The 'water' field must be an object." };
  }
  if (data.workouts !== undefined && (typeof data.workouts !== "object" || Array.isArray(data.workouts))) {
    return { valid: false, error: "The 'workouts' field must be an object." };
  }
  if (data.finances !== undefined && (typeof data.finances !== "object" || Array.isArray(data.finances))) {
    return { valid: false, error: "The 'finances' field must be an object." };
  }
  if (data.focus !== undefined && (typeof data.focus !== "object" || Array.isArray(data.focus))) {
    return { valid: false, error: "The 'focus' field must be an object." };
  }
  if (data.goals !== undefined && !Array.isArray(data.goals)) {
    return { valid: false, error: "The 'goals' field must be an array." };
  }
  if (data.xp !== undefined && (typeof data.xp !== "object" || Array.isArray(data.xp))) {
    return { valid: false, error: "The 'xp' field must be an object." };
  }
  if (data.streaks !== undefined && (typeof data.streaks !== "object" || Array.isArray(data.streaks))) {
    return { valid: false, error: "The 'streaks' field must be an object." };
  }

  try {
    const migrated = migrate(data);
    return { valid: true, data: migrated };
  } catch (err) {
    return { valid: false, error: `Migration error: ${err.message}` };
  }
}

/**
 * Validates a raw JSON string from file import
 */
export function validateImportedJSON(jsonString) {
  try {
    const parsed = JSON.parse(jsonString);
    return validateState(parsed);
  } catch (err) {
    return { valid: false, error: `Malformed JSON structure: ${err.message}` };
  }
}

/**
 * Loads state asynchronously from IndexedDB with automatic one-time localStorage migration fallback
 */
export async function loadState() {
  try {
    // 1. Check IndexedDB
    let data = await get(STORAGE_KEY);
    if (!data) {
      data = await get("xpforge:data");
    }

    // 2. One-time fallback migration from localStorage if IndexedDB is empty
    if (!data && typeof window !== "undefined" && window.localStorage) {
      const localRaw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("xpforge:data");
      if (localRaw) {
        try {
          const parsed = JSON.parse(localRaw);
          const validation = validateState(parsed);
          if (validation.valid) {
            data = validation.data;
            await set(STORAGE_KEY, data);
            console.log("XPForge: Successfully migrated legacy localStorage to IndexedDB.");
          }
        } catch (migErr) {
          console.warn("XPForge: Failed to parse legacy localStorage during migration.", migErr);
        }
      }
    }

    if (!data) {
      return defaultState();
    }

    const validation = validateState(data);
    if (validation.valid) {
      return validation.data;
    } else {
      console.warn("XPForge: Corrupt or invalid state in storage, falling back to defaults.", validation.error);
      return defaultState();
    }
  } catch (err) {
    console.error("XPForge: Error accessing IndexedDB.", err);
    return defaultState();
  }
}

/**
 * Persists state asynchronously to IndexedDB
 */
export async function saveState(state) {
  try {
    await set(STORAGE_KEY, state);
    return true;
  } catch (err) {
    console.error("XPForge: Failed to save state to IndexedDB.", err);
    return false;
  }
}

/**
 * Triggers JSON export download and returns the export timestamp
 */
export function exportStateAsJSON(state, onExported) {
  const timestamp = new Date().toISOString();
  const exportPayload = {
    ...state,
    settings: {
      ...(state.settings || {}),
      lastBackupAt: timestamp,
    },
  };

  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `xpforge-backup-${timestamp.slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);

  if (typeof onExported === "function") {
    onExported(timestamp);
  }
  return timestamp;
}
