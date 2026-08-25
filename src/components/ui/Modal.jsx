import { motion, AnimatePresence } from "motion/react";

export default function Modal({ open, isOpen, onClose, title, children }) {
  const isVisible = open !== undefined ? open : isOpen;
  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        {/* Backdrop: Solid dark overlay to prevent any text bleed */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-[#161310]/85 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Modal Surface: 100% Solid Warm Bone Parchment with 4px ink border */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 30 }}
          transition={{ duration: 0.15 }}
          className="relative w-full max-w-md bg-[#FFFAEF] border-4 border-[#161310] shadow-retro-xl p-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-4 border-b-2 border-ink pb-2">
            {title ? (
              <h2 className="font-pixel text-lg font-bold text-ink uppercase tracking-tight">
                {title}
              </h2>
            ) : <div />}
            <button
              onClick={onClose}
              className="px-2 py-0.5 bg-bone border-2 border-ink shadow-retro-sm hover:bg-parchment-dark font-hud text-base text-ink uppercase font-bold"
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
