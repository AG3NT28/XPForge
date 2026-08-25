import PixelArtLandscape from "./PixelArtLandscape";

export default function QuestCard({
  badge = "QUEST #04",
  kicker = "REALM: LIFE OS",
  title = "Journey Across The Ridge",
  copy,
  artVariant = "day",
  imageSrc,
  hideArt = false,
  stampLeft = "DIFFICULTY: NOVICE",
  stampRight = "+50 XP",
  children,
  onClick,
  className = "",
}) {
  return (
    <div
      onClick={onClick}
      className={`ow-quest-card w-full overflow-hidden ${onClick ? "cursor-pointer" : ""} ${className}`}
    >
      {/* 16-Bit Art Header */}
      {!hideArt && (
        <PixelArtLandscape
          badge={badge}
          kicker={kicker}
          variant={artVariant}
          height={120}
          imageSrc={imageSrc}
        />
      )}

      {/* Body Area on Warm Bone Parchment */}
      <div className="p-4 bg-bone">
        {hideArt && (badge || kicker) && (
          <div className="flex items-center justify-between mb-2 gap-2">
            {kicker && (
              <span className="font-hud text-xs tracking-wider text-sky-cobalt uppercase font-bold">
                {kicker}
              </span>
            )}
            {badge && (
              <span className="font-hud text-xs border border-ink px-1.5 py-0.2 bg-bone text-ink uppercase font-bold shadow-retro-sm">
                {badge}
              </span>
            )}
          </div>
        )}

        {!hideArt && kicker && (
          <p className="font-hud text-base tracking-wider text-sky-cobalt mb-1 uppercase leading-none">
            {kicker}
          </p>
        )}

        {title && (
          <h2 className="font-pixel text-2xl font-bold text-ink leading-tight tracking-tight mb-2">
            {title}
          </h2>
        )}

        {copy && (
          <p className="font-body text-xs text-ink-soft leading-relaxed mb-3">
            {copy}
          </p>
        )}

        {children}

        {/* Bottom Meta & Stamp Row */}
        {(stampLeft || stampRight) && (
          <div className="flex items-center justify-between gap-2 pt-2.5 mt-2 border-t-2 border-dotted border-border-tan">
            {stampLeft && (
              <span className="font-hud text-base tracking-wide text-ink-soft uppercase leading-none">
                {stampLeft}
              </span>
            )}
            {stampRight && (
              <span className="font-hud text-base tracking-wide text-sunset font-bold uppercase leading-none">
                {stampRight}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
