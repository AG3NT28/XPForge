import { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";

export default function Modal({ open, isOpen, onClose, title, children }) {
  const isVisible = open !== undefined ? open : isOpen;

  // Lock body scroll and listen for Escape key
  useEffect(() => {
    if (!isVisible) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && typeof onClose === "function") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-[#161310]/85 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Modal Surface */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ duration: 0.15 }}
          className="relative w-full max-w-md bg-[#FFFAEF] border-t-4 border-x-4 sm:border-b-4 border-[#161310] shadow-retro-xl p-4 sm:p-5 pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+1.2rem))] max-h-[88vh] overflow-y-auto overscroll-contain"
        >
          {/* Mobile Drag Indicator Pill */}
          <div className="w-12 h-1.5 bg-ink/30 border border-ink/40 mx-auto mb-3 sm:hidden" />

          {/* Header */}
          <div className="flex items-center justify-between mb-4 border-b-2 border-ink pb-2 gap-2">
            {title ? (
              <h2 className="font-pixel text-base sm:text-lg font-bold text-ink uppercase tracking-tight truncate flex-1">
                {title}
              </h2>
            ) : <div />}
            <button
              onClick={onClose}
              className="px-2.5 py-1 bg-bone border-2 border-ink shadow-retro-sm hover:bg-parchment-dark font-hud text-sm text-ink uppercase font-bold shrink-0 active:scale-95 transition-transform"
            >
              [X CLOSE]
            </button>
          </div>

          {children}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
