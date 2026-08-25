export default function PixelStat({
  label,
  value,
  max,
  sub,
  color = "bg-sky-cobalt",
  icon: Icon,
}) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : value;

  return (
    <div className="bg-bone border-2 border-ink shadow-retro p-3">
      <div className="flex items-center justify-between gap-1 mb-1.5">
        <span className="font-hud text-base tracking-wider text-ink-soft uppercase leading-none">
          {label}
        </span>
        {Icon && <Icon size={16} className="text-ink" />}
      </div>

      <div className="font-mono tracking-tight text-xl font-bold text-ink leading-none mb-1.5 tabular-nums">
        {value}
        {max && (
          <span className="text-sm font-normal text-ink-faint font-hud">
            {" "}
            / {max}
          </span>
        )}
      </div>

      {/* 16-bit Segmented Progress Bar */}
      {max && (
        <div className="w-full h-3 bg-parchment-dark border-2 border-ink overflow-hidden p-0.5 flex gap-0.5">
          <div
            className={`h-full ${color} transition-all duration-300`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      {sub && (
        <div className="font-hud text-xs text-ink-muted uppercase mt-1">
          {sub}
        </div>
      )}
    </div>
  );
}
