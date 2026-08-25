import { Link, useLocation } from "react-router-dom";
import { Compass } from "lucide-react";

export default function TopBar({ title, subtitle, right }) {
  const location = useLocation();
  const isHQ = location.pathname === "/";

  return (
    <header className="sticky top-0 z-30 bg-[#F5EFE0] border-b-2 border-ink pt-[max(0.5rem,env(safe-area-inset-top))]">
      <div className="max-w-md mx-auto flex items-center justify-between px-4 sm:px-5 py-3 gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="font-pixel text-xl sm:text-2xl font-bold text-ink leading-tight tracking-tight uppercase truncate">
            {title}
          </h1>
          {subtitle && (
            <div className="font-hud text-sm sm:text-base tracking-wider text-ink-soft mt-0.5 uppercase truncate">
              {subtitle}
            </div>
          )}
        </div>

        <div className="shrink-0 flex items-center gap-2">
          {!isHQ && (
            <Link
              to="/"
              className="ow-retro-btn px-2.5 py-1 text-ink flex items-center gap-1 font-hud text-xs shrink-0 active:scale-95 transition-transform"
              title="Return to Realm Headquarters"
            >
              <Compass size={14} />
              <span>HQ</span>
            </Link>
          )}
          {right}
        </div>
      </div>
    </header>
  );
}
