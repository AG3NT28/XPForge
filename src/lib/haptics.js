// Mobile PWA Haptic Vibration Feedback Utility

let globalHapticsEnabled = true;

export function setHapticsEnabled(enabled) {
  globalHapticsEnabled = Boolean(enabled);
}

export function isHapticsSupported() {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

function triggerVibration(pattern) {
  if (!globalHapticsEnabled) return;
  if (!isHapticsSupported()) return;
  try {
    navigator.vibrate(pattern);
  } catch (err) {
    console.debug('Haptic vibration suppressed:', err);
  }
}

/** Light 15ms tap for button clicks and toggles */
export function vibrateLight() {
  triggerVibration(15);
}

/** Medium 35ms crisp tap for ticking sets, adding water, checking subtasks */
export function vibrateMedium() {
  triggerVibration(35);
}

/** Celebratory rhythmic pattern for completing quests, workouts, focus rituals, and level-ups */
export function vibrateSuccess() {
  triggerVibration([40, 60, 80, 60, 120]);
}

/** Alert pattern for warnings, resets, and deletions */
export function vibrateWarning() {
  triggerVibration([80, 50, 80]);
}
