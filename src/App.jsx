import { useEffect } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { AppProvider, useAppState, useAppDispatch } from "./context/AppContext";
import LifeOSDock from "./components/layout/LifeOSDock";
import VictoryCelebrationModal from "./components/ui/VictoryCelebrationModal";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import Water from "./pages/Water";
import Workouts from "./pages/Workouts";
import Finances from "./pages/Finances";
import Focus from "./pages/Focus";
import Review from "./pages/Review";
import Settings from "./pages/Settings";
import { checkAmbientReminders } from "./lib/notifications";
import { configureAudio } from "./lib/audio";
import { setHapticsEnabled } from "./lib/haptics";

function AppContent() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  // Always land on Realm Headquarters ("/") when opening the application
  useEffect(() => {
    try {
      const hasLaunched = sessionStorage.getItem("xpforge_launched_session");
      if (!hasLaunched) {
        sessionStorage.setItem("xpforge_launched_session", "true");
        if (location.pathname !== "/") {
          navigate("/", { replace: true });
        }
      }
    } catch {
      // Fallback
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    checkAmbientReminders(state);
  }, [state]);

  useEffect(() => {
    configureAudio({
      soundEnabled: state.settings?.soundEnabled ?? true,
      volume: state.settings?.volume ?? 80,
    });
    setHapticsEnabled(state.settings?.hapticsEnabled ?? true);
  }, [state.settings?.soundEnabled, state.settings?.volume, state.settings?.hapticsEnabled]);

  return (
    <div className="max-w-md mx-auto min-h-full">
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/focus" element={<Focus />} />
        <Route path="/water" element={<Water />} />
        <Route path="/workouts" element={<Workouts />} />
        <Route path="/finances" element={<Finances />} />
        <Route path="/review" element={<Review />} />
        <Route path="/settings" element={<Settings />} />
        {/* Wildcard: Redirect any unmapped route to Headquarters */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <LifeOSDock />

      {/* Global Victory & Achievement Celebration Modal */}
      <VictoryCelebrationModal
        celebration={state.celebration}
        onClose={() => dispatch({ type: "DISMISS_CELEBRATION" })}
      />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
