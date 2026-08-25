export default function PixelButton({
  children,
  label,
  icon,
  hudChar,
  variant = "cobalt", // "cobalt" | "pine" | "sunset" | "cyan" | "gold"
  onClick,
  type = "button",
  disabled = false,
  className = "",
}) {
  const getVariantClass = () => {
    if (variant === "pine") return "ow-press-btn--pine";
    if (variant === "sunset") return "ow-press-btn--sunset";
    if (variant === "cyan") return "ow-press-btn--cyan";
    if (variant === "gold") return "ow-press-btn--gold";
    return ""; // default sky-cobalt
  };

  const displayText = label || children;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`ow-press-btn ${getVariantClass()} ${className} ${
        disabled ? "opacity-50 pointer-events-none" : ""
      }`}
    >
      {/* HUD Square Symbol */}
      {(hudChar || icon) && (
        <span className="ow-press-btn__hud">
          {hudChar ? hudChar : icon}
        </span>
      )}

      {/* Button Label */}
      <span className="ow-press-btn__label">{displayText}</span>

      {/* Trailing Pixel Caret */}
      <span className="ow-press-btn__caret">»</span>
    </button>
  );
}
