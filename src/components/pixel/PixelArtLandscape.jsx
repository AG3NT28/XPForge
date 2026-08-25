export default function PixelArtLandscape({
  badge = "DAILY QUEST",
  kicker = "REALM: LIFE OS",
  variant = "day", // "day" | "sunset" | "night"
  height = 120,
  imageSrc,
}) {
  const getSkyStyle = () => {
    if (variant === "sunset") {
      return "bg-gradient-to-b from-[#E2522E] via-[#E5A93C] to-[#2F6E4F]";
    }
    if (variant === "night") {
      return "bg-gradient-to-b from-[#10142A] via-[#1E2E5D] to-[#2F6E4F]";
    }
    // Day (default Cobalt)
    return "bg-gradient-to-b from-[#2E5DD6] via-[#2E5DD6] to-[#1F47B0]";
  };

  const getSunColor = () => {
    if (variant === "sunset") return "bg-[#FFFAEF]";
    if (variant === "night") return "bg-[#EADFC7]";
    return "bg-[#FFFAEF]";
  };

  return (
    <div
      className="relative w-full border-b-2 border-ink overflow-hidden select-none"
      style={{ height, backgroundColor: "#2E5DD6" }}
    >
      {imageSrc ? (
        /* Replacement Image cropped using object-fit: cover inside exact locked container */
        <img
          src={imageSrc}
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center"
          style={{ imageRendering: "pixelated" }}
        />
      ) : (
        <>
          {/* Sky Gradient */}
          <div className={`absolute inset-0 ${getSkyStyle()}`} />

          {/* Retro Pixel Stars or Sun */}
          {variant === "night" ? (
            <>
              {/* Pixel Moon */}
              <div className="absolute top-4 right-7 w-6 h-6 bg-[#FFFAEF] border-2 border-ink shadow-[-4px_0_0_#FFFAEF,4px_0_0_#FFFAEF,0_-4px_0_#FFFAEF,0_4px_0_#FFFAEF]" />
              {/* Pixel Stars */}
              <div className="absolute top-5 left-10 w-1.5 h-1.5 bg-[#FFFAEF]" />
              <div className="absolute top-10 left-24 w-1 h-1 bg-[#FFFAEF]" />
              <div className="absolute top-4 right-28 w-1.5 h-1.5 bg-[#FFFAEF]" />
              <div className="absolute top-12 right-16 w-1 h-1 bg-[#FFFAEF]" />
            </>
          ) : (
            <>
              {/* 16-Bit Blocky Sun */}
              <div
                className={`absolute top-4 right-7 w-6 h-6 ${getSunColor()} border-2 border-ink shadow-[-5px_0_0_#FFFAEF,5px_0_0_#FFFAEF,0_-5px_0_#FFFAEF,0_5px_0_#FFFAEF]`}
              />
              {/* Pixel Clouds */}
              <div className="absolute top-6 left-5 w-8 h-2 bg-[#FFFAEF] border-2 border-ink" />
              <div className="absolute top-11 left-16 w-6 h-2 bg-[#FFFAEF] border-2 border-ink" />
              <div className="absolute top-5 right-24 w-10 h-2 bg-[#FFFAEF] border-2 border-ink" />
            </>
          )}

          {/* Mountain Peaks (16-bit clip path) */}
          <div
            className="absolute bottom-6 -left-3 -right-3 h-14 bg-pine-moss border-t-2 border-ink"
            style={{
              clipPath:
                "polygon(0 100%, 10% 70%, 18% 84%, 28% 36%, 38% 70%, 48% 24%, 58% 60%, 68% 42%, 78% 68%, 88% 36%, 100% 60%, 100% 100%)",
            }}
          />

          {/* Ground Strip with repeating scanlines */}
          <div
            className="absolute bottom-0 left-0 right-0 h-6.5 bg-sunset-vermillion border-t-2 border-ink"
            style={{
              backgroundImage:
                "repeating-linear-gradient(to right, transparent 0 8px, rgba(22, 19, 16, 0.25) 8px 12px)",
            }}
          />
        </>
      )}

      {/* HUD Badges: Anchored at exact positions */}
      {badge && (
        <div className="absolute bottom-2 left-2.5 font-hud text-xs tracking-wider px-2 py-0.5 bg-ink text-bone border-2 border-bone leading-none uppercase z-10 shadow-retro-sm">
          {badge}
        </div>
      )}

      {kicker && (
        <div className="absolute top-2 left-2.5 font-hud text-xs tracking-wider px-1.5 py-0.5 bg-bone/90 text-ink border border-ink leading-none uppercase z-10">
          {kicker}
        </div>
      )}
    </div>
  );
}
