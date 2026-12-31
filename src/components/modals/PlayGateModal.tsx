import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, LogIn, UserCheck, UserPlus, X } from 'lucide-react';
import { GlassButton, RouteRiddleLogo } from '../UI';

export interface PlayGateModalProps {
  open: boolean;
  targetLabel?: string;
  onLogin: () => void;
  onSignUp: () => void;
  onPlayAsGuest: () => void;
  onClose: () => void;
}

export function PlayGateModal({
  open,
  targetLabel,
  onLogin,
  onSignUp,
  onPlayAsGuest,
  onClose,
}: PlayGateModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rr-play-gate-title"
          data-testid="play-gate-modal"
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102447]/40 dark:bg-[#080D1B]/75 backdrop-blur-md"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-md rr-glass-modal rounded-[2rem] p-6 sm:p-8 text-center"
          >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          data-testid="play-gate-close"
          className="absolute top-4 right-4 w-9 h-9 rounded-xl inline-flex items-center justify-center text-[#637795] hover:text-[#102447] dark:text-[#A6B1C8] dark:hover:text-white hover:bg-[#DCEBFF]/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center">
          <RouteRiddleLogo size="md" showText={false} animated={false} />
          <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1769FF] dark:text-[#398BFF]">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Choose how to play</span>
          </div>
          <h2
            id="rr-play-gate-title"
            className="mt-1.5 text-2xl font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF]"
          >
            Ready to start?
          </h2>
          <p className="mt-2 text-sm text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
            {targetLabel
              ? `Pick an option below to jump straight into ${targetLabel}.`
              : 'Pick an option below to start playing RouteRiddle.'}
          </p>
        </div>

        <div className="mt-6 space-y-2.5">
          <GlassButton
            type="button"
            variant="primary"
            size="md"
            onClick={onLogin}
            className="w-full min-h-[46px]"
          >
            <LogIn className="w-4 h-4" />
            <span>Log In</span>
          </GlassButton>

          <GlassButton
            type="button"
            variant="glass"
            size="md"
            onClick={onSignUp}
            className="w-full min-h-[46px]"
          >
            <UserPlus className="w-4 h-4 text-[#1769FF] dark:text-[#398BFF]" />
            <span>Sign Up</span>
          </GlassButton>

          <GlassButton
            type="button"
            variant="secondary"
            size="md"
            onClick={onPlayAsGuest}
            className="w-full min-h-[46px]"
          >
            <UserCheck className="w-4 h-4 text-[#139E74] dark:text-[#20C997]" />
            <span>Play as Guest</span>
          </GlassButton>
        </div>

        <p className="mt-4 text-xs text-[#637795] dark:text-[#A6B1C8] leading-snug">
          Guest progress is saved only in this browser and does not appear on the global leaderboard.
        </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
