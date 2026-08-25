import { useNavigate, useLocation } from "react-router-dom";
import {
  Compass,
  Scroll,
  Sparkles,
  Flame,
  Droplet,
  Sword,
  Coins,
  Target,
} from "lucide-react";

const navItems = [
  {
    title: "Realm",
    path: "/",
    icon: Compass,
    badge: "HQ",
  },
  {
    title: "Quests",
    path: "/tasks",
    icon: Scroll,
    badge: "TASKS",
  },
  {
    title: "Focus",
    path: "/focus",
    icon: Flame,
    badge: "FOCUS",
  },
  {
    title: "The Well",
    path: "/water",
    icon: Droplet,
    badge: "HYDRO",
  },
  {
    title: "Combat",
    path: "/workouts",
    icon: Sword,
    badge: "TRAIN",
  },
  {
    title: "Ledger",
    path: "/finances",
    icon: Coins,
    badge: "GOLD",
  },
  {
    title: "Goals",
    path: "/goals",
    icon: Target,
    badge: "GOALS",
  },
];

export default function LifeOSDock() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 max-w-[96vw] px-1">
      <nav className="flex items-center gap-1 p-1 bg-bone border-2 border-ink shadow-retro-lg overflow-x-auto scrollbar-none max-w-full">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.path === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(item.path);

          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`relative flex flex-col items-center justify-center min-w-[50px] sm:min-w-[56px] h-12 border-2 transition-all shrink-0 ${
                isActive
                  ? "bg-ink text-bone border-ink shadow-retro-sm translate-y-0.5"
                  : "bg-bone text-ink border-transparent hover:border-ink hover:bg-parchment-light"
              }`}
            >
              <Icon size={18} strokeWidth={2.2} />
              <span className="font-hud text-[11px] tracking-wider uppercase mt-0.5 leading-none">
                {item.title}
              </span>

              {/* Active Pixel Indicator */}
              {isActive && (
                <div className="absolute -top-2 px-0.5 bg-sunset text-bone font-hud text-[8px] border border-ink shadow-retro-sm">
                  {item.badge}
                </div>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
