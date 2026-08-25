import { createClient } from "@supabase/supabase-js";
import { validateState } from "./storage";

const rawUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.SUPABASE_URL ||
  import.meta.env.VITE_SUPABASE_PROJECT_ID ||
  import.meta.env.SUPABASE_PROJECT_ID ||
  "";

const rawKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_KEY ||
  import.meta.env.SUPABASE_KEY ||
  "";

function formatSupabaseUrl(url) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (trimmed.includes(".supabase.co")) {
    return `https://${trimmed}`;
  }
  return `https://${trimmed}.supabase.co`;
}

const supabaseUrl = formatSupabaseUrl(rawUrl);
const supabaseAnonKey = rawKey.trim();

export function isSupabaseConfigured() {
  return (
    Boolean(supabaseUrl) &&
    Boolean(supabaseAnonKey) &&
    supabaseUrl !== "https://your-project-id.supabase.co" &&
    supabaseAnonKey !== "your-anon-key-here" &&
    supabaseAnonKey.length > 10
  );
}

let supabaseInstance = null;

export function getSupabaseClient() {
  if (!isSupabaseConfigured()) return null;
  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return supabaseInstance;
}

/**
 * Auth Helpers
 */
export async function sendEmailOTP(email) {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Cloud sync is not configured" };

  const { data, error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      shouldCreateUser: true,
    },
  });
  return { data, error };
}

export async function verifyEmailOTP(email, token) {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Cloud sync is not configured" };

  const { data, error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: "email",
  });
  return { data, error };
}

export async function signOutCloud() {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function getCurrentUser() {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export function onAuthStateChange(callback) {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session?.user || null);
  });
  return () => subscription.unsubscribe();
}

/**
 * Remote Data Sync Helpers
 */
export async function fetchRemoteState(userId) {
  const supabase = getSupabaseClient();
  if (!supabase || !userId) return null;

  try {
    const { data, error } = await supabase
      .from("life_os_state")
      .select("data, schema_version, updated_at")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      console.warn("XPForge: Error fetching cloud state", error);
      return null;
    }

    if (!data) return null;

    const validation = validateState(data.data);
    return {
      state: validation.valid ? validation.data : null,
      schemaVersion: data.schema_version,
      updatedAt: data.updated_at,
    };
  } catch (err) {
    console.error("XPForge: Exception fetching cloud state", err);
    return null;
  }
}

export async function pushRemoteState(userId, state) {
  const supabase = getSupabaseClient();
  if (!supabase || !userId || !state) return false;

  try {
    const now = new Date().toISOString();
    const payload = {
      user_id: userId,
      data: state,
      schema_version: state.schemaVersion || 2,
      updated_at: now,
    };

    const { error } = await supabase
      .from("life_os_state")
      .upsert(payload, { onConflict: "user_id" });

    if (error) {
      console.error("XPForge: Failed to push state to Supabase", error);
      return false;
    }
    return now;
  } catch (err) {
    console.error("XPForge: Exception pushing state to Supabase", err);
    return false;
  }
}

export function subscribeToRemoteState(userId, onRemoteUpdate) {
  const supabase = getSupabaseClient();
  if (!supabase || !userId) return () => {};

  const channel = supabase
    .channel(`public:life_os_state:${userId}`)
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "life_os_state",
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        if (payload.new?.data) {
          const validation = validateState(payload.new.data);
          if (validation.valid) {
            onRemoteUpdate({
              state: validation.data,
              updatedAt: payload.new.updated_at,
            });
          }
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Edge Function / Client Account Deletion
 */
export async function deleteUserAccount() {
  const supabase = getSupabaseClient();
  if (!supabase) return { success: false, error: "Supabase not configured" };

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return { success: false, error: "No active session" };

    // Try invoking Edge Function if deployed
    const { error: fnError } = await supabase.functions.invoke("delete-account", {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (fnError) {
      console.warn("XPForge: Edge function delete-account fallback to direct delete", fnError);
      // Fallback: delete state row directly
      await supabase.from("life_os_state").delete().eq("user_id", session.user.id);
    }

    await supabase.auth.signOut();
    return { success: true };
  } catch (err) {
    console.error("XPForge: Exception deleting account", err);
    return { success: false, error: err.message };
  }
}

/**
 * State Summary for Conflict Resolution & Comparisons
 */
export function summarizeState(state) {
  if (!state) return null;
  return {
    tasksCount: (state.tasks || []).length,
    xpTotal: state.xp?.total || 0,
    goalsCount: (state.goals || []).length,
    transactionsCount: (state.finances?.transactions || []).length,
    waterTotalMl: (state.water?.log || []).reduce((acc, l) => acc + (Number(l.amountMl) || 0), 0),
  };
}
