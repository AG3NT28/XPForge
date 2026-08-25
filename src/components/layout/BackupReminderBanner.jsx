import { useState } from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, Download, X, Settings } from "lucide-react";
import { useAppState, useAppDispatch } from "../../context/AppContext";
import {
  exportStateAsJSON,
  BACKUP_REMINDER_DAYS,
  BACKUP_REMINDER_SNOOZE_DAYS,
} from "../../lib/storage";
import { isSupabaseConfigured, getCurrentUser } from "../../lib/supabase";

export default function BackupReminderBanner() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const [dismissed, setDismissed] = useState(false);

  const lastBackupAt = state.settings?.lastBackupAt;
  const dismissedAt = state.settings?.dismissedBackupReminderAt;
  const syncedUserId = state.settings?.syncedUserId;

  // Don't show if cloud sync is actively linked
  if (syncedUserId) return null;
  if (dismissed) return null;

  const now = new Date().getTime();

  // Check snooze suppression (3 days)
  if (dismissedAt) {
    const snoozeMs = BACKUP_REMINDER_SNOOZE_DAYS * 24 * 60 * 60 * 1000;
    if (now - new Date(dismissedAt).getTime() < snoozeMs) {
      return null;
    }
  }

  // Check 14-day threshold
  const thresholdMs = BACKUP_REMINDER_DAYS * 24 * 60 * 60 * 1000;
  const daysSinceBackup = lastBackupAt
    ? (now - new Date(lastBackupAt).getTime()) / (24 * 60 * 60 * 1000)
    : 999;

  if (daysSinceBackup < BACKUP_REMINDER_DAYS) {
    return null;
  }

  const handleDismiss = () => {
    dispatch({
      type: "EDIT_SETTINGS",
      payload: { dismissedBackupReminderAt: new Date().toISOString() },
    });
    setDismissed(true);
  };

  const handleQuickBackup = () => {
    exportStateAsJSON(state, (timestamp) => {
      dispatch({
        type: "EDIT_SETTINGS",
        payload: { lastBackupAt: timestamp },
      });
    });
  };

  return (
    <div className="ow-quest-card--flat p-3 bg-bone border-2 border-ink shadow-retro-sm mb-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 bg-sunset/15 border border-ink text-sunset flex items-center justify-center shrink-0 mt-0.5">
            <ShieldAlert size={16} />
          </div>
          <div className="min-w-0">
            <div className="font-hud text-xs font-bold text-sunset uppercase tracking-wide">
              DATA RESILIENCE REMINDER
            </div>
            <p className="font-body text-xs text-ink-soft mt-0.5">
              {lastBackupAt
                ? `Your last backup was ${Math.round(daysSinceBackup)} days ago.`
                : "Your realm chronicle has never been backed up."}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={handleQuickBackup}
                className="px-2.5 py-1 bg-ink text-bone font-hud text-xs font-bold uppercase border border-ink shadow-retro-sm flex items-center gap-1 hover:bg-ink-soft"
              >
                <Download size={11} />
                <span>BACKUP NOW</span>
              </button>
              <Link
                to="/settings"
                className="px-2 py-1 bg-parchment-light border border-ink font-hud text-xs text-ink uppercase hover:bg-parchment-dark"
              >
                CLOUD SYNC →
              </Link>
            </div>
          </div>
        </div>

        <button
          onClick={handleDismiss}
          className="p-1 text-ink-muted hover:text-ink shrink-0"
          aria-label="Dismiss backup reminder"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
