/**
 * Web Push & Browser Notifications System for XPForge
 */

export function isNotificationSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getNotificationPermission() {
  if (!isNotificationSupported()) return "unsupported";
  return Notification.permission; // "default" | "granted" | "denied"
}

export async function requestNotificationPermission() {
  if (!isNotificationSupported()) return "unsupported";
  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch (err) {
    console.error("Error requesting notification permission:", err);
    return "denied";
  }
}

export async function sendLocalNotification(title, options = {}) {
  if (!isNotificationSupported()) return false;
  if (Notification.permission === "default") {
    await requestNotificationPermission();
  }
  if (Notification.permission !== "granted") return false;

  const finalOptions = {
    icon: "/images/Logo.png",
    badge: "/images/Logo.png",
    ...options,
  };

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        return await reg.showNotification(title, finalOptions);
      }
    }
  } catch {
    // Fallback
  }

  try {
    const notif = new Notification(title, finalOptions);
    return notif;
  } catch (err) {
    console.error("Failed to send notification:", err);
    return false;
  }
}

/**
 * Show persistent live countdown / active status in phone notification panel
 */
export async function showFocusModeNotification({ durationMin, taskTitle, mode, secondsRemaining }) {
  if (!isNotificationSupported()) return false;
  if (Notification.permission === "default") {
    await requestNotificationPermission();
  }
  if (Notification.permission !== "granted") return false;

  const title = mode === "focus" ? "🔥 Focus Sanctuary Active" : "☕ Break Sanctuary Active";
  const m = Math.floor(secondsRemaining / 60);
  const s = secondsRemaining % 60;
  const timeStr = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  const body = taskTitle
    ? `Task: "${taskTitle}" • ${timeStr} left (${durationMin}m session)`
    : `${timeStr} remaining in your ${durationMin}m concentration ritual.`;

  const options = {
    body,
    icon: "/images/Logo.png",
    badge: "/images/Logo.png",
    tag: "focus-mode-active",
    renotify: false,
    silent: true,
    requireInteraction: true,
    data: { url: "/focus" },
  };

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        return await reg.showNotification(title, options);
      }
    }
  } catch {
    // Fallback
  }

  try {
    return new Notification(title, options);
  } catch (err) {
    console.error("Failed to show focus notification:", err);
    return false;
  }
}

/**
 * Dismiss active focus mode notification from notification shade
 */
export async function clearFocusModeNotification() {
  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.getNotifications) {
        const notifs = await reg.getNotifications({ tag: "focus-mode-active" });
        notifs.forEach((n) => n.close());
      }
    }
  } catch (e) {
    console.error("Failed to clear focus notification:", e);
  }
}

/**
 * Check and trigger ambient reminders based on user state
 */
export function checkAmbientReminders(state) {
  if (!isNotificationSupported() || Notification.permission !== "granted") return;

  const now = new Date();
  const currentHour = now.getHours();

  // Water check in the afternoon (14:00 - 18:00)
  if (currentHour >= 14 && currentHour <= 18) {
    const waterTarget = state.water?.target || 3000;
    const todayLogs = (state.water?.log || []).filter(
      (w) => w.date && w.date.slice(0, 10) === now.toISOString().slice(0, 10)
    );
    const todayWater = todayLogs.reduce((sum, w) => sum + (Number(w.amountMl) || 0), 0);
    if (todayWater < waterTarget * 0.5) {
      sendLocalNotification("💧 The Well Awaits", {
        body: `You've quaffed ${todayWater}ml / ${waterTarget}ml today. Drink a fresh draught!`,
        tag: "water-reminder",
      });
    }
  }

  // Evening streak at risk warning (after 19:00)
  if (currentHour >= 19) {
    const todayStr = now.toISOString().slice(0, 10);
    const dailyTaskDone = state.streaks?.dailyTask?.lastActiveDate === todayStr;
    const waterDone = state.streaks?.waterGoal?.lastActiveDate === todayStr;

    if (!dailyTaskDone || !waterDone) {
      sendLocalNotification("⚔️ Realm Streaks at Risk!", {
        body: "Your daily bounties or hydration goals are awaiting fulfillment before the sunrise.",
        tag: "streak-warning",
      });
    }
  }
}
