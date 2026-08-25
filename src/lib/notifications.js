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

export function sendLocalNotification(title, options = {}) {
  if (!isNotificationSupported() || Notification.permission !== "granted") {
    return false;
  }

  try {
    const notif = new Notification(title, {
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      ...options,
    });
    return notif;
  } catch (err) {
    console.error("Failed to send notification:", err);
    return false;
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
