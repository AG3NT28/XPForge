import { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Scroll,
  Sword,
  Flame,
  Droplet,
  Award,
  Sparkles,
  Zap,
  CheckCircle2,
} from "lucide-react";
import { playVictoryChime } from "../../lib/audio";
import { vibrateSuccess } from "../../lib/haptics";

const TYPE_CONFIGS = {
  quest: {
    badge: "⚔️ QUEST BOUNTY CONQUERED",
    icon: Scroll,
    color: "text-sky-cobalt",
    bgBadge: "bg-sky-cobalt/15 text-sky-cobalt border-sky-cobalt",
    defaultTitle: "BOUNTY FULFILLED!",
    defaultMessage: "The Guildmaster enters your deed into the Realm Chronicle. Renown and glory await!",
  },
  training: {
    badge: "⚔️ COMBAT TRIAL VICTORIOUS",
    icon: Sword,
    color: "text-pine-moss",
    bgBadge: "bg-pine-moss/15 text-pine-moss border-pine-moss",
    defaultTitle: "TRAINING CONQUERED!",
    defaultMessage: "Steel sharpens steel! Your fortitude and physical power have expanded.",
  },
  focus: {
    badge: "🔥 FOCUS RITUAL MASTERED",
    icon: Flame,
    color: "text-sunset",
    bgBadge: "bg-sunset/15 text-sunset border-sunset",
    defaultTitle: "CONCENTRATION COMPLETE!",
    defaultMessage: "Your mind has remained unbroken through deep study and concentration.",
  },
  water: {
    badge: "💧 THE WELL SATURATED",
    icon: Droplet,
    color: "text-potion-cyan",
    bgBadge: "bg-potion-cyan/15 text-potion-cyan border-potion-cyan",
    defaultTitle: "HYDRATION GOAL ACHIEVED!",
    defaultMessage: "Vital waters nourish your body and spirit. Maximum stamina restored!",
  },
  levelup: {
    badge: "🏆 GUILDMASTER ASCENSION",
    icon: Award,
    color: "text-gold-sand",
    bgBadge: "bg-gold-sand/20 text-ink border-ink",
    defaultTitle: "RANK ASCENSION!",
    defaultMessage: "A surge of legendary mana courses through your spirit! Your renown grows across the realm.",
  },
  generic: {
    badge: "✨ CHALLENGE COMPLETED",
    icon: Sparkles,
    color: "text-pine-moss",
    bgBadge: "bg-pine-moss/15 text-pine-moss border-pine-moss",
    defaultTitle: "VICTORY ACHIEVED!",
    defaultMessage: "Another glorious trial conquered in your grand adventurer journey!",
  },
};

export default function VictoryCelebrationModal({ celebration, onClose }) {
  useEffect(() => {
    if (celebration) {
      vibrateSuccess();
      playVictoryChime();
    }
  }, [celebration]);

  if (!celebration) return null;

  const config = TYPE_CONFIGS[celebration.type] || TYPE_CONFIGS.generic;
  const Icon = config.icon;
  const title = celebration.title || config.defaultTitle;
  const subtitle = celebration.subtitle;
  const message = celebration.message || config.defaultMessage;
  const xp = celebration.xp;
  const streak = celebration.streak;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-[#161310]/85 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Celebratory Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 20 }}
          transition={{ type: "spring", stiffness: 350, damping: 25 }}
          className="relative w-full max-w-sm bg-[#FFFAEF] border-4 border-ink shadow-retro-xl p-5 text-center overflow-hidden"
        >
          {/* Top Decorative Pixel Crest */}
          <div className="flex justify-center mb-3">
            <div className="relative">
              <div className="w-16 h-16 bg-parchment-light border-3 border-ink flex items-center justify-center shadow-retro-md transform rotate-1">
                <Icon size={32} className={`${config.color} transform -rotate-1`} strokeWidth={2.2} />
              </div>
              <div className="absolute -top-1.5 -right-1.5 w-6 h-6 bg-gold-sand border border-ink flex items-center justify-center shadow-retro-sm">
                <Zap size={14} className="text-ink" />
              </div>
            </div>
          </div>

          {/* Badge */}
          <div className="inline-block px-2.5 py-0.5 border font-hud text-[11px] font-bold uppercase tracking-wider mb-2 bg-bone border-ink">
            {config.badge}
          </div>

          {/* Title */}
          <h2 className="font-pixel text-xl sm:text-2xl font-bold text-ink uppercase tracking-tight leading-tight">
            {title}
          </h2>

          {/* Subtitle / Task Name */}
          {subtitle && (
            <div className="font-hud text-sm font-bold text-ink-soft uppercase tracking-wide mt-1 line-clamp-2 px-2">
              "{subtitle}"
            </div>
          )}

          {/* XP & Rewards Badge */}
          <div className="flex items-center justify-center gap-2 my-3.5">
            {xp !== undefined && xp !== null && xp > 0 && (
              <div className="px-3 py-1 bg-gold-sand/25 border-2 border-ink font-hud text-xs font-bold text-ink uppercase shadow-retro-sm flex items-center gap-1">
                <Sparkles size={13} className="text-sunset" />
                <span>+{xp} REWARD XP</span>
              </div>
            )}

            {streak !== undefined && streak > 0 && (
              <div className="px-3 py-1 bg-pine-moss/15 border-2 border-ink font-hud text-xs font-bold text-pine-moss uppercase shadow-retro-sm flex items-center gap-1">
                <span>🔥 {streak}D STREAK</span>
              </div>
            )}
          </div>

          {/* Lore / Flavor Message */}
          <div className="p-3 bg-parchment-light border border-ink font-body text-xs text-ink-soft leading-relaxed mb-4 text-left">
            <p className="font-hud text-[10px] text-ink-muted uppercase font-bold mb-1">
              📜 REALM COURIER DISPATCH:
            </p>
            {message}
          </div>

          {/* Action Button */}
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-ink text-bone font-hud text-xs sm:text-sm font-bold uppercase border-2 border-ink shadow-retro-md hover:bg-ink-soft active:scale-95 transition-all flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 size={15} />
            <span>CLAIM GLORY & CONTINUE</span>
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
