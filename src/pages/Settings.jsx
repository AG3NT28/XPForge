import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield,
  Bell,
  Cloud,
  RefreshCw,
  LogOut,
  Download,
  AlertTriangle,
  RotateCcw,
  Volume2,
  Smartphone,
  Sparkles,
} from "lucide-react";
import TopBar from "../components/layout/TopBar";
import Modal from "../components/ui/Modal";
import PixelButton from "../components/pixel/PixelButton";
import { useAppState, useAppDispatch } from "../context/AppContext";
import { playBlip, playVictoryChime } from "../lib/audio";
import { vibrateSuccess } from "../lib/haptics";
import {
  getNotificationPermission,
  requestNotificationPermission,
} from "../lib/notifications";
import {
  isSupabaseConfigured,
  sendEmailOTP,
  verifyEmailOTP,
  signOutCloud,
  getCurrentUser,
  fetchRemoteState,
  pushRemoteState,
  subscribeToRemoteState,
  deleteUserAccount,
  summarizeState,
} from "../lib/supabase";
import {
  exportStateAsJSON,
} from "../lib/storage";

export default function Settings() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  // Profile
  const [displayName, setDisplayName] = useState(state.settings?.displayName || "");
  const [profileSaved, setProfileSaved] = useState(false);

  // Notifications
  const [notifPerm, setNotifPerm] = useState(getNotificationPermission());

  // Cloud & Auth
  const isCloudEnabled = isSupabaseConfigured();
  const [currentUser, setCurrentUser] = useState(null);
  const [emailInput, setEmailInput] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [syncLoading, setSyncLoading] = useState(false);

  // Modals
  const [conflictModal, setConflictModal] = useState(null); // { localSummary, remoteSummary, remoteState, remoteUpdatedAt }
  const [sharedDeviceModal, setSharedDeviceModal] = useState(null);
  const [deleteAccountModal, setDeleteAccountModal] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmInput, setResetConfirmInput] = useState("");

  const performCloudPush = useCallback(async (userId = currentUser?.id) => {
    if (!userId) return;
    setSyncLoading(true);
    const timestamp = await pushRemoteState(userId, state);
    setSyncLoading(false);
    if (timestamp) {
      dispatch({
        type: "EDIT_SETTINGS",
        payload: {
          lastSyncedAt: timestamp,
          lastBackupAt: timestamp,
          syncedUserId: userId,
        },
      });
    }
  }, [currentUser?.id, dispatch, state]);

  useEffect(() => {
    if (isCloudEnabled) {
      getCurrentUser().then(setCurrentUser);
    }
  }, [isCloudEnabled]);

  // Realtime multi-device subscription
  useEffect(() => {
    if (!currentUser) return;
    const unsubscribe = subscribeToRemoteState(currentUser.id, ({ state: remoteState, updatedAt }) => {
      const localLastSync = state.settings?.lastSyncedAt;
      if (!localLastSync || new Date(updatedAt) > new Date(localLastSync)) {
        setConflictModal({
          localSummary: summarizeState(state),
          remoteSummary: summarizeState(remoteState),
          remoteState,
          remoteUpdatedAt: updatedAt,
          userId: currentUser.id,
        });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [currentUser, state]);

  // Online auto-push trigger
  useEffect(() => {
    const handleOnline = () => {
      if (currentUser) {
        performCloudPush(currentUser.id);
      }
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [currentUser, performCloudPush]);

  // Profile Save
  const handleSaveProfile = (e) => {
    e.preventDefault();
    dispatch({
      type: "EDIT_SETTINGS",
      payload: { displayName: displayName.trim() },
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  // Export / Backup Helper
  const handleExport = () => {
    exportStateAsJSON(state, (timestamp) => {
      dispatch({
        type: "EDIT_SETTINGS",
        payload: { lastBackupAt: timestamp },
      });
    });
  };

  // Factory Reset / Purge Realm Helper
  const handleResetRealm = () => {
    dispatch({ type: "RESET_STATE" });
    setResetModalOpen(false);
    setResetConfirmInput("");
    navigate("/");
  };

  // Notification Request
  const handleRequestNotif = async () => {
    const res = await requestNotificationPermission();
    setNotifPerm(res);
  };

  // Supabase Auth Flows
  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setAuthLoading(true);
    setAuthError("");

    const { error } = await sendEmailOTP(emailInput);
    setAuthLoading(false);
    if (error) {
      setAuthError(error.message || "Failed to transmit OTP");
    } else {
      setOtpSent(true);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (!otpToken.trim()) return;
    setAuthLoading(true);
    setAuthError("");

    const { data, error } = await verifyEmailOTP(emailInput, otpToken);
    setAuthLoading(false);
    if (error || !data.user) {
      setAuthError(error?.message || "Invalid or expired passcode");
    } else {
      const user = data.user;
      setCurrentUser(user);
      setOtpSent(false);
      setOtpToken("");
      handlePostLoginSync(user);
    }
  };

  const handleSignOut = async () => {
    await signOutCloud();
    setCurrentUser(null);
    dispatch({
      type: "EDIT_SETTINGS",
      payload: { syncedUserId: null },
    });
  };

  // Post Login Sync & Conflict Resolution
  const handlePostLoginSync = async (user) => {
    setSyncLoading(true);
    const remote = await fetchRemoteState(user.id);
    const localUserId = state.settings?.syncedUserId;

    // Check shared-device foreign account protection
    if (localUserId && localUserId !== user.id && state.xp?.total > 0) {
      setSharedDeviceModal({ user, remote });
      setSyncLoading(false);
      return;
    }

    if (!remote || !remote.state) {
      // No remote copy -> push local
      await performCloudPush(user.id);
    } else {
      // Remote exists
      const localLastSync = state.settings?.lastSyncedAt;
      const remoteUpdatedAt = remote.updatedAt;

      // If local is fresh or was synced already
      if (!localLastSync) {
        if (state.tasks.length === 0 && state.xp.total === 0) {
          // Fresh install: pull remote
          dispatch({ type: "IMPORT_STATE", payload: remote.state });
          dispatch({
            type: "EDIT_SETTINGS",
            payload: { lastSyncedAt: remoteUpdatedAt, syncedUserId: user.id },
          });
        } else {
          // Divergence conflict
          setConflictModal({
            localSummary: summarizeState(state),
            remoteSummary: summarizeState(remote.state),
            remoteState: remote.state,
            remoteUpdatedAt,
            userId: user.id,
          });
        }
      } else if (new Date(remoteUpdatedAt) > new Date(localLastSync)) {
        // Remote is newer than last sync -> prompt or sync
        setConflictModal({
          localSummary: summarizeState(state),
          remoteSummary: summarizeState(remote.state),
          remoteState: remote.state,
          remoteUpdatedAt,
          userId: user.id,
        });
      } else {
        // Local has latest, push to cloud
        await performCloudPush(user.id);
      }
    }
    setSyncLoading(false);
  };

  const resolveConflict = async (choice) => {
    if (!conflictModal) return;
    const { userId, remoteState, remoteUpdatedAt } = conflictModal;

    if (choice === "keep_local") {
      await performCloudPush(userId);
    } else {
      dispatch({ type: "IMPORT_STATE", payload: remoteState });
      dispatch({
        type: "EDIT_SETTINGS",
        payload: {
          lastSyncedAt: remoteUpdatedAt,
          syncedUserId: userId,
        },
      });
    }
    setConflictModal(null);
  };

  // Shared Device Foreign Account Resolution (Part 5)
  const resolveSharedDevice = async (proceed) => {
    if (!sharedDeviceModal) return;
    const { user, remote } = sharedDeviceModal;
    setSharedDeviceModal(null);

    if (proceed) {
      if (remote?.state) {
        dispatch({ type: "IMPORT_STATE", payload: remote.state });
        dispatch({
          type: "EDIT_SETTINGS",
          payload: { lastSyncedAt: remote.updatedAt, syncedUserId: user.id },
        });
      } else {
        await performCloudPush(user.id);
      }
    } else {
      await signOutCloud();
      setCurrentUser(null);
    }
  };

  // Account Deletion
  const handleDeleteAccount = async () => {
    if (deleteConfirmInput.trim().toUpperCase() !== "DELETE") return;
    setDeleteLoading(true);
    const res = await deleteUserAccount();
    setDeleteLoading(false);

    if (res.success) {
      dispatch({
        type: "EDIT_SETTINGS",
        payload: { syncedUserId: null, lastSyncedAt: null },
      });
      setCurrentUser(null);
      setDeleteAccountModal(false);
      navigate("/");
    } else {
      alert(`Account deletion failed: ${res.error}`);
    }
  };

  const lastSyncStr = state.settings?.lastSyncedAt
    ? new Date(state.settings.lastSyncedAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "NEVER";

  return (
    <div className="pb-44 min-h-screen bg-[#F5EFE0]">
      <TopBar
        title="Realm Preferences"
        subtitle="Identity, Courier & Cloud Sync"
      />

      <div className="max-w-md mx-auto px-5 space-y-4 mt-4">
        {/* Section 1: Guildmaster Identity */}
        <div className="ow-quest-card--flat p-4 bg-bone space-y-3">
          <div className="flex items-center gap-2 border-b border-border-tan pb-2">
            <Shield size={16} className="text-sky-cobalt" />
            <span className="font-hud text-sm font-bold text-ink uppercase tracking-wider">
              GUILDMASTER IDENTITY
            </span>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-2">
            <label className="font-hud text-xs text-ink-muted uppercase block">
              ADVENTURER TITLE / DISPLAY NAME
            </label>
            <div className="flex gap-2">
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Knight Commander"
                className="flex-1 bg-parchment-light border border-ink px-3 py-1.5 text-xs text-ink outline-none font-body shadow-retro-sm"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-ink text-bone font-hud text-xs uppercase font-bold border border-ink shadow-retro-sm"
              >
                SAVE
              </button>
            </div>
            {profileSaved && (
              <p className="font-hud text-xs text-pine-moss uppercase font-bold">
                ✓ Identity inscribed into chronicles!
              </p>
            )}
          </form>
        </div>

        {/* Section 2: Notifications */}
        <div className="ow-quest-card--flat p-4 bg-bone space-y-2">
          <div className="flex items-center justify-between border-b border-border-tan pb-1.5">
            <span className="font-hud text-sm font-bold text-ink uppercase tracking-wider flex items-center gap-2">
              <Bell size={16} className="text-sunset" />
              <span>REALM ALERTS & COURIER</span>
            </span>
            <span
              className={`px-1.5 py-0.2 border text-[10px] uppercase font-bold ${
                notifPerm === "granted"
                  ? "bg-pine-moss/20 text-pine-moss border-pine-moss"
                  : "bg-parchment-dark text-ink-muted border-ink"
              }`}
            >
              {notifPerm}
            </span>
          </div>

          <p className="font-body text-xs text-ink-soft">
            Receive hydration nudges, bounty deadline notices, and streak preservation warnings.
          </p>

          {notifPerm !== "granted" ? (
            <PixelButton
              onClick={handleRequestNotif}
              variant="sunset"
              hudChar="🔔"
              label="ENABLE DEVICE NOTIFICATIONS"
              className="w-full"
            />
          ) : (
            <div className="py-1.5 px-3 bg-pine-moss/10 border border-pine-moss text-center font-hud text-xs text-pine-moss uppercase font-bold">
              ✓ REALM COURIER TRANSMISSIONS ACTIVE
            </div>
          )}
        </div>

        {/* Section: Audio & Tactile Vibration Feedback */}
        <div className="ow-quest-card--flat p-4 bg-bone space-y-3">
          <div className="flex items-center justify-between border-b border-border-tan pb-1.5">
            <span className="font-hud text-sm font-bold text-ink uppercase tracking-wider flex items-center gap-2">
              <Volume2 size={16} className="text-gold-sand" />
              <span>AUDIO & TACTILE FEEDBACK</span>
            </span>
            <span className="px-1.5 py-0.2 border text-[10px] uppercase font-bold bg-gold-sand/20 text-ink border-ink">
              IMMERSION
            </span>
          </div>

          <div className="space-y-3 font-body text-xs text-ink">
            {/* Sound FX Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <div className="font-hud text-xs font-bold uppercase">SOUND FX & FANFARES</div>
                <div className="text-ink-muted text-[11px]">Chimes on quest completions, focus milestones & level ups</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.settings?.soundEnabled ?? true}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    dispatch({
                      type: "EDIT_SETTINGS",
                      payload: { soundEnabled: enabled },
                    });
                    if (enabled) playBlip();
                  }}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-parchment-dark peer-focus:outline-none border-2 border-ink peer peer-checked:after:translate-x-full peer-checked:after:border-ink after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-bone after:border-2 after:border-ink after:h-4 after:w-4 after:transition-all peer-checked:bg-pine-moss"></div>
              </label>
            </div>

            {/* Volume Slider */}
            {(state.settings?.soundEnabled ?? true) && (
              <div className="p-2.5 bg-parchment-light border border-ink space-y-2">
                <div className="flex items-center justify-between font-hud text-xs">
                  <span className="text-ink-muted uppercase">MASTER VOLUME:</span>
                  <span className="font-mono font-bold text-ink">{state.settings?.volume ?? 80}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={state.settings?.volume ?? 80}
                  onChange={(e) => {
                    const vol = Number(e.target.value);
                    dispatch({
                      type: "EDIT_SETTINGS",
                      payload: { volume: vol },
                    });
                  }}
                  className="w-full accent-ink cursor-pointer"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => playVictoryChime()}
                    className="px-2 py-0.5 bg-bone border border-ink font-hud text-[10px] text-ink uppercase font-bold hover:bg-parchment-dark shadow-retro-sm flex items-center gap-1"
                  >
                    <Sparkles size={10} />
                    <span>TEST FANFARE</span>
                  </button>
                </div>
              </div>
            )}

            {/* Haptic Touch Toggle */}
            <div className="flex items-center justify-between pt-1 border-t border-border-tan">
              <div>
                <div className="font-hud text-xs font-bold uppercase flex items-center gap-1">
                  <Smartphone size={13} />
                  <span>HAPTIC VIBRATION FEEDBACK</span>
                </div>
                <div className="text-ink-muted text-[11px]">Tactile vibration pulses on mobile touches and achievements</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.settings?.hapticsEnabled ?? true}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    dispatch({
                      type: "EDIT_SETTINGS",
                      payload: { hapticsEnabled: enabled },
                    });
                    if (enabled) vibrateSuccess();
                  }}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-parchment-dark peer-focus:outline-none border-2 border-ink peer peer-checked:after:translate-x-full peer-checked:after:border-ink after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-bone after:border-2 after:border-ink after:h-4 after:w-4 after:transition-all peer-checked:bg-pine-moss"></div>
              </label>
            </div>
          </div>
        </div>

        {/* Section 3: Supabase Multi-Device Cloud Sync (Part 4) */}
        <div className="ow-quest-card--flat p-4 bg-bone space-y-3">
          <div className="flex items-center justify-between border-b border-border-tan pb-2">
            <span className="font-hud text-sm font-bold text-ink uppercase tracking-wider flex items-center gap-2">
              <Cloud size={16} className="text-sky-cobalt" />
              <span>MULTI-DEVICE CLOUD SYNC</span>
            </span>
            <span
              className={`px-1.5 py-0.2 border text-[10px] uppercase font-bold ${
                currentUser
                  ? "bg-sky-cobalt text-bone border-sky-cobalt"
                  : isCloudEnabled
                  ? "bg-gold-sand/20 text-ink border-ink"
                  : "bg-parchment-dark text-ink-muted border-ink"
              }`}
            >
              {currentUser ? "SYNCED" : isCloudEnabled ? "STANDBY" : "OFFLINE ONLY"}
            </span>
          </div>

          {!isCloudEnabled ? (
            <div className="p-3 bg-parchment-light border border-ink text-center space-y-1 font-body text-xs text-ink-soft">
              <p className="font-hud text-xs font-bold text-ink uppercase">
                [CLOUD SYNC CREDENTIALS NOT CONFIGURED]
              </p>
              <p>
                Add <code className="font-mono bg-bone px-1 border border-ink">VITE_SUPABASE_URL</code> and <code className="font-mono bg-bone px-1 border border-ink">VITE_SUPABASE_ANON_KEY</code> to your <code className="font-mono bg-bone px-1 border border-ink">.env</code> to activate multi-device cloud synchronization.
              </p>
            </div>
          ) : currentUser ? (
            /* Signed In State */
            <div className="space-y-3">
              <div className="p-2.5 bg-parchment-light border border-ink space-y-1">
                <div className="flex items-center justify-between font-hud text-xs">
                  <span className="text-ink-muted uppercase">ACCOUNT EMAIL:</span>
                  <span className="font-mono font-bold text-sky-cobalt">{currentUser.email}</span>
                </div>
                <div className="flex items-center justify-between font-hud text-xs">
                  <span className="text-ink-muted uppercase">LAST CLOUD SYNC:</span>
                  <span className="font-mono font-bold text-ink">{lastSyncStr}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => performCloudPush()}
                  disabled={syncLoading}
                  className="flex-1 py-2 bg-sky-cobalt text-bone font-hud text-xs font-bold uppercase border-2 border-ink shadow-retro-sm flex items-center justify-center gap-1.5 hover:bg-sky-cobalt/90"
                >
                  <RefreshCw size={13} className={syncLoading ? "animate-spin" : ""} />
                  <span>{syncLoading ? "SYNCING..." : "SYNC NOW"}</span>
                </button>

                <button
                  onClick={handleSignOut}
                  className="py-2 px-3 bg-bone text-ink font-hud text-xs font-bold uppercase border-2 border-ink shadow-retro-sm flex items-center justify-center gap-1.5 hover:bg-parchment-dark"
                >
                  <LogOut size={13} />
                  <span>SIGN OUT</span>
                </button>
              </div>

              {/* Danger Zone: Account Deletion (Part 5) */}
              <div className="pt-2 border-t border-border-tan flex items-center justify-between">
                <span className="font-hud text-xs text-sunset uppercase font-bold">
                  DANGER ZONE
                </span>
                <button
                  onClick={() => {
                    setDeleteConfirmInput("");
                    setDeleteAccountModal(true);
                  }}
                  className="px-2 py-1 bg-sunset/10 border border-sunset text-sunset font-hud text-xs font-bold uppercase hover:bg-sunset hover:text-bone"
                >
                  DELETE CLOUD ACCOUNT
                </button>
              </div>
            </div>
          ) : (
            /* Signed Out Auth Form */
            <div className="space-y-2.5">
              <p className="font-body text-xs text-ink-soft">
                Sign in with a passwordless email passcode to synchronize quests, XP, and training progress across all your devices.
              </p>

              {!otpSent ? (
                <form onSubmit={handleSendOTP} className="space-y-2">
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="Enter your email address..."
                    className="w-full bg-parchment-light border-2 border-ink px-3 py-1.5 text-xs text-ink outline-none font-body shadow-retro-sm"
                  />
                  <PixelButton
                    type="submit"
                    variant="cobalt"
                    hudChar="✉"
                    label={authLoading ? "TRANSMITTING PASSCODE..." : "SEND MAGIC PASSCODE"}
                    disabled={authLoading}
                    className="w-full"
                  />
                </form>
              ) : (
                <form onSubmit={handleVerifyOTP} className="space-y-2">
                  <div className="flex items-center justify-between font-hud text-xs text-ink-muted uppercase">
                    <span>PASSCODE SENT TO {emailInput}</span>
                    <button
                      type="button"
                      onClick={() => setOtpSent(false)}
                      className="underline text-sky-cobalt hover:text-ink"
                    >
                      CHANGE EMAIL
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={otpToken}
                    onChange={(e) => setOtpToken(e.target.value)}
                    placeholder="6-digit passcode / token..."
                    className="w-full bg-parchment-light border-2 border-ink px-3 py-1.5 text-sm font-mono tracking-widest text-center text-ink outline-none shadow-retro-sm"
                  />
                  <PixelButton
                    type="submit"
                    variant="pine"
                    hudChar="✓"
                    label={authLoading ? "VERIFYING PASSCODE..." : "CONFIRM & SYNC REALM"}
                    disabled={authLoading}
                    className="w-full"
                  />
                </form>
              )}

              {authError && (
                <p className="font-hud text-xs text-sunset uppercase font-bold">
                  ⚠️ {authError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Section 4: Realm Purge & Factory Reset */}
        <div className="ow-quest-card--flat p-4 bg-bone space-y-3">
          <div className="flex items-center justify-between border-b border-border-tan pb-2">
            <span className="font-hud text-sm font-bold text-sunset uppercase tracking-wider flex items-center gap-2">
              <RotateCcw size={16} className="text-sunset" />
              <span>REALM RESET & PURGE</span>
            </span>
            <span className="px-1.5 py-0.2 border text-[10px] uppercase font-bold bg-sunset/15 text-sunset border-sunset">
              DANGER
            </span>
          </div>

          <p className="font-body text-xs text-ink-soft">
            Permanently wipe all local quests, hydration records, combat routines, concentration history, transactions, and XP progress back to Level 1.
          </p>

          <PixelButton
            onClick={() => {
              setResetConfirmInput("");
              setResetModalOpen(true);
            }}
            variant="sunset"
            hudChar="⚠️"
            label="RESET ALL REALM DATA"
            className="w-full"
          />
        </div>
      </div>

      {/* Cloud Conflict Resolution Modal (Part 4) */}
      <Modal
        open={Boolean(conflictModal)}
        onClose={() => {}}
        title="CLOUD SYNC CONFLICT"
      >
        <div className="space-y-3 font-body text-xs text-ink">
          <p className="text-ink-soft">
            Your local device and cloud storage have diverged since the last sync. Choose which copy to preserve:
          </p>

          <div className="grid grid-cols-2 gap-2">
            {/* Local Option */}
            <div className="p-2.5 bg-bone border-2 border-ink space-y-1">
              <div className="font-hud text-xs font-bold text-sky-cobalt uppercase">
                THIS DEVICE (LOCAL)
              </div>
              <div className="font-mono text-[11px] text-ink-muted">
                <div>XP: {conflictModal?.localSummary?.xpTotal}</div>
                <div>Quests: {conflictModal?.localSummary?.tasksCount}</div>
                <div>Ledger: {conflictModal?.localSummary?.transactionsCount}</div>
              </div>
              <button
                onClick={() => resolveConflict("keep_local")}
                className="w-full mt-2 py-1 bg-sky-cobalt text-bone font-hud text-xs uppercase font-bold border border-ink shadow-retro-sm"
              >
                KEEP LOCAL
              </button>
            </div>

            {/* Remote Option */}
            <div className="p-2.5 bg-bone border-2 border-ink space-y-1">
              <div className="font-hud text-xs font-bold text-pine-moss uppercase">
                CLOUD STORAGE (REMOTE)
              </div>
              <div className="font-mono text-[11px] text-ink-muted">
                <div>XP: {conflictModal?.remoteSummary?.xpTotal}</div>
                <div>Quests: {conflictModal?.remoteSummary?.tasksCount}</div>
                <div>Ledger: {conflictModal?.remoteSummary?.transactionsCount}</div>
              </div>
              <button
                onClick={() => resolveConflict("keep_remote")}
                className="w-full mt-2 py-1 bg-pine-moss text-bone font-hud text-xs uppercase font-bold border border-ink shadow-retro-sm"
              >
                KEEP CLOUD
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Account Deletion Confirmation Modal (Part 5) */}
      <Modal
        open={deleteAccountModal}
        onClose={() => setDeleteAccountModal(false)}
        title="DELETE CLOUD ACCOUNT"
      >
        <div className="space-y-3 font-body text-xs text-ink">
          <div className="p-3 bg-sunset/15 border-2 border-sunset text-sunset space-y-1">
            <p className="font-hud text-sm font-bold uppercase">PERMANENT ACTION</p>
            <p>
              Deleting your account will permanently wipe your cloud record from the database. We strongly recommend downloading a backup scroll first.
            </p>
          </div>

          <div>
            <label className="font-hud text-xs text-ink-muted uppercase block mb-1">
              TYPE "DELETE" TO CONFIRM:
            </label>
            <input
              value={deleteConfirmInput}
              onChange={(e) => setDeleteConfirmInput(e.target.value)}
              placeholder="DELETE"
              className="w-full bg-parchment-light border-2 border-ink px-3 py-2 text-sm font-mono tracking-widest text-center text-ink outline-none"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={() => setDeleteAccountModal(false)}
              className="flex-1 py-2 bg-bone border-2 border-ink font-hud text-xs uppercase font-bold shadow-retro-sm"
            >
              CANCEL
            </button>
            <button
              onClick={handleDeleteAccount}
              disabled={deleteConfirmInput.trim().toUpperCase() !== "DELETE" || deleteLoading}
              className="flex-1 py-2 bg-sunset text-bone border-2 border-ink font-hud text-xs uppercase font-bold shadow-retro-sm disabled:opacity-50"
            >
              {deleteLoading ? "DELETING..." : "CONFIRM DELETE"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Shared Device Foreign Account Warning Modal (Part 5) */}
      <Modal
        open={Boolean(sharedDeviceModal)}
        onClose={() => resolveSharedDevice(false)}
        title="FOREIGN ACCOUNT DATA DETECTED"
      >
        <div className="space-y-3 font-body text-xs text-ink">
          <div className="p-3 bg-sunset/15 border-2 border-sunset text-sunset space-y-1">
            <p className="font-hud text-sm font-bold uppercase">SHARED DEVICE SAFETY GUARD</p>
            <p>
              This browser contains local quest and XP progress from a different account. Signing in as <strong className="font-mono text-ink">{sharedDeviceModal?.user?.email}</strong> will replace this local data.
            </p>
          </div>

          <p className="text-ink-soft">
            We strongly recommend downloading an archive backup scroll first to preserve existing local progress.
          </p>

          <button
            onClick={handleExport}
            className="w-full py-2 bg-ink text-bone font-hud text-xs uppercase font-bold border-2 border-ink shadow-retro-sm flex items-center justify-center gap-1.5"
          >
            <Download size={13} />
            <span>EXPORT LOCAL BACKUP SCROLL FIRST</span>
          </button>

          <div className="flex gap-2 pt-2">
            <button
              onClick={() => resolveSharedDevice(false)}
              className="flex-1 py-2 bg-bone border-2 border-ink font-hud text-xs uppercase font-bold shadow-retro-sm"
            >
              CANCEL SIGN-IN
            </button>
            <button
              onClick={() => resolveSharedDevice(true)}
              className="flex-1 py-2 bg-sunset text-bone border-2 border-ink font-hud text-xs uppercase font-bold shadow-retro-sm"
            >
              OVERWRITE & SYNC
            </button>
          </div>
        </div>
      </Modal>

      {/* Realm Reset Confirmation Warning Modal */}
      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="⚠️ REALM PURGE WARNING"
      >
        <div className="space-y-3 font-body text-xs text-ink">
          <div className="p-3 bg-sunset/15 border-2 border-sunset text-sunset space-y-1">
            <p className="font-hud text-sm font-bold uppercase flex items-center gap-1.5">
              <AlertTriangle size={16} />
              <span>CRITICAL: IRREVERSIBLE ACTION</span>
            </p>
            <p>
              This will permanently erase all local realm data, tasks, habits, hydration records, combat routines, and level progress on this device. This action cannot be undone!
            </p>
          </div>

          <p className="text-ink-soft">
            Need to preserve your current chronicle? Download an archive backup scroll first before purging.
          </p>

          <button
            onClick={handleExport}
            className="w-full py-2 bg-ink text-bone font-hud text-xs uppercase font-bold border-2 border-ink shadow-retro-sm flex items-center justify-center gap-1.5 hover:bg-ink-soft"
          >
            <Download size={13} />
            <span>EXPORT BACKUP SCROLL FIRST</span>
          </button>

          <div>
            <label className="font-hud text-xs text-ink-muted uppercase block mb-1">
              TYPE <span className="font-bold text-sunset">"RESET"</span> TO CONFIRM PURGE:
            </label>
            <input
              value={resetConfirmInput}
              onChange={(e) => setResetConfirmInput(e.target.value)}
              placeholder="RESET"
              className="w-full bg-parchment-light border-2 border-ink px-3 py-2 text-sm font-mono tracking-widest text-center text-ink outline-none"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={() => setResetModalOpen(false)}
              className="flex-1 py-2 bg-bone border-2 border-ink font-hud text-xs uppercase font-bold shadow-retro-sm hover:bg-parchment-dark"
            >
              CANCEL
            </button>
            <button
              onClick={handleResetRealm}
              disabled={resetConfirmInput.trim().toUpperCase() !== "RESET"}
              className="flex-1 py-2 bg-sunset text-bone border-2 border-ink font-hud text-xs uppercase font-bold shadow-retro-sm disabled:opacity-40"
            >
              CONFIRM PURGE
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
