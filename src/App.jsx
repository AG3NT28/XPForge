import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { AppProvider, useAppState } from "./context/AppContext";
import LifeOSDock from "./components/layout/LifeOSDock";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import Water from "./pages/Water";
import Workouts from "./pages/Workouts";
import Finances from "./pages/Finances";
import Focus from "./pages/Focus";
import Goals from "./pages/Goals";
import Review from "./pages/Review";
import Settings from "./pages/Settings";
import { checkAmbientReminders } from "./lib/notifications";

function AppContent() {
  const state = useAppState();

  useEffect(() => {
    checkAmbientReminders(state);
  }, [state]);

  return (
    <div className="max-w-md mx-auto min-h-full">
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/focus" element={<Focus />} />
        <Route path="/water" element={<Water />} />
        <Route path="/workouts" element={<Workouts />} />
        <Route path="/finances" element={<Finances />} />
        <Route path="/goals" element={<Goals />} />
        <Route path="/review" element={<Review />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
      <LifeOSDock />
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
