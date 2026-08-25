import { useNavigate, useLocation } from "react-router-dom";
import {
  Scroll,
  Flame,
  Droplet,
  Sword,
  Coins,
} from "lucide-react";

const navItems = [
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
    title: "Water",
    path: "/water",
    icon: Droplet,
    badge: "HYDRO",
  },
  {
    title: "Training",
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
];

export default function LifeOSDock() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="fixed bottom-[max(0.6rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 max-w-[96vw] px-1 select-none pointer-events-auto">
      <nav className="flex items-center gap-1 sm:gap-1.5 p-1 bg-bone border-2 border-ink shadow-retro-lg">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname.startsWith(item.path);

          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`relative flex flex-col items-center justify-center min-w-[50px] sm:min-w-[58px] h-12 px-1.5 sm:px-2 border-2 transition-all shrink-0 active:scale-95 ${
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
                <div className="absolute -top-2 px-1 bg-sunset text-bone font-hud text-[8px] border border-ink shadow-retro-sm font-bold">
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
